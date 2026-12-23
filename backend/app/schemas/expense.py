import uuid
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Any

from pydantic import BaseModel, ConfigDict, field_serializer, field_validator

from app.core.config import get_settings
from app.core.constants import ExpenseCategory
from app.schemas.common import format_decimal, format_utc_timestamp

MIN_EXPENSE_DATE = date(2000, 1, 1)
MAX_EXPENSE_AMOUNT = Decimal("999999999.99")


class ExpenseBase(BaseModel):
    description: str
    amount: Decimal
    category: ExpenseCategory
    expense_date: date

    @field_validator("description", mode="before")
    @classmethod
    def clean_description(cls, value: Any) -> str:
        if not isinstance(value, str):
            raise ValueError("Description must be a string.")
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Description cannot be blank.")
        if len(trimmed) > 255:
            raise ValueError("Description cannot exceed 255 characters.")
        return trimmed

    @field_validator("amount", mode="before")
    @classmethod
    def validate_amount(cls, value: Any) -> Decimal:
        if isinstance(value, bool) or value is None:
            raise ValueError("Amount must be a valid positive number.")
        try:
            dec = Decimal(str(value).strip())
        except (InvalidOperation, ValueError) as exc:
            raise ValueError("Amount must be a valid numeric value.") from exc

        if not dec.is_finite():
            raise ValueError("Amount must be a finite number.")
        if dec <= Decimal("0"):
            raise ValueError("Amount must be greater than 0.00.")
        if dec > MAX_EXPENSE_AMOUNT:
            raise ValueError("Amount cannot exceed 999,999,999.99.")
        if dec.as_tuple().exponent < -2:
            raise ValueError("Amount may have at most 2 decimal places.")
        return dec.quantize(Decimal("0.01"))

    @field_validator("expense_date")
    @classmethod
    def validate_expense_date(cls, value: date) -> date:
        if value < MIN_EXPENSE_DATE:
            raise ValueError(f"Date cannot be earlier than {MIN_EXPENSE_DATE.isoformat()}.")
        settings = get_settings()
        today = datetime.now(settings.tzinfo).date()
        if value > today:
            raise ValueError("Future dates are not allowed.")
        return value


class ExpenseCreate(ExpenseBase):
    pass


class ExpenseUpdate(ExpenseBase):
    pass


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    description: str
    amount: Decimal
    category: str
    expense_date: date
    created_at: datetime
    updated_at: datetime

    @field_serializer("amount")
    def serialize_amount(self, value: Decimal) -> str:
        return format_decimal(value)

    @field_serializer("created_at", "updated_at")
    def serialize_timestamp(self, value: datetime) -> str:
        return format_utc_timestamp(value)


class ExpenseListResponse(BaseModel):
    items: list[ExpenseResponse]
    total: int
    total_amount: Decimal
    page: int
    page_size: int
    total_pages: int
    currency: str

    @field_serializer("total_amount")
    def serialize_total_amount(self, value: Decimal) -> str:
        return format_decimal(value)
