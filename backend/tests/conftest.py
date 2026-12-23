import uuid
from collections.abc import Generator
from datetime import UTC, date, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.session import get_db
from app.main import app
from app.models.expense import Expense

settings = get_settings()


@pytest.fixture(scope="session")
def test_engine():
    engine = create_engine(settings.sqlalchemy_database_uri, pool_pre_ping=True, future=True)
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    yield engine
    engine.dispose()


@pytest.fixture()
def db_session(test_engine) -> Generator[Session, None, None]:
    TestingSession = sessionmaker(
        bind=test_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )
    session = TestingSession()
    # Keep each test isolated by clearing expenses table before/after
    session.execute(text("TRUNCATE TABLE expenses"))
    session.commit()
    try:
        yield session
    finally:
        session.execute(text("TRUNCATE TABLE expenses"))
        session.commit()
        session.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def insert_expense(
    db: Session,
    *,
    description: str = "Test expense",
    amount: str = "10.00",
    category: str = "Food",
    expense_date: date | None = None,
    created_at: datetime | None = None,
) -> Expense:
    now = created_at or datetime.now(UTC)
    row = Expense(
        id=uuid.uuid4(),
        description=description,
        amount=amount,
        category=category,
        expense_date=expense_date or date.today(),
        created_at=now,
        updated_at=now,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row
