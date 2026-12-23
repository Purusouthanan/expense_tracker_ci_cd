from fastapi import APIRouter

from app.api.v1.endpoints import categories, dashboard, expenses, health

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(categories.router)
api_router.include_router(dashboard.router)
api_router.include_router(expenses.router)
