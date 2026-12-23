import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, DateTime, Index, Numeric, String, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.constants import CANONICAL_CATEGORY_NAMES
from app.db.base import Base

_CATEGORIES_SQL = ", ".join(f"'{name}'" for name in CANONICAL_CATEGORY_NAMES)


class Expense(Base):
    __tablename__ = "expenses"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    expense_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        CheckConstraint("char_length(btrim(description)) > 0", name="description_not_blank"),
        CheckConstraint("amount > 0 AND amount <= 999999999.99", name="amount_positive"),
        CheckConstraint(f"category IN ({_CATEGORIES_SQL})", name="category_valid"),
        CheckConstraint("expense_date >= DATE '2000-01-01'", name="date_min"),
        Index("ix_expenses_date_created", expense_date.desc(), created_at.desc()),
        Index("ix_expenses_category_date", category, expense_date.desc()),
    )
