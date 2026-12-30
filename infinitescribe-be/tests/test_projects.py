from datetime import datetime, timedelta
from uuid import UUID

import pytest
from httpx import AsyncClient
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.models.project import Project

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


async def test_get_project_returns_project_with_zero_counts(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    project = await create_project(db_session, "Alpha", "First project")

    response = await database_client.get(f"{PROJECTS_PATH}/{project.id}")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {
        "id",
        "name",
        "description",
        "folder_count",
        "file_count",
        "created_at",
        "updated_at",
    }
    assert body["id"] == str(project.id)
    assert body["name"] == "Alpha"
    assert body["description"] == "First project"
    assert body["folder_count"] == 0
    assert body["file_count"] == 0
    assert datetime.fromisoformat(body["created_at"]).utcoffset() == timedelta(0)
    assert datetime.fromisoformat(body["updated_at"]).utcoffset() == timedelta(0)


async def test_get_project_returns_404_when_not_found(database_client: AsyncClient) -> None:
    missing_id = UUID("00000000-0000-7000-8000-000000000000")

    response = await database_client.get(f"{PROJECTS_PATH}/{missing_id}")

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Project not found",
        "error_code": "PROJECT_NOT_FOUND",
    }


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
        "file_count",
        "created_at",
        "updated_at",
    }
    assert item["id"] == str(project.id)
    assert item["name"] == "Alpha"
    assert item["description"] == "First project"
    assert item["folder_count"] == 0
    assert item["file_count"] == 0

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
    assert body["next_cursor"] is not None
    assert body["prev_cursor"] is None


async def test_list_projects_filters_by_trimmed_case_insensitive_substring(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for name in ("Alpha Study", "beta", "ALPHABET", "Gamma"):
        await create_project(db_session, name)

    response = await database_client.get(PROJECTS_PATH, params={"q": "  alpha  "})

    assert response.status_code == 200
    names = [item["name"] for item in response.json()["items"]]
    assert names == ["Alpha Study", "ALPHABET"]


async def test_list_projects_ignores_blank_search_query(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for name in ("Alpha", "Beta"):
        await create_project(db_session, name)

    response = await database_client.get(PROJECTS_PATH, params={"q": "   \t  "})

    assert response.status_code == 200
    names = [item["name"] for item in response.json()["items"]]
    assert names == ["Alpha", "Beta"]


async def test_list_projects_escapes_sql_wildcards_in_search_query(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for name in ("100% done", "1000 done", "foo_bar", "fooxbar", r"back\slash"):
        await create_project(db_session, name)

    percent_res = await database_client.get(PROJECTS_PATH, params={"q": "100%"})
    assert [item["name"] for item in percent_res.json()["items"]] == ["100% done"]

    underscore_res = await database_client.get(PROJECTS_PATH, params={"q": "foo_bar"})
    assert [item["name"] for item in underscore_res.json()["items"]] == ["foo_bar"]

    backslash_res = await database_client.get(PROJECTS_PATH, params={"q": r"back\slash"})
    assert [item["name"] for item in backslash_res.json()["items"]] == [r"back\slash"]


async def test_list_projects_supports_all_sort_orders(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    from datetime import UTC

    t1 = datetime(2026, 1, 1, 10, 0, tzinfo=UTC)
    t2 = datetime(2026, 1, 2, 10, 0, tzinfo=UTC)
    db_session.add_all(
        [
            Project(
                id=UUID("00000000-0000-4000-8000-000000000001"),
                name="banana",
                created_at=t2,
            ),
            Project(
                id=UUID("00000000-0000-4000-8000-000000000002"),
                name="Apple",
                created_at=t1,
            ),
            Project(
                id=UUID("00000000-0000-4000-8000-000000000003"),
                name="cherry",
                created_at=t2,
            ),
        ]
    )
    await db_session.commit()

    name_asc = await database_client.get(PROJECTS_PATH, params={"sort": "name_asc"})
    assert [item["name"] for item in name_asc.json()["items"]] == ["Apple", "banana", "cherry"]

    name_desc = await database_client.get(PROJECTS_PATH, params={"sort": "name_desc"})
    assert [item["name"] for item in name_desc.json()["items"]] == ["cherry", "banana", "Apple"]

    created_desc = await database_client.get(PROJECTS_PATH, params={"sort": "created_desc"})
    assert [item["id"] for item in created_desc.json()["items"]] == [
        "00000000-0000-4000-8000-000000000003",
        "00000000-0000-4000-8000-000000000001",
        "00000000-0000-4000-8000-000000000002",
    ]

    created_asc = await database_client.get(PROJECTS_PATH, params={"sort": "created_asc"})
    assert [item["id"] for item in created_asc.json()["items"]] == [
        "00000000-0000-4000-8000-000000000002",
        "00000000-0000-4000-8000-000000000001",
        "00000000-0000-4000-8000-000000000003",
    ]


async def test_list_projects_pages_forward_and_backward_across_more_than_twelve_rows(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for index in range(25):
        await create_project(db_session, f"Project {index:02d}")

    page1 = (await database_client.get(PROJECTS_PATH)).json()
    assert [item["name"] for item in page1["items"]] == [
        f"Project {index:02d}" for index in range(0, 12)
    ]
    assert page1["prev_cursor"] is None
    assert page1["next_cursor"] is not None

    page2 = (
        await database_client.get(PROJECTS_PATH, params={"cursor": page1["next_cursor"]})
    ).json()
    assert [item["name"] for item in page2["items"]] == [
        f"Project {index:02d}" for index in range(12, 24)
    ]
    assert page2["prev_cursor"] is not None
    assert page2["next_cursor"] is not None

    page3 = (
        await database_client.get(PROJECTS_PATH, params={"cursor": page2["next_cursor"]})
    ).json()
    assert [item["name"] for item in page3["items"]] == ["Project 24"]
    assert page3["prev_cursor"] is not None
    assert page3["next_cursor"] is None

    back_to_page2 = (
        await database_client.get(PROJECTS_PATH, params={"cursor": page3["prev_cursor"]})
    ).json()
    assert [item["name"] for item in back_to_page2["items"]] == [
        f"Project {index:02d}" for index in range(12, 24)
    ]
    assert back_to_page2["prev_cursor"] is not None
    assert back_to_page2["next_cursor"] is not None

    back_to_page1 = (
        await database_client.get(PROJECTS_PATH, params={"cursor": back_to_page2["prev_cursor"]})
    ).json()
    assert [item["name"] for item in back_to_page1["items"]] == [
        f"Project {index:02d}" for index in range(0, 12)
    ]
    assert back_to_page1["prev_cursor"] is None
    assert back_to_page1["next_cursor"] is not None


async def test_list_projects_pages_with_created_desc_and_intervening_writes(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    from datetime import UTC

    base_time = datetime(2026, 1, 1, 12, 0, tzinfo=UTC)
    for index in range(15):
        db_session.add(
            Project(
                name=f"Item {index:02d}",
                created_at=base_time + timedelta(minutes=index),
            )
        )
    await db_session.commit()

    page1 = (await database_client.get(PROJECTS_PATH, params={"sort": "created_desc"})).json()
    assert [item["name"] for item in page1["items"]] == [
        f"Item {index:02d}" for index in range(14, 2, -1)
    ]
    assert page1["next_cursor"] is not None

    # Insert a newer item (would be on page 1) and delete Item 01 (on page 2)
    db_session.add(Project(name="Newest", created_at=base_time + timedelta(minutes=30)))
    from sqlalchemy import delete

    await db_session.execute(delete(Project).where(Project.name == "Item 01"))
    await db_session.commit()

    page2 = (
        await database_client.get(
            PROJECTS_PATH,
            params={"sort": "created_desc", "cursor": page1["next_cursor"]},
        )
    ).json()
    assert [item["name"] for item in page2["items"]] == ["Item 02", "Item 00"]
    assert page2["prev_cursor"] is not None
    assert page2["next_cursor"] is None


@pytest.mark.parametrize(
    "bad_cursor",
    [
        "",
        "not-base64!!!",
        "e30=",  # {}
        "bnVsbA==",  # null
    ],
)
async def test_list_projects_rejects_malformed_cursor_with_400(
    database_client: AsyncClient,
    bad_cursor: str,
) -> None:
    response = await database_client.get(PROJECTS_PATH, params={"cursor": bad_cursor})

    assert response.status_code == 400
    assert response.json() == {
        "detail": "Invalid cursor",
        "error_code": "INVALID_CURSOR",
    }


async def test_list_projects_rejects_cursor_for_different_sort_with_400(
    database_client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    for index in range(13):
        await create_project(db_session, f"Project {index:02d}")

    page1 = (await database_client.get(PROJECTS_PATH, params={"sort": "name_asc"})).json()
    cursor = page1["next_cursor"]
    assert cursor is not None

    response = await database_client.get(
        PROJECTS_PATH,
        params={"sort": "created_desc", "cursor": cursor},
    )
    assert response.status_code == 400
    assert response.json() == {
        "detail": "Invalid cursor",
        "error_code": "INVALID_CURSOR",
    }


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


async def test_create_project_returns_201_with_zero_count_project(
    database_client: AsyncClient,
) -> None:
    response = await database_client.post(
        PROJECTS_PATH,
        json={"name": "Alpha", "description": "First project"},
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {
        "id",
        "name",
        "description",
        "folder_count",
        "file_count",
        "created_at",
        "updated_at",
    }
    assert UUID(body["id"]).version == 7
    assert body["name"] == "Alpha"
    assert body["description"] == "First project"
    assert body["folder_count"] == 0
    assert body["file_count"] == 0
    assert datetime.fromisoformat(body["created_at"]).utcoffset() == timedelta(0)
    assert datetime.fromisoformat(body["updated_at"]).utcoffset() == timedelta(0)


async def test_create_project_trims_name_and_description(
    database_client: AsyncClient,
) -> None:
    response = await database_client.post(
        PROJECTS_PATH,
        json={"name": "  Alpha \n", "description": "\tFirst project  "},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Alpha"
    assert body["description"] == "First project"


@pytest.mark.parametrize(
    "payload",
    [
        {"name": "Alpha"},
        {"name": "Alpha", "description": None},
        {"name": "Alpha", "description": ""},
        {"name": "Alpha", "description": "   \t\n "},
    ],
)
async def test_create_project_stores_empty_or_missing_description_as_null(
    database_client: AsyncClient,
    payload: dict[str, object],
) -> None:
    response = await database_client.post(PROJECTS_PATH, json=payload)

    assert response.status_code == 201
    assert response.json()["description"] is None


@pytest.mark.parametrize(
    ("name", "description"),
    [
        ("A", None),
        ("a" * 60, "b" * 200),
        (f" {'a' * 60} ", f" {'b' * 200} "),
    ],
)
async def test_create_project_accepts_length_boundaries(
    database_client: AsyncClient,
    name: str,
    description: str | None,
) -> None:
    response = await database_client.post(
        PROJECTS_PATH,
        json={"name": name, "description": description},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == name.strip()
    assert body["description"] == (description.strip() if description is not None else None)


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"name": None},
        {"name": ""},
        {"name": "   \t\n "},
        {"name": "a" * 61},
        {"name": "Alpha", "description": "b" * 201},
    ],
)
async def test_create_project_rejects_invalid_payloads_with_422(
    database_client: AsyncClient,
    payload: dict[str, object],
) -> None:
    response = await database_client.post(PROJECTS_PATH, json=payload)

    assert response.status_code == 422
    body = response.json()
    assert body["error_code"] == "VALIDATION_ERROR"
    assert isinstance(body["detail"], list)
    assert len(body["detail"]) >= 1


async def _create_project_id(
    database_client: AsyncClient,
    *,
    name: str = "Alpha",
    description: str | None = None,
) -> str:
    payload: dict[str, object] = {"name": name}
    if description is not None:
        payload["description"] = description
    response = await database_client.post(PROJECTS_PATH, json=payload)
    assert response.status_code == 201
    return str(response.json()["id"])


async def test_update_project_applies_partial_updates_and_trims(
    database_client: AsyncClient,
) -> None:
    project_id = await _create_project_id(
        database_client,
        description="Initial description",
    )

    name_only = await database_client.patch(
        f"{PROJECTS_PATH}/{project_id}",
        json={"name": "  Beta \n"},
    )
    assert name_only.status_code == 200
    name_body = name_only.json()
    assert name_body["id"] == project_id
    assert name_body["name"] == "Beta"
    assert name_body["description"] == "Initial description"

    desc_only = await database_client.patch(
        f"{PROJECTS_PATH}/{project_id}",
        json={"description": "\tUpdated description  "},
    )
    assert desc_only.status_code == 200
    desc_body = desc_only.json()
    assert desc_body["name"] == "Beta"
    assert desc_body["description"] == "Updated description"


@pytest.mark.parametrize("description", ["", "   \t\n ", None])
async def test_update_project_stores_empty_description_as_null(
    database_client: AsyncClient,
    description: str | None,
) -> None:
    project_id = await _create_project_id(
        database_client,
        description="Initial description",
    )

    response = await database_client.patch(
        f"{PROJECTS_PATH}/{project_id}",
        json={"description": description},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Alpha"
    assert body["description"] is None


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"unknown": "value"},
        {"name": None},
        {"name": ""},
        {"name": "   \t\n "},
        {"name": "a" * 61},
        {"description": "b" * 201},
    ],
)
async def test_update_project_rejects_empty_or_invalid_payloads_with_422(
    database_client: AsyncClient,
    payload: dict[str, object],
) -> None:
    project_id = await _create_project_id(database_client)

    response = await database_client.patch(
        f"{PROJECTS_PATH}/{project_id}",
        json=payload,
    )

    assert response.status_code == 422


async def test_update_project_returns_404_when_missing(
    database_client: AsyncClient,
) -> None:
    missing_id = UUID("01950000-0000-7000-8000-000000000999")
    response = await database_client.patch(
        f"{PROJECTS_PATH}/{missing_id}",
        json={"name": "Updated"},
    )

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Project not found",
        "error_code": "PROJECT_NOT_FOUND",
    }


async def test_delete_project_returns_204_and_removes_project(
    database_client: AsyncClient,
) -> None:
    project_id = await _create_project_id(database_client)

    delete_response = await database_client.delete(f"{PROJECTS_PATH}/{project_id}")
    assert delete_response.status_code == 204
    assert delete_response.content == b""

    get_response = await database_client.get(f"{PROJECTS_PATH}/{project_id}")
    assert get_response.status_code == 404


async def test_delete_project_returns_404_when_missing(
    database_client: AsyncClient,
) -> None:
    missing_id = UUID("01950000-0000-7000-8000-000000000999")
    response = await database_client.delete(f"{PROJECTS_PATH}/{missing_id}")

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Project not found",
        "error_code": "PROJECT_NOT_FOUND",
    }
