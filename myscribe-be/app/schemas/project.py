from datetime import datetime
from enum import StrEnum
from typing import Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ProjectSort(StrEnum):
    """Supported sort orders for listing projects."""

    NAME_ASC = "name_asc"
    NAME_DESC = "name_desc"
    CREATED_DESC = "created_desc"
    CREATED_ASC = "created_asc"


def _normalize_description(value: str | None) -> str | None:
    return None if value == "" else value


class ProjectCreateRequest(BaseModel):
    """Payload to create a new Project."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=60)
    description: str | None = Field(default=None, max_length=200)

    @field_validator("description", mode="after")
    @classmethod
    def _empty_description_to_none(cls, value: str | None) -> str | None:
        return _normalize_description(value)


class ProjectUpdateRequest(BaseModel):
    """Payload to partially update a Project."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=60)
    description: str | None = Field(default=None, max_length=200)

    @field_validator("description", mode="after")
    @classmethod
    def _empty_description_to_none(cls, value: str | None) -> str | None:
        return _normalize_description(value)

    @model_validator(mode="after")
    def _validate_patch_fields(self) -> Self:
        if not self.model_fields_set:
            msg = "At least one field must be provided"
            raise ValueError(msg)
        if "name" in self.model_fields_set and self.name is None:
            msg = "Project name cannot be null"
            raise ValueError(msg)
        return self


class ProjectResponse(BaseModel):
    """A Project as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    folder_count: int = Field(default=0, ge=0)
    file_count: int = Field(default=0, ge=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    """A page of Projects with the cursors that page around it."""

    items: list[ProjectResponse]
    next_cursor: str | None = None
    prev_cursor: str | None = None
