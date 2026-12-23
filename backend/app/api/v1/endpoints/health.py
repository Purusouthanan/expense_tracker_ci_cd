from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.exceptions import DatabaseUnavailableError
from app.db.session import get_db
from app.schemas.common import HealthResponse, format_utc_timestamp

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise DatabaseUnavailableError("Unable to connect to PostgreSQL database.") from exc

    return HealthResponse(
        status="healthy",
        database="connected",
        version="1.0.0",
        timestamp=format_utc_timestamp(datetime.now(UTC)),
    )
