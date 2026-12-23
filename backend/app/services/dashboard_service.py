import calendar
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import InvalidDateRangeError
from app.models.expense import Expense


def _shift_month(year: int, month: int, delta: int) -> tuple[int, int]:
    total = (year * 12 + (month - 1)) + delta
    return divmod(total, 12)[0], divmod(total, 12)[1] + 1


def _month_bounds(year: int, month: int) -> tuple[date, date]:
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day)


def get_reference_today() -> date:
    settings = get_settings()
    return datetime.now(settings.tzinfo).date()


def get_dashboard_summary(db: Session) -> dict[str, Any]:
    settings = get_settings()
    today = get_reference_today()
    cur_start, cur_end = _month_bounds(today.year, today.month)
    prev_y, prev_m = _shift_month(today.year, today.month, -1)
    prev_start, prev_end = _month_bounds(prev_y, prev_m)

    stmt = select(
        func.coalesce(func.sum(Expense.amount), Decimal("0.00")),
        func.coalesce(
            func.sum(Expense.amount).filter(
                Expense.expense_date >= cur_start, Expense.expense_date <= cur_end
            ),
            Decimal("0.00"),
        ),
        func.coalesce(
            func.sum(Expense.amount).filter(
                Expense.expense_date >= prev_start, Expense.expense_date <= prev_end
            ),
            Decimal("0.00"),
        ),
        func.coalesce(
            func.sum(Expense.amount).filter(Expense.expense_date == today),
            Decimal("0.00"),
        ),
        func.count(Expense.id),
    )

    total_expenses, current_month, previous_month, today_expenses, total_count = db.execute(
        stmt
    ).one()

    return {
        "total_expenses": Decimal(total_expenses),
        "current_month_expenses": Decimal(current_month),
        "previous_month_expenses": Decimal(previous_month),
        "today_expenses": Decimal(today_expenses),
        "total_transaction_count": int(total_count),
        "currency": settings.DEFAULT_CURRENCY,
        "timezone": settings.APP_TIMEZONE,
        "as_of_date": today,
    }


def get_category_breakdown(
    db: Session,
    *,
    period: Literal["current_month", "all_time"] = "current_month",
    start_date: date | None = None,
    end_date: date | None = None,
) -> dict[str, Any]:
    settings = get_settings()
    today = get_reference_today()

    if start_date and end_date and start_date > end_date:
        raise InvalidDateRangeError()

    resolved_period: Literal["current_month", "all_time", "custom"]
    eff_start: date | None = None
    eff_end: date | None = None

    if start_date is not None or end_date is not None:
        resolved_period = "custom"
        eff_start = start_date
        eff_end = end_date
    elif period == "current_month":
        resolved_period = "current_month"
        eff_start, _ = _month_bounds(today.year, today.month)
        eff_end = today
    else:
        resolved_period = "all_time"

    filters = []
    if eff_start is not None:
        filters.append(Expense.expense_date >= eff_start)
    if eff_end is not None:
        filters.append(Expense.expense_date <= eff_end)

    stmt = (
        select(
            Expense.category,
            func.coalesce(func.sum(Expense.amount), Decimal("0.00")).label("total_amount"),
            func.count(Expense.id).label("transaction_count"),
        )
        .where(*filters)
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc(), Expense.category.asc())
    )
    rows = db.execute(stmt).all()
    grand_total = sum((Decimal(r.total_amount) for r in rows), Decimal("0.00"))

    items = []
    for row in rows:
        amount = Decimal(row.total_amount)
        pct = float(round((amount / grand_total) * 100, 1)) if grand_total > 0 else 0.0
        items.append(
            {
                "category": row.category,
                "total_amount": amount,
                "transaction_count": int(row.transaction_count),
                "percentage": pct,
            }
        )

    return {
        "period": resolved_period,
        "start_date": eff_start,
        "end_date": eff_end,
        "currency": settings.DEFAULT_CURRENCY,
        "total_amount": grand_total,
        "items": items,
    }


def get_monthly_trends(db: Session, *, months: int = 6) -> dict[str, Any]:
    settings = get_settings()
    today = get_reference_today()

    start_y, start_m = _shift_month(today.year, today.month, -(months - 1))
    range_start = date(start_y, start_m, 1)
    _, range_end = _month_bounds(today.year, today.month)

    month_bucket = func.date_trunc("month", Expense.expense_date).label("month_bucket")
    stmt = (
        select(
            month_bucket,
            func.coalesce(func.sum(Expense.amount), Decimal("0.00")).label("total_amount"),
            func.count(Expense.id).label("transaction_count"),
        )
        .where(Expense.expense_date >= range_start, Expense.expense_date <= range_end)
        .group_by(month_bucket)
        .order_by(month_bucket.asc())
    )
    rows = db.execute(stmt).all()
    by_month: dict[str, tuple[Decimal, int]] = {}
    for row in rows:
        key = row.month_bucket.strftime("%Y-%m")
        by_month[key] = (Decimal(row.total_amount), int(row.transaction_count))

    items = []
    for offset in range(-(months - 1), 1):
        y, m = _shift_month(today.year, today.month, offset)
        key = f"{y:04d}-{m:02d}"
        dt = date(y, m, 1)
        total_amount, txn_count = by_month.get(key, (Decimal("0.00"), 0))
        items.append(
            {
                "month": key,
                "label": dt.strftime("%b %Y"),
                "short_label": dt.strftime("%b"),
                "total_amount": total_amount,
                "transaction_count": txn_count,
            }
        )

    return {
        "currency": settings.DEFAULT_CURRENCY,
        "months_requested": months,
        "items": items,
    }
