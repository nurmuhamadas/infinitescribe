from datetime import UTC, datetime, timedelta
from uuid import UUID

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.models.folder import Folder
from infinitescribe.models.project import Project

pytestmark = pytest.mark.database

PROJECTS_PATH = "/api/v1/projects"


def folders_path(project_id: UUID) -> str:
    return f"{PROJECTS_PATH}/{project_id}/folders"


def folder_path(project_id: UUID, folder_id: UUID) -> str:
    return f"{PROJECTS_PATH}/{project_id}/folders/{folder_id}"


async def create_project_row(
    session: AsyncSession,
    name: str,
    description: str | None = None,
) -> Project:
    project = Project(name=name, description=description)
    session.add(project)
    await session.commit()
    await session.refresh(project)
    return project


async def test_list_folders_returns_empty_list_for_project_without_folders(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Podcast Season 1")

    response = await database_client.get(folders_path(project.id))

    assert response.status_code == 200
    assert response.json() == []


async def test_list_folders_returns_404_when_project_not_found(
    database_client: AsyncClient,
) -> None:
    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    response = await database_client.get(folders_path(missing_id))

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Project not found",
        "error_code": "PROJECT_NOT_FOUND",
    }


async def test_list_folders_returns_project_folders_ordered_newest_first(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Main Project")
    other_project = await create_project_row(db_session, "Other Project")

    base_time = datetime(2026, 12, 15, 10, 0, tzinfo=UTC)
    older_root = Folder(
        id=UUID("0195a1b2-c3d4-7000-8000-000000000001"),
        project_id=project.id,
        parent_id=None,
        name="Older Root",
        created_at=base_time,
        updated_at=base_time,
    )
    tie_low = Folder(
        id=UUID("0195a1b2-c3d4-7000-8000-000000000002"),
        project_id=project.id,
        parent_id=older_root.id,
        name="Tie Low",
        created_at=base_time + timedelta(minutes=1),
        updated_at=base_time + timedelta(minutes=1),
    )
    tie_high = Folder(
        id=UUID("0195a1b2-c3d4-7000-8000-000000000003"),
        project_id=project.id,
        parent_id=None,
        name="Tie High",
        created_at=base_time + timedelta(minutes=1),
        updated_at=base_time + timedelta(minutes=1),
    )
    other_folder = Folder(
        project_id=other_project.id,
        parent_id=None,
        name="Foreign Folder",
        created_at=base_time + timedelta(minutes=2),
        updated_at=base_time + timedelta(minutes=2),
    )
    db_session.add_all([older_root, tie_low, tie_high, other_folder])
    await db_session.commit()

    response = await database_client.get(folders_path(project.id))

    assert response.status_code == 200
    body = response.json()
    assert [item["name"] for item in body] == ["Tie High", "Tie Low", "Older Root"]
    assert set(body[0]) == {
        "id",
        "project_id",
        "parent_id",
        "name",
        "created_at",
        "updated_at",
    }
    assert body[0]["project_id"] == str(project.id)
    assert body[0]["parent_id"] is None
    assert body[1]["parent_id"] == str(older_root.id)


async def test_create_root_folder_trims_name_and_returns_201(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Interviews")

    response = await database_client.post(
        folders_path(project.id),
        json={"name": "  Season 1  "},
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {
        "id",
        "project_id",
        "parent_id",
        "name",
        "created_at",
        "updated_at",
    }
    assert body["project_id"] == str(project.id)
    assert body["parent_id"] is None
    assert body["name"] == "Season 1"
    assert UUID(body["id"]).version == 7
    assert datetime.fromisoformat(body["created_at"]).utcoffset() == timedelta(0)
    assert datetime.fromisoformat(body["updated_at"]).utcoffset() == timedelta(0)


async def test_create_nested_folders_up_to_level_3_and_rejects_level_4(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Deep Study")

    level_1 = await database_client.post(
        folders_path(project.id),
        json={"name": "Level 1"},
    )
    assert level_1.status_code == 201
    level_1_id = level_1.json()["id"]

    level_2 = await database_client.post(
        folders_path(project.id),
        json={"name": "Level 2", "parent_id": level_1_id},
    )
    assert level_2.status_code == 201
    level_2_id = level_2.json()["id"]
    assert level_2.json()["parent_id"] == level_1_id

    level_3 = await database_client.post(
        folders_path(project.id),
        json={"name": "Level 3", "parent_id": level_2_id},
    )
    assert level_3.status_code == 201
    level_3_id = level_3.json()["id"]
    assert level_3.json()["parent_id"] == level_2_id

    level_4 = await database_client.post(
        folders_path(project.id),
        json={"name": "Level 4", "parent_id": level_3_id},
    )
    assert level_4.status_code == 422
    assert level_4.json() == {
        "detail": "Folders cannot be nested more than 3 levels deep",
        "error_code": "FOLDER_DEPTH_LIMIT",
        "error_params": {"max_depth": 3},
    }


async def test_create_folder_returns_404_for_missing_project(
    database_client: AsyncClient,
) -> None:
    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    response = await database_client.post(
        folders_path(missing_id),
        json={"name": "Root Folder"},
    )

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Project not found",
        "error_code": "PROJECT_NOT_FOUND",
    }


async def test_create_folder_rejects_missing_or_cross_project_parent(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project_a = await create_project_row(db_session, "Project A")
    project_b = await create_project_row(db_session, "Project B")

    foreign_parent = await database_client.post(
        folders_path(project_b.id),
        json={"name": "Foreign Parent"},
    )
    assert foreign_parent.status_code == 201
    foreign_parent_id = foreign_parent.json()["id"]

    missing_parent_id = str(UUID("00000000-0000-7000-8000-000000000099"))

    missing_resp = await database_client.post(
        folders_path(project_a.id),
        json={"name": "Child", "parent_id": missing_parent_id},
    )
    assert missing_resp.status_code == 404
    assert missing_resp.json() == {
        "detail": "Parent folder not found",
        "error_code": "PARENT_FOLDER_NOT_FOUND",
    }

    cross_resp = await database_client.post(
        folders_path(project_a.id),
        json={"name": "Child", "parent_id": foreign_parent_id},
    )
    assert cross_resp.status_code == 404
    assert cross_resp.json() == {
        "detail": "Parent folder not found",
        "error_code": "PARENT_FOLDER_NOT_FOUND",
    }


@pytest.mark.parametrize("bad_name", ["", "   ", "\t\n", "a" * 61])
async def test_create_folder_rejects_invalid_names(
    database_client: AsyncClient,
    db_session: AsyncSession,
    bad_name: str,
) -> None:
    project = await create_project_row(db_session, "Validation Project")

    response = await database_client.post(
        folders_path(project.id),
        json={"name": bad_name},
    )

    assert response.status_code == 422


async def test_create_folder_enforces_case_insensitive_sibling_uniqueness(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Uniqueness Project")

    first = await database_client.post(
        folders_path(project.id),
        json={"name": "Raw Audio"},
    )
    assert first.status_code == 201
    first_id = first.json()["id"]

    # Case-insensitive collision at Project root (parent_id IS NULL)
    root_collision = await database_client.post(
        folders_path(project.id),
        json={"name": "raw audio"},
    )
    assert root_collision.status_code == 409

    # Same name is allowed under a different parent
    nested_same_name = await database_client.post(
        folders_path(project.id),
        json={"name": "Raw Audio", "parent_id": first_id},
    )
    assert nested_same_name.status_code == 201

    # Case-insensitive collision under the same parent
    nested_collision = await database_client.post(
        folders_path(project.id),
        json={"name": "RAW AUDIO", "parent_id": first_id},
    )
    assert nested_collision.status_code == 409


async def test_project_detail_and_list_compute_folder_count_across_all_levels(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project_with_folders = await create_project_row(db_session, "Alpha Project")
    empty_project = await create_project_row(db_session, "Beta Project")

    l1 = await database_client.post(
        folders_path(project_with_folders.id),
        json={"name": "Season 1"},
    )
    assert l1.status_code == 201
    l1_id = l1.json()["id"]

    l2 = await database_client.post(
        folders_path(project_with_folders.id),
        json={"name": "Episode 1", "parent_id": l1_id},
    )
    assert l2.status_code == 201
    l2_id = l2.json()["id"]

    l3 = await database_client.post(
        folders_path(project_with_folders.id),
        json={"name": "Raw Takes", "parent_id": l2_id},
    )
    assert l3.status_code == 201

    detail_resp = await database_client.get(f"{PROJECTS_PATH}/{project_with_folders.id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["folder_count"] == 3

    patch_resp = await database_client.patch(
        f"{PROJECTS_PATH}/{project_with_folders.id}",
        json={"description": "Updated"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["folder_count"] == 3

    list_resp = await database_client.get(PROJECTS_PATH)
    assert list_resp.status_code == 200
    counts_by_id = {item["id"]: item["folder_count"] for item in list_resp.json()["items"]}
    assert counts_by_id == {
        str(project_with_folders.id): 3,
        str(empty_project.id): 0,
    }


async def test_deleting_project_cascades_to_its_folders(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Disposable Project")

    root = await database_client.post(
        folders_path(project.id),
        json={"name": "Root"},
    )
    assert root.status_code == 201
    child = await database_client.post(
        folders_path(project.id),
        json={"name": "Child", "parent_id": root.json()["id"]},
    )
    assert child.status_code == 201

    delete_resp = await database_client.delete(f"{PROJECTS_PATH}/{project.id}")
    assert delete_resp.status_code == 204

    folders_resp = await database_client.get(folders_path(project.id))
    assert folders_resp.status_code == 404
    remaining = list(
        await db_session.scalars(select(Folder).where(Folder.project_id == project.id))
    )
    assert remaining == []


async def test_rename_folder_trims_name_and_returns_200(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Interviews")
    created = await database_client.post(
        folders_path(project.id),
        json={"name": "Season 1"},
    )
    assert created.status_code == 201
    folder_id = UUID(created.json()["id"])

    response = await database_client.patch(
        folder_path(project.id, folder_id),
        json={"name": "  Season One  "},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(folder_id)
    assert body["project_id"] == str(project.id)
    assert body["parent_id"] is None
    assert body["name"] == "Season One"


async def test_rename_folder_allows_case_change_on_same_folder_and_persists(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Podcasts")
    created = await database_client.post(
        folders_path(project.id),
        json={"name": "Season 1"},
    )
    assert created.status_code == 201
    folder_id = UUID(created.json()["id"])

    response = await database_client.patch(
        folder_path(project.id, folder_id),
        json={"name": "season 1"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "season 1"

    listed = await database_client.get(folders_path(project.id))
    assert listed.status_code == 200
    assert [item["name"] for item in listed.json()] == ["season 1"]


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"name": None},
        {"name": ""},
        {"name": "   "},
        {"name": "a" * 61},
    ],
)
async def test_rename_folder_rejects_invalid_payloads_with_422(
    database_client: AsyncClient,
    db_session: AsyncSession,
    payload: dict[str, object],
) -> None:
    project = await create_project_row(db_session, "Validation Project")
    created = await database_client.post(
        folders_path(project.id),
        json={"name": "Valid Name"},
    )
    assert created.status_code == 201
    folder_id = UUID(created.json()["id"])

    response = await database_client.patch(
        folder_path(project.id, folder_id),
        json=payload,
    )

    assert response.status_code == 422


async def test_rename_folder_accepts_60_character_name(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Max Length Project")
    created = await database_client.post(
        folders_path(project.id),
        json={"name": "Short"},
    )
    assert created.status_code == 201
    folder_id = UUID(created.json()["id"])
    max_name = "a" * 60

    response = await database_client.patch(
        folder_path(project.id, folder_id),
        json={"name": max_name},
    )

    assert response.status_code == 200
    assert response.json()["name"] == max_name


async def test_rename_folder_returns_404_for_missing_or_cross_project_folder(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Project A")
    other_project = await create_project_row(db_session, "Project B")
    created = await database_client.post(
        folders_path(other_project.id),
        json={"name": "Foreign Folder"},
    )
    assert created.status_code == 201
    foreign_folder_id = UUID(created.json()["id"])
    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    missing_project_resp = await database_client.patch(
        folder_path(missing_id, foreign_folder_id),
        json={"name": "Renamed"},
    )
    missing_folder_resp = await database_client.patch(
        folder_path(project.id, missing_id),
        json={"name": "Renamed"},
    )
    cross_project_resp = await database_client.patch(
        folder_path(project.id, foreign_folder_id),
        json={"name": "Renamed"},
    )

    assert missing_project_resp.status_code == 404
    assert missing_folder_resp.status_code == 404
    assert cross_project_resp.status_code == 404


async def test_rename_folder_returns_409_on_case_insensitive_sibling_conflict(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Conflicts")

    root_a = await database_client.post(folders_path(project.id), json={"name": "Alpha"})
    root_b = await database_client.post(folders_path(project.id), json={"name": "Beta"})
    assert root_a.status_code == 201
    assert root_b.status_code == 201

    root_conflict = await database_client.patch(
        folder_path(project.id, UUID(root_b.json()["id"])),
        json={"name": "  alpha  "},
    )
    assert root_conflict.status_code == 409
    assert root_conflict.json() == {
        "detail": "A folder with this name already exists here",
        "error_code": "DUPLICATE_FOLDER_NAME",
    }

    child_1 = await database_client.post(
        folders_path(project.id),
        json={"name": "Episode 1", "parent_id": root_a.json()["id"]},
    )
    child_2 = await database_client.post(
        folders_path(project.id),
        json={"name": "Episode 2", "parent_id": root_a.json()["id"]},
    )
    other_branch_child = await database_client.post(
        folders_path(project.id),
        json={"name": "Notes", "parent_id": root_b.json()["id"]},
    )
    assert child_1.status_code == 201
    assert child_2.status_code == 201
    assert other_branch_child.status_code == 201

    nested_conflict = await database_client.patch(
        folder_path(project.id, UUID(child_2.json()["id"])),
        json={"name": "EPISODE 1"},
    )
    assert nested_conflict.status_code == 409

    # Same name under a different parent is allowed.
    non_sibling_rename = await database_client.patch(
        folder_path(project.id, UUID(other_branch_child.json()["id"])),
        json={"name": "Episode 1"},
    )
    assert non_sibling_rename.status_code == 200
    assert non_sibling_rename.json()["name"] == "Episode 1"


async def test_delete_leaf_folder_returns_204_and_updates_folder_count(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Interviews")
    first = await database_client.post(folders_path(project.id), json={"name": "Season 1"})
    second = await database_client.post(folders_path(project.id), json={"name": "Season 2"})
    assert first.status_code == 201
    assert second.status_code == 201
    first_id = first.json()["id"]
    second_id = second.json()["id"]

    delete_resp = await database_client.delete(f"{folders_path(project.id)}/{first_id}")

    assert delete_resp.status_code == 204
    assert delete_resp.content == b""

    list_resp = await database_client.get(folders_path(project.id))
    assert list_resp.status_code == 200
    assert [item["id"] for item in list_resp.json()] == [second_id]

    detail_resp = await database_client.get(f"{PROJECTS_PATH}/{project.id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["folder_count"] == 1


async def test_delete_folder_cascades_to_descendants_and_leaves_siblings(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Cascade Project")

    root = await database_client.post(folders_path(project.id), json={"name": "Root"})
    sibling = await database_client.post(folders_path(project.id), json={"name": "Keep Me"})
    assert root.status_code == 201
    assert sibling.status_code == 201
    root_id = root.json()["id"]
    sibling_id = sibling.json()["id"]

    child = await database_client.post(
        folders_path(project.id),
        json={"name": "Child", "parent_id": root_id},
    )
    sibling_child = await database_client.post(
        folders_path(project.id),
        json={"name": "Keep Child", "parent_id": sibling_id},
    )
    assert child.status_code == 201
    assert sibling_child.status_code == 201
    child_id = child.json()["id"]
    sibling_child_id = sibling_child.json()["id"]

    grandchild = await database_client.post(
        folders_path(project.id),
        json={"name": "Grandchild", "parent_id": child_id},
    )
    assert grandchild.status_code == 201

    delete_resp = await database_client.delete(f"{folders_path(project.id)}/{root_id}")
    assert delete_resp.status_code == 204

    list_resp = await database_client.get(folders_path(project.id))
    assert list_resp.status_code == 200
    assert {item["id"] for item in list_resp.json()} == {sibling_id, sibling_child_id}

    detail_resp = await database_client.get(f"{PROJECTS_PATH}/{project.id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["folder_count"] == 2


async def test_delete_folder_returns_404_for_missing_or_foreign_targets(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Project A")
    other_project = await create_project_row(db_session, "Project B")
    other_folder = await database_client.post(
        folders_path(other_project.id),
        json={"name": "Other Folder"},
    )
    assert other_folder.status_code == 201
    other_folder_id = other_folder.json()["id"]

    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    missing_project_resp = await database_client.delete(
        f"{folders_path(missing_id)}/{other_folder_id}"
    )
    assert missing_project_resp.status_code == 404
    assert missing_project_resp.json() == {
        "detail": "Project not found",
        "error_code": "PROJECT_NOT_FOUND",
    }

    missing_folder_resp = await database_client.delete(f"{folders_path(project.id)}/{missing_id}")
    assert missing_folder_resp.status_code == 404
    assert missing_folder_resp.json() == {
        "detail": "Folder not found",
        "error_code": "FOLDER_NOT_FOUND",
    }

    foreign_folder_resp = await database_client.delete(
        f"{folders_path(project.id)}/{other_folder_id}"
    )
    assert foreign_folder_resp.status_code == 404
    assert foreign_folder_resp.json() == {
        "detail": "Folder not found",
        "error_code": "FOLDER_NOT_FOUND",
    }

    other_list_resp = await database_client.get(folders_path(other_project.id))
    assert other_list_resp.status_code == 200
    assert [item["id"] for item in other_list_resp.json()] == [other_folder_id]


async def test_move_folder_to_another_folder_and_back_to_project_root(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Move Project")
    source = await database_client.post(folders_path(project.id), json={"name": "Source"})
    target = await database_client.post(folders_path(project.id), json={"name": "Target"})
    assert source.status_code == 201
    assert target.status_code == 201
    source_id = source.json()["id"]
    target_id = target.json()["id"]

    move_into_target = await database_client.patch(
        f"{folders_path(project.id)}/{source_id}",
        json={"parent_id": target_id},
    )
    assert move_into_target.status_code == 200
    assert move_into_target.json()["parent_id"] == target_id
    assert move_into_target.json()["name"] == "Source"

    move_to_root = await database_client.patch(
        f"{folders_path(project.id)}/{source_id}",
        json={"parent_id": None},
    )
    assert move_to_root.status_code == 200
    assert move_to_root.json()["parent_id"] is None
    assert move_to_root.json()["name"] == "Source"


async def test_move_and_rename_folder_together(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Move & Rename")
    folder = await database_client.post(folders_path(project.id), json={"name": "Drafts"})
    target = await database_client.post(folders_path(project.id), json={"name": "Archive"})
    assert folder.status_code == 201
    assert target.status_code == 201

    resp = await database_client.patch(
        f"{folders_path(project.id)}/{folder.json()['id']}",
        json={"name": "Old Drafts", "parent_id": target.json()["id"]},
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "Old Drafts"
    assert resp.json()["parent_id"] == target.json()["id"]


async def test_move_folder_rejects_missing_or_cross_project_parent(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project_a = await create_project_row(db_session, "Project A")
    project_b = await create_project_row(db_session, "Project B")
    folder_a = await database_client.post(folders_path(project_a.id), json={"name": "Folder A"})
    folder_b = await database_client.post(folders_path(project_b.id), json={"name": "Folder B"})
    assert folder_a.status_code == 201
    assert folder_b.status_code == 201

    missing_id = "00000000-0000-7000-8000-000000000099"
    missing_resp = await database_client.patch(
        f"{folders_path(project_a.id)}/{folder_a.json()['id']}",
        json={"parent_id": missing_id},
    )
    assert missing_resp.status_code == 404

    cross_resp = await database_client.patch(
        f"{folders_path(project_a.id)}/{folder_a.json()['id']}",
        json={"parent_id": folder_b.json()["id"]},
    )
    assert cross_resp.status_code == 404


async def test_move_folder_rejects_self_and_descendant_cycles(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Cycle Project")
    parent = await database_client.post(folders_path(project.id), json={"name": "Parent"})
    assert parent.status_code == 201
    parent_id = parent.json()["id"]

    child = await database_client.post(
        folders_path(project.id),
        json={"name": "Child", "parent_id": parent_id},
    )
    assert child.status_code == 201
    child_id = child.json()["id"]

    grandchild = await database_client.post(
        folders_path(project.id),
        json={"name": "Grandchild", "parent_id": child_id},
    )
    assert grandchild.status_code == 201
    grandchild_id = grandchild.json()["id"]

    self_resp = await database_client.patch(
        f"{folders_path(project.id)}/{parent_id}",
        json={"parent_id": parent_id},
    )
    assert self_resp.status_code == 422
    assert self_resp.json() == {
        "detail": "Cannot move a folder into itself or its descendants",
        "error_code": "FOLDER_CYCLE",
    }

    child_resp = await database_client.patch(
        f"{folders_path(project.id)}/{parent_id}",
        json={"parent_id": child_id},
    )
    assert child_resp.status_code == 422
    assert child_resp.json() == {
        "detail": "Cannot move a folder into itself or its descendants",
        "error_code": "FOLDER_CYCLE",
    }

    grandchild_resp = await database_client.patch(
        f"{folders_path(project.id)}/{parent_id}",
        json={"parent_id": grandchild_id},
    )
    assert grandchild_resp.status_code == 422
    assert grandchild_resp.json() == {
        "detail": "Cannot move a folder into itself or its descendants",
        "error_code": "FOLDER_CYCLE",
    }


async def test_move_folder_enforces_max_depth_across_moved_subtree(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Depth Project")

    # Tree A: A1 -> A2 (subtree height of A1 = 2)
    a1 = await database_client.post(folders_path(project.id), json={"name": "A1"})
    assert a1.status_code == 201
    a1_id = a1.json()["id"]
    a2 = await database_client.post(
        folders_path(project.id),
        json={"name": "A2", "parent_id": a1_id},
    )
    assert a2.status_code == 201

    # Tree B: B1 -> B2 -> B3 (depths 1, 2, 3)
    b1 = await database_client.post(folders_path(project.id), json={"name": "B1"})
    assert b1.status_code == 201
    b1_id = b1.json()["id"]
    b2 = await database_client.post(
        folders_path(project.id),
        json={"name": "B2", "parent_id": b1_id},
    )
    assert b2.status_code == 201
    b2_id = b2.json()["id"]
    b3 = await database_client.post(
        folders_path(project.id),
        json={"name": "B3", "parent_id": b2_id},
    )
    assert b3.status_code == 201
    b3_id = b3.json()["id"]

    # Moving A1 (height 2) under B2 (depth 2) -> 2 + 2 = 4 > 3 -> rejected
    too_deep = await database_client.patch(
        f"{folders_path(project.id)}/{a1_id}",
        json={"parent_id": b2_id},
    )
    assert too_deep.status_code == 422
    assert too_deep.json() == {
        "detail": "Folders cannot be nested more than 3 levels deep",
        "error_code": "FOLDER_DEPTH_LIMIT",
        "error_params": {"max_depth": 3},
    }

    # Moving A1 (height 2) under B1 (depth 1) -> 1 + 2 = 3 <= 3 -> allowed
    just_right = await database_client.patch(
        f"{folders_path(project.id)}/{a1_id}",
        json={"parent_id": b1_id},
    )
    assert just_right.status_code == 200
    assert just_right.json()["parent_id"] == b1_id

    # Moving leaf B3 (height 1) under A2 (now depth 3) -> 3 + 1 = 4 > 3 -> rejected
    a2_id = a2.json()["id"]
    leaf_too_deep = await database_client.patch(
        f"{folders_path(project.id)}/{b3_id}",
        json={"parent_id": a2_id},
    )
    assert leaf_too_deep.status_code == 422
    assert leaf_too_deep.json() == {
        "detail": "Folders cannot be nested more than 3 levels deep",
        "error_code": "FOLDER_DEPTH_LIMIT",
        "error_params": {"max_depth": 3},
    }


async def test_move_folder_rejects_case_insensitive_sibling_name_collision(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project_row(db_session, "Collision Project")
    dest = await database_client.post(folders_path(project.id), json={"name": "Destination"})
    assert dest.status_code == 201
    dest_id = dest.json()["id"]

    existing_in_dest = await database_client.post(
        folders_path(project.id),
        json={"name": "Raw Audio", "parent_id": dest_id},
    )
    assert existing_in_dest.status_code == 201

    to_move = await database_client.post(folders_path(project.id), json={"name": "raw audio"})
    assert to_move.status_code == 201
    to_move_id = to_move.json()["id"]

    conflict = await database_client.patch(
        f"{folders_path(project.id)}/{to_move_id}",
        json={"parent_id": dest_id},
    )
    assert conflict.status_code == 409
    assert conflict.json() == {
        "detail": "A folder with this name already exists here",
        "error_code": "DUPLICATE_FOLDER_NAME",
    }

    # Verify folder remained at root with original name (no auto-rename)
    list_resp = await database_client.get(folders_path(project.id))
    assert list_resp.status_code == 200
    moved_item = next(item for item in list_resp.json() if item["id"] == to_move_id)
    assert moved_item["parent_id"] is None
    assert moved_item["name"] == "raw audio"
