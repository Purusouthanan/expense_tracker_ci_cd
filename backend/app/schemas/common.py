from datetime import UTC, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


def format_decimal(value: Decimal) -> str:
    return f"{value.quantize(Decimal('0.01')):.2f}"


def format_utc_timestamp(value: datetime) -> str:
    utc_value = value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)
    return utc_value.isoformat().replace("+00:00", "Z")


class ErrorDetail(BaseModel):
    field: str
    message: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)
    request_id: str


class ErrorResponse(BaseModel):
    error: ErrorBody


class HealthResponse(BaseModel):
    status: str
    database: str
    version: str
    timestamp: str
