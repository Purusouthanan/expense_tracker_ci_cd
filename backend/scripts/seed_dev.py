"""Optional, idempotent development seed script for LedgerFlow.

Populates sample expenses across the last 12 months ONLY when the `expenses`
table is currently empty. Never executed automatically by the application.
"""

from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.models.expense import Expense


def _shift_month(year: int, month: int, delta: int) -> tuple[int, int]:
    total = (year * 12 + (month - 1)) + delta
    return divmod(total, 12)[0], divmod(total, 12)[1] + 1


def build_seed_rows() -> list[Expense]:
    today = date.today()
    now_utc = datetime.now(UTC)
    rows: list[tuple[str, str, str, date]] = [
        ("Morning espresso and croissant", "9.40", "Food", today),
        ("City metro day pass", "6.50", "Transportation", today),
        (
            "Weekly groceries",
            "118.60",
            "Food",
            max(today.replace(day=1), today - timedelta(days=2)),
        ),
        (
            "Fiber home internet bill",
            "69.99",
            "Bills",
            max(today.replace(day=1), today - timedelta(days=4)),
        ),
        ("Electric utility statement", "112.40", "Bills", today.replace(day=1)),
        ("Monthly apartment rent", "1250.00", "Bills", today.replace(day=1)),
        (
            "Winter merino sweater",
            "84.00",
            "Shopping",
            max(today.replace(day=1), today - timedelta(days=5)),
        ),
        (
            "Dental checkup co-pay",
            "45.00",
            "Healthcare",
            max(today.replace(day=1), today - timedelta(days=7)),
        ),
        (
            "System Design course",
            "39.00",
            "Education",
            max(today.replace(day=1), today - timedelta(days=9)),
        ),
        (
            "Cinema tickets and snacks",
            "34.50",
            "Entertainment",
            max(today.replace(day=1), today - timedelta(days=11)),
        ),
    ]

    for offset, extras in [
        (
            -1,
            [
                ("Monthly apartment rent", "1250.00", "Bills", 1),
                ("Groceries restock", "142.30", "Food", 9),
                ("Fuel refill", "54.10", "Transportation", 12),
                ("Streaming bundle", "27.99", "Entertainment", 20),
                ("Dinner with friends", "76.00", "Food", 24),
            ],
        ),
        (
            -2,
            [
                ("Monthly apartment rent", "1250.00", "Bills", 1),
                ("Fresh produce", "128.45", "Food", 8),
                ("Exam study book", "48.00", "Education", 14),
                ("Running shoes", "124.00", "Shopping", 19),
            ],
        ),
        (
            -3,
            [
                ("Monthly apartment rent", "1250.00", "Bills", 1),
                ("Weekly grocery run", "110.20", "Food", 10),
                ("Annual eye exam", "60.00", "Healthcare", 15),
                ("Airport taxi ride", "42.50", "Transportation", 22),
            ],
        ),
        (
            -4,
            [
                ("Monthly apartment rent", "1250.00", "Bills", 1),
                ("Meal prep groceries", "96.80", "Food", 11),
                ("Desk cushion", "38.00", "Shopping", 18),
            ],
        ),
        (
            -5,
            [
                ("Monthly apartment rent", "1250.00", "Bills", 1),
                ("Summer utility bill", "138.60", "Bills", 15),
                ("Car oil change", "94.00", "Transportation", 21),
            ],
        ),
    ]:
        y, m = _shift_month(today.year, today.month, offset)
        for desc, amt, cat, day_num in extras:
            rows.append((desc, amt, cat, date(y, m, min(day_num, 28))))

    return [
        Expense(
            description=desc,
            amount=Decimal(amt),
            category=cat,
            expense_date=exp_date,
            created_at=now_utc - timedelta(days=(today - exp_date).days),
            updated_at=now_utc - timedelta(days=(today - exp_date).days),
        )
        for desc, amt, cat, exp_date in rows
    ]


def main() -> None:
    db = SessionLocal()
    try:
        count = db.scalar(select(func.count(Expense.id))) or 0
        if count > 0:
            print(f"Skipping seed: database already contains {count} expenses.")
            return
        items = build_seed_rows()
        db.add_all(items)
        db.commit()
        print(f"Seeded {len(items)} sample expenses into PostgreSQL.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
