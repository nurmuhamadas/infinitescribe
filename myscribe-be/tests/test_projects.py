from datetime import datetime, timedelta
from uuid import UUID

import pytest
from httpx import AsyncClient
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import Project

pytestmark = pytest.mark.database

PROJECTS_PATH = "/api/v1/projects"


async def create_project(
    session: AsyncSession,
    name: str,
    description: str | None = None,
) -> Project:
    project = Project(name=name, description=description)
    session.add(project)
    await session.commit()
    await session.refresh(project)
    return project


async def expect_rejected(session: AsyncSession, project: Project) -> None:
    session.add(project)
    with pytest.raises(DBAPIError):
        await session.commit()
    await session.rollback()


async def test_list_projects_returns_an_empty_page(database_client: AsyncClient) -> None:
    response = await database_client.get(PROJECTS_PATH)

    assert response.status_code == 200
    assert response.json() == {"items": [], "next_cursor": None, "prev_cursor": None}


async def test_list_projects_returns_fields_and_zero_counts(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project(db_session, "Alpha", "First project")

    response = await database_client.get(PROJECTS_PATH)

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"items", "next_cursor", "prev_cursor"}
    assert body["next_cursor"] is None
    assert body["prev_cursor"] is None
    [item] = body["items"]
    assert set(item) == {
        "id",
        "name",
        "description",
        "folder_count",
        "item_count",
        "created_at",
        "updated_at",
    }
    assert item["id"] == str(project.id)
    assert item["name"] == "Alpha"
    assert item["description"] == "First project"
    assert item["folder_count"] == 0
    assert item["item_count"] == 0

    created_at = item["created_at"]
    updated_at = item["updated_at"]
    assert isinstance(created_at, str)
    assert isinstance(updated_at, str)
    assert datetime.fromisoformat(created_at).utcoffset() == timedelta(0)
    assert datetime.fromisoformat(updated_at).utcoffset() == timedelta(0)


async def test_list_projects_returns_null_for_a_missing_description(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    await create_project(db_session, "Alpha")

    response = await database_client.get(PROJECTS_PATH)

    [item] = response.json()["items"]
    assert item["description"] is None


async def test_list_projects_orders_by_case_insensitive_name(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for name in ("banana", "Apple", "cherry", "apricot"):
        await create_project(db_session, name)

    response = await database_client.get(PROJECTS_PATH)

    names = [item["name"] for item in response.json()["items"]]
    assert names == ["Apple", "apricot", "banana", "cherry"]


async def test_list_projects_breaks_name_ties_by_id(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    db_session.add_all(
        [
            Project(id=UUID("00000000-0000-4000-8000-000000000002"), name="alpha"),
            Project(id=UUID("00000000-0000-4000-8000-000000000001"), name="Alpha"),
        ]
    )
    await db_session.commit()

    response = await database_client.get(PROJECTS_PATH)

    ids = [item["id"] for item in response.json()["items"]]
    assert ids == [
        "00000000-0000-4000-8000-000000000001",
        "00000000-0000-4000-8000-000000000002",
    ]


async def test_list_projects_returns_at_most_twelve_projects(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for index in range(14):
        await create_project(db_session, f"Project {index:02d}")

    response = await database_client.get(PROJECTS_PATH)

    body = response.json()
    names = [item["name"] for item in body["items"]]
    assert len(names) == 12
    assert names == [f"Project {index:02d}" for index in range(12)]
    assert body["next_cursor"] is None
    assert body["prev_cursor"] is None


async def test_project_ids_are_uuidv7_with_timestamps(db_session: AsyncSession) -> None:
    project = await create_project(db_session, "Alpha")

    assert project.id.version == 7
    assert project.created_at.utcoffset() == timedelta(0)
    assert project.updated_at.utcoffset() == timedelta(0)


async def test_project_accepts_a_trimmed_name_and_description(
    db_session: AsyncSession,
) -> None:
    project = await create_project(db_session, "Alpha", "First project")

    assert project.name == "Alpha"
    assert project.description == "First project"


@pytest.mark.parametrize(
    "name",
    ["", " ", "\t", "\n", "\tAlpha", "Alpha\n", "Alpha ", " a", "a" * 61],
)
async def test_project_names_must_be_trimmed_and_one_to_sixty_characters(
    db_session: AsyncSession,
    name: str,
) -> None:
    await expect_rejected(db_session, Project(name=name))


@pytest.mark.parametrize(
    "description",
    ["", " ", "\t", "\n", "\tFirst project", "First project\n", "First project ", "a" * 201],
)
async def test_project_descriptions_must_be_trimmed_and_one_to_two_hundred_characters(
    db_session: AsyncSession,
    description: str,
) -> None:
    await expect_rejected(db_session, Project(name="Alpha", description=description))
