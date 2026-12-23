from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.dashboard import (
    CategoryBreakdownResponse,
    DashboardSummaryResponse,
    MonthlyTrendsResponse,
)
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_summary(db: Session = Depends(get_db)) -> DashboardSummaryResponse:
    data = dashboard_service.get_dashboard_summary(db)
    return DashboardSummaryResponse(**data)


@router.get("/category-breakdown", response_model=CategoryBreakdownResponse)
def get_category_breakdown(
    period: Literal["current_month", "all_time"] = Query(default="current_month"),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
) -> CategoryBreakdownResponse:
    data = dashboard_service.get_category_breakdown(
        db,
        period=period,
        start_date=start_date,
        end_date=end_date,
    )
    return CategoryBreakdownResponse(**data)


@router.get("/monthly-trends", response_model=MonthlyTrendsResponse)
def get_monthly_trends(
    months: int = Query(default=6, ge=1, le=24),
    db: Session = Depends(get_db),
) -> MonthlyTrendsResponse:
    data = dashboard_service.get_monthly_trends(db, months=months)
    return MonthlyTrendsResponse(**data)
