import csv
import io
import zipfile
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from infinitescribe.core.config import Settings
from infinitescribe.dependencies import get_media_probe, get_model_cache_inspector
from infinitescribe.main import create_app
from infinitescribe.models.file import File
from infinitescribe.models.folder import Folder
from infinitescribe.models.project import Project
from infinitescribe.models.segment import Segment
from infinitescribe.schemas.system import TranscriptionModel
from infinitescribe.services.media import InvalidMediaError

pytestmark = pytest.mark.database

PROJECTS_PATH = "/api/v1/projects"


class StubMediaProbe:
    """Injectable MediaProbe for file upload integration tests."""

    def __init__(
        self,
        *,
        duration_seconds: float = 42.5,
        invalid_media: bool = False,
    ) -> None:
        self._duration_seconds = duration_seconds
        self._invalid_media = invalid_media
        self.probed_paths: list[Path] = []

    def probe_duration(self, path: Path) -> float:
        self.probed_paths.append(path)
        if self._invalid_media:
            msg = "Uploaded file is not a valid audio or video recording"
            raise InvalidMediaError(msg)
        return self._duration_seconds


class StubModelCacheInspector:
    """Injectable ModelCacheInspector for file upload integration tests."""

    def __init__(self, available: set[TranscriptionModel] | None = None) -> None:
        self._available = (
            available
            if available is not None
            else {TranscriptionModel.BASE, TranscriptionModel.TINY}
        )

    def available_models(self) -> dict[TranscriptionModel, bool]:
        return {model: model in self._available for model in TranscriptionModel}


def _build_files_app(
    database_settings: Settings,
    db_engine: AsyncEngine,
    *,
    storage_dir: Path,
    max_upload_size_bytes: int = 500 * 1024 * 1024,
    media_probe: StubMediaProbe | None = None,
    model_inspector: StubModelCacheInspector | None = None,
) -> FastAPI:
    settings = Settings(
        data_dir=database_settings.data_dir,
        database_url=database_settings.database_url,
        storage_dir=storage_dir,
        max_upload_size_bytes=max_upload_size_bytes,
    )
    app = create_app(settings)
    app.state.session_factory = async_sessionmaker(db_engine, expire_on_commit=False)
    probe = media_probe or StubMediaProbe()
    inspector = model_inspector or StubModelCacheInspector()
    app.dependency_overrides[get_media_probe] = lambda: probe
    app.dependency_overrides[get_model_cache_inspector] = lambda: inspector
    return app


async def _create_project(session: AsyncSession, name: str = "Podcast") -> Project:
    project = Project(name=name)
    session.add(project)
    await session.commit()
    await session.refresh(project)
    return project


async def test_upload_file_to_project_root_stores_on_disk_and_returns_queued_file(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    storage_dir = tmp_path / "media"
    probe = StubMediaProbe(duration_seconds=123.4)
    app = _build_files_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        media_probe=probe,
    )

    payload_bytes = b"fake-mp3-audio-bytes"
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("interview.mp3", payload_bytes, "audio/mpeg")},
        )

    assert response.status_code == 201
    body = response.json()
    file_id = UUID(body["id"])
    assert file_id.version == 7
    assert body["project_id"] == str(project.id)
    assert body["folder_id"] is None
    assert body["name"] == "interview.mp3"
    assert body["original_filename"] == "interview.mp3"
    assert body["mime_type"] == "audio/mpeg"
    assert body["size_bytes"] == len(payload_bytes)
    assert body["duration_seconds"] == pytest.approx(123.4)
    assert body["language"] == "en"
    assert body["model_name"] == "base"
    assert body["status"] == "queued"
    assert body["progress_percent"] == 0
    assert body["error_message"] is None
    assert "created_at" in body
    assert "updated_at" in body

    stored_path = storage_dir / str(file_id)
    assert stored_path.is_file()
    assert stored_path.read_bytes() == payload_bytes
    assert probe.probed_paths == [stored_path]


async def _create_folder(
    session: AsyncSession,
    project_id: UUID,
    name: str,
    parent_id: UUID | None = None,
) -> Folder:
    folder = Folder(project_id=project_id, name=name, parent_id=parent_id)
    session.add(folder)
    await session.commit()
    await session.refresh(folder)
    return folder


async def test_upload_allows_duplicate_filenames_and_folder_scoping(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    folder = await _create_folder(db_session, project.id, "Episodes")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        first = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "id", "model_name": "tiny"},
            files={"file": ("clip.wav", b"audio-1", "audio/wav")},
        )
        second = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.wav", b"audio-2", "audio/wav")},
        )
        in_folder = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"folder_id": str(folder.id), "language": "en", "model_name": "base"},
            files={"file": ("clip.wav", b"audio-3", "audio/wav")},
        )

        root_list = await client.get(f"{PROJECTS_PATH}/{project.id}/files")
        folder_list = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"folder_id": str(folder.id)},
        )

    assert first.status_code == 201
    assert second.status_code == 201
    assert in_folder.status_code == 201
    assert first.json()["id"] != second.json()["id"]

    assert root_list.status_code == 200
    root_ids = [item["id"] for item in root_list.json()]
    assert root_ids == [second.json()["id"], first.json()["id"]]

    assert folder_list.status_code == 200
    folder_items = folder_list.json()
    assert [item["id"] for item in folder_items] == [in_folder.json()["id"]]
    assert folder_items[0]["folder_id"] == str(folder.id)


async def test_list_files_orders_newest_first_with_id_tiebreak(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    base_time = datetime(2026, 12, 18, 8, 0, tzinfo=UTC)
    older = File(
        id=UUID("0195a1b2-c3d4-7000-8000-000000000001"),
        project_id=project.id,
        folder_id=None,
        name="older.mp3",
        original_filename="older.mp3",
        mime_type="audio/mpeg",
        size_bytes=100,
        duration_seconds=10.0,
        language="en",
        model_name="base",
        status="queued",
        progress_percent=0,
        storage_key="0195a1b2-c3d4-7000-8000-000000000001",
        created_at=base_time,
        updated_at=base_time,
    )
    tie_low = File(
        id=UUID("0195a1b2-c3d4-7000-8000-000000000002"),
        project_id=project.id,
        folder_id=None,
        name="tie-low.mp3",
        original_filename="tie-low.mp3",
        mime_type="audio/mpeg",
        size_bytes=100,
        duration_seconds=10.0,
        language="en",
        model_name="base",
        status="queued",
        progress_percent=0,
        storage_key="0195a1b2-c3d4-7000-8000-000000000002",
        created_at=base_time + timedelta(minutes=1),
        updated_at=base_time + timedelta(minutes=1),
    )
    tie_high = File(
        id=UUID("0195a1b2-c3d4-7000-8000-000000000003"),
        project_id=project.id,
        folder_id=None,
        name="tie-high.mp3",
        original_filename="tie-high.mp3",
        mime_type="audio/mpeg",
        size_bytes=100,
        duration_seconds=10.0,
        language="en",
        model_name="base",
        status="queued",
        progress_percent=0,
        storage_key="0195a1b2-c3d4-7000-8000-000000000003",
        created_at=base_time + timedelta(minutes=1),
        updated_at=base_time + timedelta(minutes=1),
    )
    db_session.add_all([older, tie_low, tie_high])
    await db_session.commit()

    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get(f"{PROJECTS_PATH}/{project.id}/files")

    assert response.status_code == 200
    assert [item["name"] for item in response.json()] == [
        "tie-high.mp3",
        "tie-low.mp3",
        "older.mp3",
    ]


async def test_upload_rejects_unsupported_format_oversized_invalid_media_and_unavailable_deps(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    storage_dir = tmp_path / "media"

    # 1. Unsupported extension
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        unsupported = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("notes.txt", b"hello", "text/plain")},
        )
    assert unsupported.status_code == 422
    assert unsupported.json()["error_code"] == "UNSUPPORTED_MEDIA_FORMAT"
    assert unsupported.json()["error_params"] == {"extension": ".txt"}

    # 2. Oversized upload
    small_limit_app = _build_files_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        max_upload_size_bytes=10,
    )
    async with AsyncClient(
        transport=ASGITransport(app=small_limit_app),
        base_url="http://testserver",
    ) as client:
        oversized = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("big.mp3", b"0123456789abcdef", "audio/mpeg")},
        )
    assert oversized.status_code == 413
    assert oversized.json()["error_code"] == "FILE_TOO_LARGE"
    assert oversized.json()["error_params"] == {"max_size_bytes": 10}

    # 3. Invalid media rejected by media probe (must clean up written file)
    invalid_probe_app = _build_files_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        media_probe=StubMediaProbe(invalid_media=True),
    )
    async with AsyncClient(
        transport=ASGITransport(app=invalid_probe_app),
        base_url="http://testserver",
    ) as client:
        invalid_media = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("corrupt.mp4", b"not-a-video", "video/mp4")},
        )
    assert invalid_media.status_code == 422
    assert invalid_media.json()["error_code"] == "INVALID_MEDIA_FILE"

    # 4. Unavailable model
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        unavailable_model = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "large-v3"},
            files={"file": ("audio.flac", b"flac-bytes", "audio/flac")},
        )
    assert unavailable_model.status_code == 422
    assert unavailable_model.json()["error_code"] == "MODEL_UNAVAILABLE"
    assert unavailable_model.json()["error_params"] == {"model_name": "large-v3"}

    # Verify no stray files remain on disk
    assert not storage_dir.exists() or list(storage_dir.iterdir()) == []


async def test_upload_and_list_return_404_for_missing_project_or_foreign_folder(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Project A")
    other_project = await _create_project(db_session, "Project B")
    foreign_folder = await _create_folder(db_session, other_project.id, "Foreign")
    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        missing_proj_get = await client.get(f"{PROJECTS_PATH}/{missing_id}/files")
        missing_proj_post = await client.post(
            f"{PROJECTS_PATH}/{missing_id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("a.mp3", b"bytes", "audio/mpeg")},
        )
        foreign_folder_get = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"folder_id": str(foreign_folder.id)},
        )
        foreign_folder_post = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"folder_id": str(foreign_folder.id), "language": "en", "model_name": "base"},
            files={"file": ("a.mp3", b"bytes", "audio/mpeg")},
        )

    assert missing_proj_get.status_code == 404
    assert missing_proj_get.json()["error_code"] == "PROJECT_NOT_FOUND"
    assert missing_proj_post.status_code == 404
    assert missing_proj_post.json()["error_code"] == "PROJECT_NOT_FOUND"
    assert foreign_folder_get.status_code == 404
    assert foreign_folder_get.json()["error_code"] == "FOLDER_NOT_FOUND"
    assert foreign_folder_post.status_code == 404
    assert foreign_folder_post.json()["error_code"] == "FOLDER_NOT_FOUND"


async def test_project_list_and_detail_return_real_file_count_across_root_and_nested_folders(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Alpha")
    empty_project = await _create_project(db_session, "Beta")
    parent_folder = await _create_folder(db_session, project.id, "Season 1")
    nested_folder = await _create_folder(
        db_session,
        project.id,
        "Raw Audio",
        parent_id=parent_folder.id,
    )

    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        for folder_id, filename in [
            (None, "root.mp3"),
            (parent_folder.id, "parent.wav"),
            (nested_folder.id, "nested.mkv"),
        ]:
            data = {"language": "en", "model_name": "base"}
            if folder_id is not None:
                data["folder_id"] = str(folder_id)
            resp = await client.post(
                f"{PROJECTS_PATH}/{project.id}/files",
                data=data,
                files={"file": (filename, b"media-bytes", "application/octet-stream")},
            )
            assert resp.status_code == 201

        list_resp = await client.get(PROJECTS_PATH)
        detail_resp = await client.get(f"{PROJECTS_PATH}/{project.id}")

    assert list_resp.status_code == 200
    items_by_id = {item["id"]: item for item in list_resp.json()["items"]}
    assert items_by_id[str(project.id)]["file_count"] == 3
    assert items_by_id[str(empty_project.id)]["file_count"] == 0

    assert detail_resp.status_code == 200
    assert detail_resp.json()["file_count"] == 3
    assert detail_resp.json()["folder_count"] == 2


async def test_download_file_streams_original_bytes_with_attachment_header(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Podcast")
    other_project = await _create_project(db_session, "Other")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    raw_bytes = b"RIFF\x24\x00\x00\x00WAVEfmt-original-audio-payload"
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("episode 1.wav", raw_bytes, "audio/wav")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        download = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_id}/download")
        wrong_project = await client.get(
            f"{PROJECTS_PATH}/{other_project.id}/files/{file_id}/download"
        )
        missing_file = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files/01950000-0000-7000-8000-000000000099/download"
        )

        # If the stored media file is removed externally, download returns 404
        (storage_dir / file_id).unlink()
        missing_on_disk = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_id}/download")

    assert download.status_code == 200
    assert download.content == raw_bytes
    assert download.headers["content-type"].startswith("audio/wav")
    assert download.headers["content-disposition"].startswith("attachment;")
    assert "episode%201.wav" in download.headers["content-disposition"]
    assert wrong_project.status_code == 404
    assert missing_file.status_code == 404
    assert missing_on_disk.status_code == 404


async def test_rename_file_updates_display_name_only_and_allows_duplicates(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Interviews")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        first = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("take-1.mp3", b"audio-1", "audio/mpeg")},
        )
        second = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("take-2.mp3", b"audio-2", "audio/mpeg")},
        )
        assert first.status_code == 201
        assert second.status_code == 201
        first_id = first.json()["id"]
        second_id = second.json()["id"]

        renamed = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{first_id}",
            json={"name": "  Final Cut.mp3  "},
        )
        duplicate = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{second_id}",
            json={"name": "Final Cut.mp3"},
        )
        download_renamed = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files/{first_id}/download"
        )
        empty_name = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{first_id}",
            json={"name": "   "},
        )
        too_long = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{first_id}",
            json={"name": "a" * 256},
        )
        missing = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/01950000-0000-7000-8000-000000000099",
            json={"name": "valid.mp3"},
        )

    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Final Cut.mp3"
    assert renamed.json()["original_filename"] == "take-1.mp3"

    assert duplicate.status_code == 200
    assert duplicate.json()["name"] == "Final Cut.mp3"

    # Stored disk key and bytes remain unchanged, while download uses new display name
    db_file = await db_session.get(File, UUID(first_id))
    assert db_file is not None
    assert db_file.storage_key == first_id
    assert (storage_dir / first_id).read_bytes() == b"audio-1"
    assert download_renamed.status_code == 200
    assert download_renamed.content == b"audio-1"
    assert "Final%20Cut.mp3" in download_renamed.headers["content-disposition"]

    assert empty_name.status_code == 422
    assert too_long.status_code == 422
    assert missing.status_code == 404


async def test_delete_file_removes_row_segments_disk_file_and_updates_project_file_count(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Cleanup")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = UUID(upload.json()["id"])

        # Attach a Segment to verify cascade delete
        db_session.add(
            Segment(
                file_id=file_id,
                position=0,
                start_seconds=0.0,
                end_seconds=2.5,
                text="Hello world",
                is_edited=False,
                words=[],
            )
        )
        await db_session.commit()

        assert (storage_dir / str(file_id)).is_file()

        delete_resp = await client.delete(f"{PROJECTS_PATH}/{project.id}/files/{file_id}")
        delete_again = await client.delete(f"{PROJECTS_PATH}/{project.id}/files/{file_id}")
        project_detail = await client.get(f"{PROJECTS_PATH}/{project.id}")

    assert delete_resp.status_code == 204
    assert delete_again.status_code == 404
    assert not (storage_dir / str(file_id)).exists()
    assert project_detail.status_code == 200
    assert project_detail.json()["file_count"] == 0

    db_session.expire_all()
    assert await db_session.get(File, file_id) is None
    remaining_segments = list(
        await db_session.scalars(select(Segment).where(Segment.file_id == file_id))
    )
    assert remaining_segments == []


async def test_deleting_folder_and_project_cleans_up_descendant_media_files_on_disk(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Season Archive")
    other_project = await _create_project(db_session, "Keep Me")
    parent_folder = await _create_folder(db_session, project.id, "Season 1")
    nested_folder = await _create_folder(
        db_session,
        project.id,
        "Raw Audio",
        parent_id=parent_folder.id,
    )
    sibling_folder = await _create_folder(db_session, project.id, "Season 2")

    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:

        async def _upload(proj_id: UUID, filename: str, folder_id: UUID | None = None) -> str:
            data = {"language": "en", "model_name": "base"}
            if folder_id is not None:
                data["folder_id"] = str(folder_id)
            resp = await client.post(
                f"{PROJECTS_PATH}/{proj_id}/files",
                data=data,
                files={"file": (filename, b"media-bytes", "audio/mpeg")},
            )
            assert resp.status_code == 201
            return str(resp.json()["id"])

        root_file_id = await _upload(project.id, "root.mp3")
        parent_file_id = await _upload(project.id, "parent.mp3", parent_folder.id)
        nested_file_id = await _upload(project.id, "nested.mp3", nested_folder.id)
        sibling_file_id = await _upload(project.id, "sibling.mp3", sibling_folder.id)
        other_project_file_id = await _upload(other_project.id, "other.mp3")

        # Deleting parent_folder cleans up parent_file and nested_file only
        del_folder = await client.delete(f"{PROJECTS_PATH}/{project.id}/folders/{parent_folder.id}")
        assert del_folder.status_code == 204

        assert not (storage_dir / parent_file_id).exists()
        assert not (storage_dir / nested_file_id).exists()
        assert (storage_dir / root_file_id).is_file()
        assert (storage_dir / sibling_file_id).is_file()
        assert (storage_dir / other_project_file_id).is_file()

        # Deleting project cleans up remaining project files (root + sibling) only
        del_project = await client.delete(f"{PROJECTS_PATH}/{project.id}")
        assert del_project.status_code == 204

        assert not (storage_dir / root_file_id).exists()
        assert not (storage_dir / sibling_file_id).exists()
        assert (storage_dir / other_project_file_id).is_file()


async def test_patch_file_moves_between_root_folder_and_nested_folder(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Interviews")
    folder_a = await _create_folder(db_session, project.id, "Season 1")
    folder_b = await _create_folder(db_session, project.id, "Raw", parent_id=folder_a.id)
    folder_c = await _create_folder(db_session, project.id, "Day 1", parent_id=folder_b.id)

    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("guest.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        # Move from Project root -> Folder A
        move_to_a = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}",
            json={"folder_id": str(folder_a.id)},
        )
        assert move_to_a.status_code == 200
        assert move_to_a.json()["folder_id"] == str(folder_a.id)

        root_list = await client.get(f"{PROJECTS_PATH}/{project.id}/files")
        folder_a_list = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"folder_id": str(folder_a.id)},
        )
        assert root_list.json() == []
        assert [item["id"] for item in folder_a_list.json()] == [file_id]

        # Move from Folder A -> deeply nested Folder C (depth 3)
        move_to_c = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}",
            json={"folder_id": str(folder_c.id)},
        )
        assert move_to_c.status_code == 200
        assert move_to_c.json()["folder_id"] == str(folder_c.id)

        folder_c_list = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"folder_id": str(folder_c.id)},
        )
        assert [item["id"] for item in folder_c_list.json()] == [file_id]

        # Move from nested Folder C -> Project root (folder_id: null)
        move_to_root = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}",
            json={"folder_id": None},
        )
        assert move_to_root.status_code == 200
        assert move_to_root.json()["folder_id"] is None

        root_list_after = await client.get(f"{PROJECTS_PATH}/{project.id}/files")
        assert [item["id"] for item in root_list_after.json()] == [file_id]


async def test_patch_file_rejects_cross_project_missing_target_and_empty_payload(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Project A")
    other_project = await _create_project(db_session, "Project B")
    foreign_folder = await _create_folder(db_session, other_project.id, "Foreign")
    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        cross_project = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}",
            json={"folder_id": str(foreign_folder.id)},
        )
        missing_folder = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}",
            json={"folder_id": str(missing_id)},
        )
        missing_file = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{missing_id}",
            json={"folder_id": None},
        )
        missing_project = await client.patch(
            f"{PROJECTS_PATH}/{missing_id}/files/{file_id}",
            json={"folder_id": None},
        )
        empty_payload = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}",
            json={},
        )

    assert cross_project.status_code == 404
    assert cross_project.json()["detail"] == "Folder not found"
    assert missing_folder.status_code == 404
    assert missing_folder.json()["detail"] == "Folder not found"
    assert missing_file.status_code == 404
    assert missing_file.json()["detail"] == "File not found"
    assert missing_project.status_code == 404
    assert missing_project.json()["detail"] == "Project not found"
    assert empty_payload.status_code == 422


async def test_list_files_subtree_search_matches_case_insensitively_within_scope(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Research")
    other_project = await _create_project(db_session, "Other")
    folder_interviews = await _create_folder(db_session, project.id, "Interviews")
    folder_raw = await _create_folder(db_session, project.id, "Raw", parent_id=folder_interviews.id)
    folder_day1 = await _create_folder(db_session, project.id, "Day 1", parent_id=folder_raw.id)
    folder_sibling = await _create_folder(db_session, project.id, "Notes")

    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        uploads = [
            (project.id, None, "Kickoff_Interview.mp3"),
            (project.id, folder_interviews.id, "interview-part-1.wav"),
            (project.id, folder_day1.id, "Deep_INTERVIEW_100%.mp3"),
            (project.id, folder_sibling.id, "sibling-interview.mp3"),
            (project.id, folder_raw.id, "music-bed.mp3"),
            (other_project.id, None, "foreign-interview.mp3"),
        ]
        for proj_id, fld_id, filename in uploads:
            data = {"language": "en", "model_name": "base"}
            if fld_id is not None:
                data["folder_id"] = str(fld_id)
            resp = await client.post(
                f"{PROJECTS_PATH}/{proj_id}/files",
                data=data,
                files={"file": (filename, b"audio-bytes", "audio/mpeg")},
            )
            assert resp.status_code == 201

        # Root subtree search: matches across root and all descendant folders in project
        root_search = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"q": "InTeRvIeW"},
        )
        assert root_search.status_code == 200
        assert {item["name"] for item in root_search.json()} == {
            "Kickoff_Interview.mp3",
            "interview-part-1.wav",
            "Deep_INTERVIEW_100%.mp3",
            "sibling-interview.mp3",
        }

        # Folder subtree search: only current folder and its descendants (excludes root & sibling)
        folder_search = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"folder_id": str(folder_interviews.id), "q": "interview"},
        )
        assert folder_search.status_code == 200
        assert {item["name"] for item in folder_search.json()} == {
            "interview-part-1.wav",
            "Deep_INTERVIEW_100%.mp3",
        }

        # LIKE wildcards (%, _) are treated as literals
        wildcard_search = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"q": "100%"},
        )
        assert wildcard_search.status_code == 200
        assert [item["name"] for item in wildcard_search.json()] == ["Deep_INTERVIEW_100%.mp3"]

        # Whitespace-only query falls back to normal non-recursive listing
        blank_search = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files",
            params={"q": "   "},
        )
        assert blank_search.status_code == 200
        assert [item["name"] for item in blank_search.json()] == ["Kickoff_Interview.mp3"]


async def test_get_file_detail_returns_metadata_ordered_segments_and_404_on_mismatch(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Interviews")
    other_project = await _create_project(db_session, "Other")
    folder = await _create_folder(db_session, project.id, "Day 1")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"folder_id": str(folder.id), "language": "en", "model_name": "base"},
            files={"file": ("episode-1.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = UUID(upload.json()["id"])

        # Queued file returns full metadata and empty segments
        queued_resp = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_id}")
        assert queued_resp.status_code == 200
        queued_body = queued_resp.json()
        assert queued_body["id"] == str(file_id)
        assert queued_body["project_id"] == str(project.id)
        assert queued_body["folder_id"] == str(folder.id)
        assert queued_body["name"] == "episode-1.mp3"
        assert queued_body["status"] == "queued"
        assert queued_body["segments"] == []

        # Insert segments out of order and mark file completed
        db_file = await db_session.get(File, file_id)
        assert db_file is not None
        db_file.status = "completed"
        db_file.progress_percent = 100
        db_session.add_all(
            [
                Segment(
                    file_id=file_id,
                    position=1,
                    start_seconds=3.5,
                    end_seconds=7.2,
                    text="Second passage.",
                    is_edited=True,
                    words=[],
                ),
                Segment(
                    file_id=file_id,
                    position=0,
                    start_seconds=0.0,
                    end_seconds=3.4,
                    text="First passage.",
                    is_edited=False,
                    words=[],
                ),
            ]
        )
        await db_session.commit()

        completed_resp = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_id}")
        assert completed_resp.status_code == 200
        completed_body = completed_resp.json()
        assert completed_body["status"] == "completed"
        assert [seg["position"] for seg in completed_body["segments"]] == [0, 1]
        assert [seg["text"] for seg in completed_body["segments"]] == [
            "First passage.",
            "Second passage.",
        ]
        assert completed_body["segments"][0]["start_seconds"] == 0.0
        assert completed_body["segments"][0]["end_seconds"] == 3.4
        assert completed_body["segments"][0]["is_edited"] is False
        assert completed_body["segments"][1]["is_edited"] is True

        # 404 when mismatched project_id, missing file_id, or missing project_id
        wrong_project = await client.get(f"{PROJECTS_PATH}/{other_project.id}/files/{file_id}")
        missing_file = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files/01950000-0000-7000-8000-000000000099"
        )
        missing_project = await client.get(
            f"{PROJECTS_PATH}/01950000-0000-7000-8000-000000000098/files/{file_id}"
        )

    assert wrong_project.status_code == 404
    assert missing_file.status_code == 404
    assert missing_project.status_code == 404


async def test_stream_file_audio_supports_http_range_and_404_handling(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Streaming")
    other_project = await _create_project(db_session, "Foreign")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)
    payload = b"0123456789abcdefghijklmnopqrstuvwxyz"

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.mp4", payload, "video/mp4")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        # Full response advertises byte range support and streams inline
        full_resp = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_id}/audio")
        assert full_resp.status_code == 200
        assert full_resp.content == payload
        assert full_resp.headers["accept-ranges"] == "bytes"
        assert full_resp.headers["content-type"].startswith("video/mp4")
        assert "attachment" not in full_resp.headers.get("content-disposition", "")

        # Partial Range request returns 206 Partial Content with Content-Range
        range_resp = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}/audio",
            headers={"Range": "bytes=4-13"},
        )
        assert range_resp.status_code == 206
        assert range_resp.content == payload[4:14]
        assert range_resp.headers["accept-ranges"] == "bytes"
        assert range_resp.headers["content-range"] == f"bytes 4-13/{len(payload)}"
        assert range_resp.headers["content-length"] == "10"

        # Open-ended Range request returns tail bytes
        tail_resp = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}/audio",
            headers={"Range": "bytes=30-"},
        )
        assert tail_resp.status_code == 206
        assert tail_resp.content == payload[30:]
        assert tail_resp.headers["content-range"] == f"bytes 30-{len(payload) - 1}/{len(payload)}"

        # Out-of-bounds Range returns 416
        invalid_range = await client.get(
            f"{PROJECTS_PATH}/{project.id}/files/{file_id}/audio",
            headers={"Range": "bytes=999-1000"},
        )
        assert invalid_range.status_code == 416

        # Mismatched project returns 404
        wrong_project = await client.get(
            f"{PROJECTS_PATH}/{other_project.id}/files/{file_id}/audio"
        )
        assert wrong_project.status_code == 404

        # Missing stored media on disk returns 404
        (storage_dir / file_id).unlink()
        missing_disk = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_id}/audio")
        assert missing_disk.status_code == 404


async def test_patch_segment_updates_text_marks_edited_validates_and_checks_ownership(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Interviews")
    other_project = await _create_project(db_session, "Other")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)
    missing_id = UUID("01950000-0000-7000-8000-000000000099")

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload_a = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("episode-1.mp3", b"audio-bytes", "audio/mpeg")},
        )
        upload_b = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("episode-2.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload_a.status_code == 201
        assert upload_b.status_code == 201
        file_a_id = UUID(upload_a.json()["id"])
        file_b_id = UUID(upload_b.json()["id"])

        db_file_a = await db_session.get(File, file_a_id)
        db_file_b = await db_session.get(File, file_b_id)
        assert db_file_a is not None
        assert db_file_b is not None
        db_file_a.status = "completed"
        db_file_a.progress_percent = 100
        db_file_b.status = "completed"
        db_file_b.progress_percent = 100

        seg_a = Segment(
            file_id=file_a_id,
            position=0,
            start_seconds=0.0,
            end_seconds=3.5,
            text="Original transcript text.",
            is_edited=False,
            words=[],
        )
        seg_b = Segment(
            file_id=file_b_id,
            position=0,
            start_seconds=0.0,
            end_seconds=2.0,
            text="Other file segment.",
            is_edited=False,
            words=[],
        )
        db_session.add_all([seg_a, seg_b])
        await db_session.commit()
        await db_session.refresh(seg_a)
        await db_session.refresh(seg_b)

        # Valid PATCH trims whitespace, updates text, and sets is_edited = True
        patch_resp = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_a_id}/segments/{seg_a.id}",
            json={"text": "  Corrected transcript text.  "},
        )
        assert patch_resp.status_code == 200
        patch_body = patch_resp.json()
        assert patch_body["id"] == str(seg_a.id)
        assert patch_body["position"] == 0
        assert patch_body["start_seconds"] == 0.0
        assert patch_body["end_seconds"] == 3.5
        assert patch_body["text"] == "Corrected transcript text."
        assert patch_body["is_edited"] is True

        # Change persists across subsequent detail reads
        detail_resp = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{file_a_id}")
        assert detail_resp.status_code == 200
        segments = detail_resp.json()["segments"]
        assert len(segments) == 1
        assert segments[0]["text"] == "Corrected transcript text."
        assert segments[0]["is_edited"] is True

        # Empty or whitespace-only text fails validation with 422
        empty_resp = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_a_id}/segments/{seg_a.id}",
            json={"text": ""},
        )
        whitespace_resp = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_a_id}/segments/{seg_a.id}",
            json={"text": "   \t\n  "},
        )
        assert empty_resp.status_code == 422
        assert whitespace_resp.status_code == 422

        # 404 when project, file, or segment is missing or mismatched
        wrong_project = await client.patch(
            f"{PROJECTS_PATH}/{other_project.id}/files/{file_a_id}/segments/{seg_a.id}",
            json={"text": "Nope"},
        )
        missing_project = await client.patch(
            f"{PROJECTS_PATH}/{missing_id}/files/{file_a_id}/segments/{seg_a.id}",
            json={"text": "Nope"},
        )
        missing_file = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{missing_id}/segments/{seg_a.id}",
            json={"text": "Nope"},
        )
        wrong_file_segment = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_a_id}/segments/{seg_b.id}",
            json={"text": "Nope"},
        )
        missing_segment = await client.patch(
            f"{PROJECTS_PATH}/{project.id}/files/{file_a_id}/segments/{missing_id}",
            json={"text": "Nope"},
        )

    assert wrong_project.status_code == 404
    assert missing_project.status_code == 404
    assert missing_file.status_code == 404
    assert wrong_file_segment.status_code == 404
    assert missing_segment.status_code == 404


async def test_export_transcript_formats_zip_constraints_and_rejections(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "Exports")
    other_project = await _create_project(db_session, "Other Exports")
    storage_dir = tmp_path / "media"
    app = _build_files_app(database_settings, db_engine, storage_dir=storage_dir)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload_completed = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("keynote.mp3", b"audio-bytes", "audio/mpeg")},
        )
        upload_queued = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("pending.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload_completed.status_code == 201
        assert upload_queued.status_code == 201
        completed_id = UUID(upload_completed.json()["id"])
        queued_id = UUID(upload_queued.json()["id"])

        db_completed = await db_session.get(File, completed_id)
        assert db_completed is not None
        db_completed.status = "completed"
        db_completed.progress_percent = 100
        db_session.add_all(
            [
                Segment(
                    file_id=completed_id,
                    position=0,
                    start_seconds=0.0,
                    end_seconds=3.0,
                    text="Hello world. Next",
                    is_edited=False,
                    words=[
                        {"word": " Hello", "start": 0.0, "end": 1.0},
                        {"word": " world.", "start": 1.0, "end": 2.0},
                        {"word": " Next", "start": 2.0, "end": 3.0},
                    ],
                ),
                Segment(
                    file_id=completed_id,
                    position=1,
                    start_seconds=4.0,
                    end_seconds=8.0,
                    text="a bbb",
                    is_edited=True,
                    words=[{"word": "stale", "start": 4.0, "end": 8.0}],
                ),
            ]
        )
        await db_session.commit()

        # Incomplete file rejected with 409
        incomplete_resp = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{queued_id}/export",
            json={"formats": ["srt"]},
        )
        assert incomplete_resp.status_code == 409

        # Empty formats rejected with 422
        empty_formats = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{completed_id}/export",
            json={"formats": []},
        )
        assert empty_formats.status_code == 422

        # Mismatched project returns 404
        wrong_project = await client.post(
            f"{PROJECTS_PATH}/{other_project.id}/files/{completed_id}/export",
            json={"formats": ["srt"]},
        )
        assert wrong_project.status_code == 404

        # Single SRT export uses stored word timestamps, sentence split, and interpolation
        srt_resp = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{completed_id}/export",
            json={
                "formats": ["srt"],
                "max_words": 1,
                "max_duration": 10.0,
                "max_chars": 80,
                "sentence_aware": True,
            },
        )
        assert srt_resp.status_code == 200
        assert srt_resp.headers["content-type"].startswith("application/x-subrip")
        assert srt_resp.headers["content-disposition"] == 'attachment; filename="keynote.srt"'
        assert srt_resp.text == (
            "1\n00:00:00,000 --> 00:00:01,000\nHello\n\n"
            "2\n00:00:01,000 --> 00:00:02,000\nworld.\n\n"
            "3\n00:00:02,000 --> 00:00:03,000\nNext\n\n"
            "4\n00:00:04,000 --> 00:00:05,000\na\n\n"
            "5\n00:00:05,000 --> 00:00:08,000\nbbb\n"
        )

        # Single CSV export has header + millisecond dot timestamps
        csv_resp = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{completed_id}/export",
            json={"formats": ["csv"]},
        )
        assert csv_resp.status_code == 200
        assert csv_resp.headers["content-type"].startswith("text/csv")
        assert csv_resp.headers["content-disposition"] == 'attachment; filename="keynote.csv"'
        rows = list(csv.reader(io.StringIO(csv_resp.text)))
        assert rows == [
            ["start", "end", "text"],
            ["00:00:00.000", "00:00:02.000", "Hello world."],
            ["00:00:02.000", "00:00:08.000", "Next a bbb"],
        ]

        # Single TXT export
        txt_resp = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{completed_id}/export",
            json={"formats": ["txt"], "sentence_aware": True},
        )
        assert txt_resp.status_code == 200
        assert txt_resp.headers["content-type"].startswith("text/plain")
        assert txt_resp.headers["content-disposition"] == 'attachment; filename="keynote.txt"'
        assert txt_resp.text == "Hello world.\nNext a bbb\n"

        # Multiple formats return a .zip bundle containing all selected formats
        zip_resp = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{completed_id}/export",
            json={"formats": ["txt", "csv", "srt"]},
        )
        assert zip_resp.status_code == 200
        assert zip_resp.headers["content-type"] == "application/zip"
        assert (
            zip_resp.headers["content-disposition"]
            == 'attachment; filename="keynote-transcript.zip"'
        )
        with zipfile.ZipFile(io.BytesIO(zip_resp.content)) as archive:
            assert archive.namelist() == ["keynote.txt", "keynote.csv", "keynote.srt"]
            assert archive.read("keynote.txt").decode("utf-8") == "Hello world.\nNext a bbb\n"


@pytest.mark.parametrize("language", ["ja", "es", "jw"])
async def test_upload_accepts_newly_supported_languages_and_persists_code(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    language: str,
) -> None:
    project = await _create_project(db_session)
    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": language, "model_name": "base"},
            files={"file": (f"clip-{language}.wav", b"audio-data", "audio/wav")},
        )
        assert upload.status_code == 201
        body = upload.json()
        assert body["language"] == language

        detail = await client.get(f"{PROJECTS_PATH}/{project.id}/files/{body['id']}")
        assert detail.status_code == 200
        assert detail.json()["language"] == language


@pytest.mark.parametrize("language", ["", "xx", "jv", "english"])
async def test_upload_rejects_invalid_or_empty_language_codes(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    language: str,
) -> None:
    project = await _create_project(db_session)
    app = _build_files_app(database_settings, db_engine, storage_dir=tmp_path / "media")

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": language, "model_name": "base"},
            files={"file": ("clip.wav", b"audio-data", "audio/wav")},
        )
        assert upload.status_code == 422


@pytest.mark.parametrize("model_name", ["large-v3", "large-v3-turbo"])
async def test_upload_accepts_cantonese_with_supported_large_v3_models(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    model_name: str,
) -> None:
    project = await _create_project(db_session)
    all_models = StubModelCacheInspector(available=set(TranscriptionModel))
    app = _build_files_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        model_inspector=all_models,
    )

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "yue", "model_name": model_name},
            files={"file": ("cantonese.wav", b"audio-data", "audio/wav")},
        )
        assert upload.status_code == 201
        body = upload.json()
        assert body["language"] == "yue"
        assert body["model_name"] == model_name


@pytest.mark.parametrize("model_name", ["tiny", "base", "small", "medium"])
async def test_upload_rejects_cantonese_with_unsupported_models(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    model_name: str,
) -> None:
    project = await _create_project(db_session)
    all_models = StubModelCacheInspector(available=set(TranscriptionModel))
    app = _build_files_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        model_inspector=all_models,
    )

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "yue", "model_name": model_name},
            files={"file": ("cantonese.wav", b"audio-data", "audio/wav")},
        )
        assert upload.status_code == 422
        detail = upload.json()["detail"].lower()
        assert "yue" in detail or "cantonese" in detail
        assert "large-v3" in detail
