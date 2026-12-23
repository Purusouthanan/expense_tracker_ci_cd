from fastapi import APIRouter

from app.core.constants import CATEGORY_METADATA
from app.schemas.category import CategoryItem, CategoryListResponse

router = APIRouter(tags=["Categories"])


@router.get("/categories", response_model=CategoryListResponse)
def list_categories() -> CategoryListResponse:
    return CategoryListResponse(items=[CategoryItem(**item) for item in CATEGORY_METADATA])
