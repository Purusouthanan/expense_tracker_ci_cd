"""Create expenses table

Revision ID: 0001_create_expenses_table
Revises:
Create Date: 2026-12-23 14:35:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0001_create_expenses_table"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_CATEGORIES_SQL = (
    "'Food', 'Transportation', 'Shopping', 'Entertainment', "
    "'Healthcare', 'Education', 'Bills', 'Other'"
)


def upgrade() -> None:
    op.create_table(
        "expenses",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("description", sa.String(length=255), nullable=False),
        sa.Column("amount", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("expense_date", sa.Date(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "char_length(btrim(description)) > 0",
            name="ck_expenses_description_not_blank",
        ),
        sa.CheckConstraint(
            "amount > 0 AND amount <= 999999999.99",
            name="ck_expenses_amount_positive",
        ),
        sa.CheckConstraint(
            f"category IN ({_CATEGORIES_SQL})",
            name="ck_expenses_category_valid",
        ),
        sa.CheckConstraint(
            "expense_date >= DATE '2000-01-01'",
            name="ck_expenses_date_min",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_expenses"),
    )
    op.create_index(
        "ix_expenses_date_created",
        "expenses",
        [sa.text("expense_date DESC"), sa.text("created_at DESC")],
        unique=False,
    )
    op.create_index(
        "ix_expenses_category_date",
        "expenses",
        ["category", sa.text("expense_date DESC")],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_expenses_category_date", table_name="expenses")
    op.drop_index("ix_expenses_date_created", table_name="expenses")
    op.drop_table("expenses")
