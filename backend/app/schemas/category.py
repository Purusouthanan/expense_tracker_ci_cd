from pydantic import BaseModel


class CategoryItem(BaseModel):
    name: str
    icon: str
    color: str
    bg_color: str
    text_color: str


class CategoryListResponse(BaseModel):
    items: list[CategoryItem]
