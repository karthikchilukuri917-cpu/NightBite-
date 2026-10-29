from pydantic import BaseModel, Field


class SurplusCreate(BaseModel):
    restaurant: str | None = None

    item: str = Field(min_length=1)

    original_price: float = Field(gt=0)

    quantity_available: int = Field(
        default=1,
        ge=1,
    )

    expires_in_minutes: int = Field(gt=0)