"""initial sqlite schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-24 17:15:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001_initial"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_SQLITE_WS = "' ' || char(9) || char(10) || char(11) || char(12) || char(13)"


def upgrade() -> None:
    """Create initial SQLite tables, constraints, and indexes."""
    op.create_table(
        "projects",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=60), nullable=False),
        sa.Column("description", sa.String(length=200), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.CheckConstraint(
            f"description IS NULL OR (description = trim(description, {_SQLITE_WS}) "
            "AND length(description) BETWEEN 1 AND 200)",
            name="ck_projects_description",
        ),
        sa.CheckConstraint(
            f"name = trim(name, {_SQLITE_WS}) AND length(name) BETWEEN 1 AND 60",
            name="ck_projects_name",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_projects_created_at_id",
        "projects",
        ["created_at", "id"],
        unique=False,
    )
    op.create_index(
        "ix_projects_lower_name_id",
        "projects",
        [sa.func.lower(sa.column("name")), "id"],
        unique=False,
    )

    op.create_table(
        "folders",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("parent_id", sa.Uuid(), nullable=True),
        sa.Column("name", sa.String(length=60), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.CheckConstraint(
            f"name = trim(name, {_SQLITE_WS}) AND length(name) BETWEEN 1 AND 60",
            name="ck_folders_name",
        ),
        sa.ForeignKeyConstraint(["parent_id"], ["folders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_folders_parent_id", "folders", ["parent_id"], unique=False)
    op.create_index(
        "ix_folders_project_created_at_id",
        "folders",
        ["project_id", sa.literal_column("created_at DESC"), sa.literal_column("id DESC")],
        unique=False,
    )
    op.create_index(
        "uq_folders_project_parent_lower_name",
        "folders",
        [
            "project_id",
            sa.func.coalesce(sa.column("parent_id"), ""),
            sa.func.lower(sa.column("name")),
        ],
        unique=True,
    )

    op.create_table(
        "files",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("folder_id", sa.Uuid(), nullable=True),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("mime_type", sa.String(length=255), nullable=False),
        sa.Column("size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("duration_seconds", sa.Float(asdecimal=False), nullable=False),
        sa.Column("language", sa.String(length=8), nullable=False),
        sa.Column("model_name", sa.String(length=32), nullable=False),
        sa.Column(
            "status",
            sa.String(length=16),
            server_default=sa.text("'queued'"),
            nullable=False,
        ),
        sa.Column("progress_percent", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("storage_key", sa.String(length=255), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.CheckConstraint("duration_seconds > 0", name="ck_files_duration_seconds"),
        sa.CheckConstraint(
            f"length(trim(language, {_SQLITE_WS})) > 0",
            name="ck_files_language",
        ),
        sa.CheckConstraint(
            f"name = trim(name, {_SQLITE_WS}) AND length(name) BETWEEN 1 AND 255",
            name="ck_files_name",
        ),
        sa.CheckConstraint(
            "progress_percent BETWEEN 0 AND 100",
            name="ck_files_progress_percent",
        ),
        sa.CheckConstraint("size_bytes > 0", name="ck_files_size_bytes"),
        sa.CheckConstraint(
            "status IN ('queued', 'processing', 'completed', 'failed')",
            name="ck_files_status",
        ),
        sa.ForeignKeyConstraint(["folder_id"], ["folders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("storage_key"),
    )
    op.create_index("ix_files_folder_id", "files", ["folder_id"], unique=False)
    op.create_index(
        "ix_files_project_folder_created_at_id",
        "files",
        [
            "project_id",
            "folder_id",
            sa.literal_column("created_at DESC"),
            sa.literal_column("id DESC"),
        ],
        unique=False,
    )

    op.create_table(
        "segments",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("file_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("start_seconds", sa.Float(asdecimal=False), nullable=False),
        sa.Column("end_seconds", sa.Float(asdecimal=False), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("is_edited", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("words", sa.JSON(), server_default=sa.text("'[]'"), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.current_timestamp(),
            nullable=False,
        ),
        sa.CheckConstraint("end_seconds >= start_seconds", name="ck_segments_end_seconds"),
        sa.CheckConstraint("position >= 0", name="ck_segments_position"),
        sa.CheckConstraint("start_seconds >= 0", name="ck_segments_start_seconds"),
        sa.ForeignKeyConstraint(["file_id"], ["files.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("file_id", "position", name="uq_segments_file_id_position"),
    )


def downgrade() -> None:
    """Drop initial SQLite tables."""
    op.drop_table("segments")
    op.drop_index("ix_files_project_folder_created_at_id", table_name="files")
    op.drop_index("ix_files_folder_id", table_name="files")
    op.drop_table("files")
    op.drop_index("uq_folders_project_parent_lower_name", table_name="folders")
    op.drop_index("ix_folders_project_created_at_id", table_name="folders")
    op.drop_index("ix_folders_parent_id", table_name="folders")
    op.drop_table("folders")
    op.drop_index("ix_projects_lower_name_id", table_name="projects")
    op.drop_index("ix_projects_created_at_id", table_name="projects")
    op.drop_table("projects")
