from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, field_serializer

from app.schemas.common import format_decimal


class DashboardSummaryResponse(BaseModel):
    total_expenses: Decimal
    current_month_expenses: Decimal
    previous_month_expenses: Decimal
    today_expenses: Decimal
    total_transaction_count: int
    currency: str
    timezone: str
    as_of_date: date

    @field_serializer(
        "total_expenses",
        "current_month_expenses",
        "previous_month_expenses",
        "today_expenses",
    )
    def serialize_money(self, value: Decimal) -> str:
        return format_decimal(value)


class CategoryBreakdownItem(BaseModel):
    category: str
    total_amount: Decimal
    transaction_count: int
    percentage: float

    @field_serializer("total_amount")
    def serialize_money(self, value: Decimal) -> str:
        return format_decimal(value)


class CategoryBreakdownResponse(BaseModel):
    period: Literal["current_month", "all_time", "custom"]
    start_date: date | None = None
    end_date: date | None = None
    currency: str
    total_amount: Decimal
    items: list[CategoryBreakdownItem]

    @field_serializer("total_amount")
    def serialize_money(self, value: Decimal) -> str:
        return format_decimal(value)


class MonthlyTrendItem(BaseModel):
    month: str
    label: str
    short_label: str
    total_amount: Decimal
    transaction_count: int

    @field_serializer("total_amount")
    def serialize_money(self, value: Decimal) -> str:
        return format_decimal(value)


class MonthlyTrendsResponse(BaseModel):
    currency: str
    months_requested: int
    items: list[MonthlyTrendItem]
