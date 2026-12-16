from datetime import datetime
from typing import Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class FolderCreateRequest(BaseModel):
    """Payload to create a new Folder inside a Project."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=60)
    parent_id: UUID | None = None


class FolderUpdateRequest(BaseModel):
    """Payload to rename or move an existing Folder."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=60)
    parent_id: UUID | None = None

    @model_validator(mode="after")
    def _validate_patch_fields(self) -> Self:
        if not self.model_fields_set:
            msg = "At least one field must be provided"
            raise ValueError(msg)
        if "name" in self.model_fields_set and self.name is None:
            msg = "Folder name cannot be null"
            raise ValueError(msg)
        return self


class FolderResponse(BaseModel):
    """A Folder as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    parent_id: UUID | None
    name: str
    created_at: datetime
    updated_at: datetime
