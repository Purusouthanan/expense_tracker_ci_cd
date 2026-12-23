import math
import uuid
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.constants import ExpenseCategory
from app.core.exceptions import ExpenseNotFoundError, InvalidDateRangeError
from app.models.expense import Expense
from app.schemas.expense import ExpenseCreate, ExpenseUpdate

SORT_COLUMN_MAP: dict[str, Any] = {
    "expense_date": Expense.expense_date,
    "amount": Expense.amount,
    "description": Expense.description,
    "category": Expense.category,
    "created_at": Expense.created_at,
}


def escape_like_pattern(value: str) -> str:
    """Escape SQL LIKE/ILIKE wildcards so user input is matched literally."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _build_filters(
    category: ExpenseCategory | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
) -> list[Any]:
    if start_date and end_date and start_date > end_date:
        raise InvalidDateRangeError()

    filters: list[Any] = []
    if category is not None:
        filters.append(Expense.category == category.value)
    if start_date is not None:
        filters.append(Expense.expense_date >= start_date)
    if end_date is not None:
        filters.append(Expense.expense_date <= end_date)
    if search is not None:
        trimmed = search.strip()
        if trimmed:
            escaped = escape_like_pattern(trimmed)
            filters.append(Expense.description.ilike(f"%{escaped}%", escape="\\"))
    return filters


def list_expenses(
    db: Session,
    *,
    category: ExpenseCategory | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
    sort_by: str = "expense_date",
    sort_order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    filters = _build_filters(
        category=category,
        start_date=start_date,
        end_date=end_date,
        search=search,
    )

    agg_stmt = select(
        func.count(Expense.id),
        func.coalesce(func.sum(Expense.amount), Decimal("0.00")),
    ).where(*filters)
    total, total_amount = db.execute(agg_stmt).one()

    sort_col = SORT_COLUMN_MAP.get(sort_by, Expense.expense_date)
    primary_order = sort_col.asc() if sort_order == "asc" else sort_col.desc()

    items_stmt = (
        select(Expense)
        .where(*filters)
        .order_by(primary_order, Expense.created_at.desc(), Expense.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(db.scalars(items_stmt).all())
    total_pages = 0 if total == 0 else math.ceil(total / page_size)
    settings = get_settings()

    return {
        "items": items,
        "total": int(total),
        "total_amount": Decimal(total_amount),
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "currency": settings.DEFAULT_CURRENCY,
    }


def get_expense_by_id(db: Session, expense_id: uuid.UUID) -> Expense:
    expense = db.get(Expense, expense_id)
    if expense is None:
        raise ExpenseNotFoundError(str(expense_id))
    return expense


def create_expense(db: Session, payload: ExpenseCreate) -> Expense:
    now_utc = datetime.now(UTC)
    expense = Expense(
        description=payload.description,
        amount=payload.amount,
        category=payload.category.value,
        expense_date=payload.expense_date,
        created_at=now_utc,
        updated_at=now_utc,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


def update_expense(db: Session, expense_id: uuid.UUID, payload: ExpenseUpdate) -> Expense:
    expense = get_expense_by_id(db, expense_id)
    expense.description = payload.description
    expense.amount = payload.amount
    expense.category = payload.category.value
    expense.expense_date = payload.expense_date
    expense.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(expense)
    return expense


def delete_expense(db: Session, expense_id: uuid.UUID) -> None:
    expense = get_expense_by_id(db, expense_id)
    db.delete(expense)
    db.commit()
