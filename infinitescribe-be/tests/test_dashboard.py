from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.models.file import File
from infinitescribe.models.project import Project

pytestmark = pytest.mark.database

DASHBOARD_PATH = "/api/v1/dashboard"


async def _create_project(session: AsyncSession, name: str) -> Project:
    project = Project(name=name)
    session.add(project)
    await session.flush()
    return project


async def _create_file(
    session: AsyncSession,
    project: Project,
    *,
    name: str,
    duration_seconds: float,
    status: str,
    created_at: datetime,
) -> File:
    file_record = File(
        project_id=project.id,
        name=name,
        original_filename=f"{name}.mp3",
        mime_type="audio/mpeg",
        size_bytes=1024,
        duration_seconds=duration_seconds,
        language="en",
        model_name="base",
        status=status,
        progress_percent=100 if status == "completed" else 0,
        storage_key=f"uploads/{uuid4()}.mp3",
        created_at=created_at,
        updated_at=created_at,
    )
    session.add(file_record)
    await session.flush()
    return file_record


async def test_dashboard_returns_zeros_and_empty_recent_files_when_empty(
    database_client: AsyncClient,
) -> None:
    response = await database_client.get(DASHBOARD_PATH)

    assert response.status_code == 200
    assert response.json() == {
        "completed_duration_seconds": 0.0,
        "completed_file_count": 0,
        "project_count": 0,
        "recent_files": [],
    }


async def test_dashboard_aggregates_completed_metrics_and_recent_files(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    base_time = datetime(2026, 12, 1, 10, 0, tzinfo=UTC)
    interviews = await _create_project(db_session, "Customer Interviews")
    podcasts = await _create_project(db_session, "Podcast Episodes")
    await _create_project(db_session, "Empty Project")

    # 6 files across statuses; only completed files count toward completed metrics.
    await _create_file(
        db_session,
        interviews,
        name="Oldest completed",
        duration_seconds=1800.5,
        status="completed",
        created_at=base_time,
    )
    f2 = await _create_file(
        db_session,
        interviews,
        name="Completed two",
        duration_seconds=3600.0,
        status="completed",
        created_at=base_time + timedelta(minutes=10),
    )
    f3 = await _create_file(
        db_session,
        podcasts,
        name="Queued episode",
        duration_seconds=900.0,
        status="queued",
        created_at=base_time + timedelta(minutes=20),
    )
    f4 = await _create_file(
        db_session,
        podcasts,
        name="Processing episode",
        duration_seconds=1200.0,
        status="processing",
        created_at=base_time + timedelta(minutes=30),
    )
    f5 = await _create_file(
        db_session,
        interviews,
        name="Failed interview",
        duration_seconds=600.0,
        status="failed",
        created_at=base_time + timedelta(minutes=40),
    )
    f6 = await _create_file(
        db_session,
        podcasts,
        name="Newest completed",
        duration_seconds=599.5,
        status="completed",
        created_at=base_time + timedelta(minutes=50),
    )
    await db_session.commit()

    response = await database_client.get(DASHBOARD_PATH)

    assert response.status_code == 200
    body = response.json()
    assert body["completed_duration_seconds"] == pytest.approx(6000.0)
    assert body["completed_file_count"] == 3
    assert body["project_count"] == 3
    assert len(body["recent_files"]) == 5
    assert [item["id"] for item in body["recent_files"]] == [
        str(f6.id),
        str(f5.id),
        str(f4.id),
        str(f3.id),
        str(f2.id),
    ]
    assert body["recent_files"][0] == {
        "id": str(f6.id),
        "project_id": str(podcasts.id),
        "project_name": "Podcast Episodes",
        "name": "Newest completed",
        "duration_seconds": 599.5,
        "status": "completed",
        "created_at": f6.created_at.isoformat().replace("+00:00", "Z"),
    }


async def test_dashboard_updates_live_when_file_or_project_is_deleted(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    base_time = datetime(2026, 12, 2, 12, 0, tzinfo=UTC)
    alpha = await _create_project(db_session, "Alpha")
    beta = await _create_project(db_session, "Beta")
    alpha_file = await _create_file(
        db_session,
        alpha,
        name="Alpha recording",
        duration_seconds=3600.0,
        status="completed",
        created_at=base_time,
    )
    beta_file = await _create_file(
        db_session,
        beta,
        name="Beta recording",
        duration_seconds=1800.0,
        status="completed",
        created_at=base_time + timedelta(minutes=5),
    )
    await db_session.commit()

    delete_file_res = await database_client.delete(
        f"/api/v1/projects/{alpha.id}/files/{alpha_file.id}"
    )
    assert delete_file_res.status_code == 204

    after_file_delete = await database_client.get(DASHBOARD_PATH)
    assert after_file_delete.status_code == 200
    body = after_file_delete.json()
    assert body["completed_duration_seconds"] == pytest.approx(1800.0)
    assert body["completed_file_count"] == 1
    assert body["project_count"] == 2
    assert [item["id"] for item in body["recent_files"]] == [str(beta_file.id)]

    delete_project_res = await database_client.delete(f"/api/v1/projects/{beta.id}")
    assert delete_project_res.status_code == 204

    after_project_delete = await database_client.get(DASHBOARD_PATH)
    assert after_project_delete.status_code == 200
    assert after_project_delete.json() == {
        "completed_duration_seconds": 0.0,
        "completed_file_count": 0,
        "project_count": 1,
        "recent_files": [],
    }
