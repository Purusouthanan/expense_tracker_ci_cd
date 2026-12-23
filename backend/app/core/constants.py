from enum import StrEnum


class ExpenseCategory(StrEnum):
    FOOD = "Food"
    TRANSPORTATION = "Transportation"
    SHOPPING = "Shopping"
    ENTERTAINMENT = "Entertainment"
    HEALTHCARE = "Healthcare"
    EDUCATION = "Education"
    BILLS = "Bills"
    OTHER = "Other"


CANONICAL_CATEGORY_NAMES: tuple[str, ...] = tuple(c.value for c in ExpenseCategory)

CATEGORY_METADATA: list[dict[str, str]] = [
    {
        "name": ExpenseCategory.BILLS.value,
        "icon": "receipt",
        "color": "#0f766e",
        "bg_color": "#f0fdfa",
        "text_color": "#115e59",
    },
    {
        "name": ExpenseCategory.FOOD.value,
        "icon": "utensils",
        "color": "#059669",
        "bg_color": "#ecfdf5",
        "text_color": "#065f46",
    },
    {
        "name": ExpenseCategory.TRANSPORTATION.value,
        "icon": "car",
        "color": "#2563eb",
        "bg_color": "#eff6ff",
        "text_color": "#1e40af",
    },
    {
        "name": ExpenseCategory.SHOPPING.value,
        "icon": "shopping-bag",
        "color": "#0891b2",
        "bg_color": "#ecfeff",
        "text_color": "#155e75",
    },
    {
        "name": ExpenseCategory.ENTERTAINMENT.value,
        "icon": "film",
        "color": "#6366f1",
        "bg_color": "#eef2ff",
        "text_color": "#3730a3",
    },
    {
        "name": ExpenseCategory.HEALTHCARE.value,
        "icon": "heart-pulse",
        "color": "#e11d48",
        "bg_color": "#fff1f2",
        "text_color": "#9f1239",
    },
    {
        "name": ExpenseCategory.EDUCATION.value,
        "icon": "graduation-cap",
        "color": "#d97706",
        "bg_color": "#fffbeb",
        "text_color": "#92400e",
    },
    {
        "name": ExpenseCategory.OTHER.value,
        "icon": "tag",
        "color": "#475569",
        "bg_color": "#f1f5f9",
        "text_color": "#334155",
    },
]
