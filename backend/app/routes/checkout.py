from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.services.checkout_service import calculate_checkout


router = APIRouter(
    prefix="/checkout",
    tags=["Checkout"],
)


class CheckoutItem(BaseModel):
    surplus_id: int
    quantity: int = Field(gt=0)


class CheckoutRequest(BaseModel):
    items: list[CheckoutItem]


@router.post("/calculate")
def calculate_checkout_total(
    data: CheckoutRequest,
    db: Session = Depends(get_db),
):
    try:
        result = calculate_checkout(
            cart_items=[
                item.model_dump()
                for item in data.items
            ],
            db=db,
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )