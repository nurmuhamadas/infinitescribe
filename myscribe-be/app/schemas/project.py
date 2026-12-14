from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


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
