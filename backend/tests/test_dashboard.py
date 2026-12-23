from datetime import date

from app.services.dashboard_service import _shift_month
from tests.conftest import insert_expense


def test_dashboard_empty_database(client):
    summary = client.get("/api/v1/dashboard/summary").json()
    assert summary["total_expenses"] == "0.00"
    assert summary["current_month_expenses"] == "0.00"
    assert summary["today_expenses"] == "0.00"
    assert summary["total_transaction_count"] == 0

    breakdown = client.get("/api/v1/dashboard/category-breakdown").json()
    assert breakdown["total_amount"] == "0.00"
    assert breakdown["items"] == []

    trends = client.get("/api/v1/dashboard/monthly-trends?months=6").json()
    assert len(trends["items"]) == 6
    assert all(item["total_amount"] == "0.00" for item in trends["items"])


def test_dashboard_kpi_breakdown_and_contiguous_trends(client, db_session):
    today = date.today()
    first_of_month = today.replace(day=1)
    prev_y, prev_m = _shift_month(today.year, today.month, -1)
    older_y, older_m = _shift_month(today.year, today.month, -3)

    insert_expense(
        db_session, description="Today coffee", amount="10.00", category="Food", expense_date=today
    )
    insert_expense(
        db_session,
        description="Month bill",
        amount="25.50",
        category="Bills",
        expense_date=first_of_month,
    )
    insert_expense(
        db_session,
        description="Prev month",
        amount="40.00",
        category="Shopping",
        expense_date=date(prev_y, prev_m, 10),
    )
    insert_expense(
        db_session,
        description="3 months ago",
        amount="100.00",
        category="Bills",
        expense_date=date(older_y, older_m, 5),
    )

    summary = client.get("/api/v1/dashboard/summary").json()
    assert summary["total_expenses"] == "175.50"
    assert summary["current_month_expenses"] == "35.50"
    assert summary["previous_month_expenses"] == "40.00"
    assert summary["today_expenses"] == "10.00"
    assert summary["total_transaction_count"] == 4

    bd_month = client.get("/api/v1/dashboard/category-breakdown?period=current_month").json()
    assert bd_month["total_amount"] == "35.50"
    assert bd_month["items"][0]["category"] == "Bills"
    assert bd_month["items"][0]["total_amount"] == "25.50"

    bd_all = client.get("/api/v1/dashboard/category-breakdown?period=all_time").json()
    assert bd_all["total_amount"] == "175.50"

    trends = client.get("/api/v1/dashboard/monthly-trends?months=6").json()
    assert len(trends["items"]) == 6
    amounts_by_month = {i["month"]: i["total_amount"] for i in trends["items"]}
    assert amounts_by_month[f"{today.year:04d}-{today.month:02d}"] == "35.50"
    assert amounts_by_month[f"{prev_y:04d}-{prev_m:02d}"] == "40.00"
    assert amounts_by_month[f"{older_y:04d}-{older_m:02d}"] == "100.00"
    two_ago_y, two_ago_m = _shift_month(today.year, today.month, -2)
    assert amounts_by_month[f"{two_ago_y:04d}-{two_ago_m:02d}"] == "0.00"
