"""relax files language constraint

Revision ID: e5f6a7b8c9d0
Revises: d4e5f6a7b8c9
Create Date: 2026-12-23 07:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e5f6a7b8c9d0"
down_revision: str | Sequence[str] | None = "d4e5f6a7b8c9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.drop_constraint("ck_files_language", "files", type_="check")
    op.create_check_constraint(
        "ck_files_language",
        "files",
        "char_length(btrim(language)) > 0",
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint("ck_files_language", "files", type_="check")
    op.create_check_constraint(
        "ck_files_language",
        "files",
        "language IN ('en', 'id')",
    )
