import uuid
from datetime import date, timedelta

import pytest

from tests.conftest import insert_expense


def test_create_get_update_delete_lifecycle(client):
    today = date.today().isoformat()
    create_res = client.post(
        "/api/v1/expenses",
        json={
            "description": "  Weekly groceries  ",
            "amount": "84.20",
            "category": "Food",
            "expense_date": today,
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["description"] == "Weekly groceries"
    assert created["amount"] == "84.20"
    assert created["category"] == "Food"
    assert created["created_at"].endswith("Z")
    exp_id = created["id"]

    # GET single
    get_res = client.get(f"/api/v1/expenses/{exp_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == exp_id

    # PUT update (created_at immutable)
    update_res = client.put(
        f"/api/v1/expenses/{exp_id}",
        json={
            "description": "Updated groceries",
            "amount": "95.50",
            "category": "Shopping",
            "expense_date": today,
        },
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["description"] == "Updated groceries"
    assert updated["amount"] == "95.50"
    assert updated["category"] == "Shopping"
    assert updated["created_at"] == created["created_at"]

    # DELETE
    del_res = client.delete(f"/api/v1/expenses/{exp_id}")
    assert del_res.status_code == 204
    assert del_res.content == b""

    # Verify 404 after delete
    missing_res = client.get(f"/api/v1/expenses/{exp_id}")
    assert missing_res.status_code == 404
    assert missing_res.json()["error"]["code"] == "EXPENSE_NOT_FOUND"


def test_exact_decimal_precision(client):
    today = date.today().isoformat()
    client.post(
        "/api/v1/expenses",
        json={"description": "Item A", "amount": "0.10", "category": "Food", "expense_date": today},
    )
    client.post(
        "/api/v1/expenses",
        json={"description": "Item B", "amount": "0.20", "category": "Food", "expense_date": today},
    )
    res = client.get("/api/v1/expenses")
    assert res.status_code == 200
    assert res.json()["total_amount"] == "0.30"


@pytest.mark.parametrize(
    "payload",
    [
        {"description": "   ", "amount": "10.00", "category": "Food"},
        {"description": "Bad zero", "amount": "0.00", "category": "Food"},
        {"description": "Negative", "amount": "-5.00", "category": "Food"},
        {"description": "Too many decimals", "amount": "12.345", "category": "Food"},
        {"description": "Boolean amount", "amount": True, "category": "Food"},
        {"description": "Bad category", "amount": "10.00", "category": "Crypto"},
        {"description": "Wrong case category", "amount": "10.00", "category": "food"},
    ],
)
def test_validation_errors_return_uniform_envelope(client, payload):
    payload["expense_date"] = date.today().isoformat()
    res = client.post("/api/v1/expenses", json=payload)
    assert res.status_code == 422
    body = res.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert isinstance(body["error"]["details"], list)
    assert body["error"]["request_id"]


def test_future_date_and_old_date_rejected(client):
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    res_future = client.post(
        "/api/v1/expenses",
        json={
            "description": "Future",
            "amount": "5.00",
            "category": "Other",
            "expense_date": tomorrow,
        },
    )
    assert res_future.status_code == 422

    res_old = client.post(
        "/api/v1/expenses",
        json={
            "description": "Old",
            "amount": "5.00",
            "category": "Other",
            "expense_date": "1999-12-31",
        },
    )
    assert res_old.status_code == 422


def test_invalid_uuid_and_missing_id(client):
    bad = client.get("/api/v1/expenses/not-a-uuid")
    assert bad.status_code == 422
    assert bad.json()["error"]["code"] == "VALIDATION_ERROR"

    missing = client.delete(f"/api/v1/expenses/{uuid.uuid4()}")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "EXPENSE_NOT_FOUND"


def test_combined_filters_search_escaping_and_xss_roundtrip(client, db_session):
    today = date.today()
    insert_expense(
        db_session,
        description="Morning coffee shop",
        amount="5.50",
        category="Food",
        expense_date=today,
    )
    insert_expense(
        db_session,
        description="100% pure coffee",
        amount="12.00",
        category="Food",
        expense_date=today,
    )
    insert_expense(
        db_session,
        description="Coffee table book",
        amount="25.00",
        category="Education",
        expense_date=today,
    )
    insert_expense(
        db_session,
        description="<img src=x onerror=alert(1)>",
        amount="7.00",
        category="Other",
        expense_date=today,
    )

    # Combined AND filter
    res = client.get(
        "/api/v1/expenses",
        params={
            "category": "Food",
            "search": "coffee",
            "start_date": today.isoformat(),
            "end_date": today.isoformat(),
        },
    )
    assert res.status_code == 200
    assert res.json()["total"] == 2
    assert res.json()["total_amount"] == "17.50"

    # Wildcard '%' must match literally only "100% pure coffee"
    pct_res = client.get("/api/v1/expenses", params={"search": "%"})
    assert pct_res.status_code == 200
    assert pct_res.json()["total"] == 1
    assert pct_res.json()["items"][0]["description"] == "100% pure coffee"

    # Invalid date range -> 400
    bad_range = client.get(
        "/api/v1/expenses",
        params={
            "start_date": today.isoformat(),
            "end_date": (today - timedelta(days=2)).isoformat(),
        },
    )
    assert bad_range.status_code == 400
    assert bad_range.json()["error"]["code"] == "INVALID_DATE_RANGE"


def test_pagination_and_out_of_range(client, db_session):
    today = date.today()
    for i in range(21):
        insert_expense(
            db_session,
            description=f"Expense {i}",
            amount="1.00",
            category="Other",
            expense_date=today,
        )

    p1 = client.get("/api/v1/expenses", params={"page": 1, "page_size": 20})
    assert p1.status_code == 200
    assert p1.json()["total"] == 21
    assert p1.json()["total_pages"] == 2
    assert len(p1.json()["items"]) == 20

    p99 = client.get("/api/v1/expenses", params={"page": 99, "page_size": 20})
    assert p99.status_code == 200
    assert p99.json()["items"] == []
    assert p99.json()["total"] == 21
