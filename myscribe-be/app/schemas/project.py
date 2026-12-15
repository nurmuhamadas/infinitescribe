from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProjectSort(StrEnum):
    """Supported sort orders for listing projects."""

    NAME_ASC = "name_asc"
    NAME_DESC = "name_desc"
    CREATED_DESC = "created_desc"
    CREATED_ASC = "created_asc"


class ProjectCreateRequest(BaseModel):
    """Payload to create a new Project."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=60)
    description: str | None = Field(default=None, max_length=200)

    @field_validator("description", mode="after")
    @classmethod
    def _empty_description_to_none(cls, value: str | None) -> str | None:
        return None if value == "" else value


class ProjectResponse(BaseModel):
    """A Project as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    folder_count: int = Field(default=0, ge=0)
    item_count: int = Field(default=0, ge=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    """A page of Projects with the cursors that page around it."""

    items: list[ProjectResponse]
    next_cursor: str | None = None
    prev_cursor: str | None = None
