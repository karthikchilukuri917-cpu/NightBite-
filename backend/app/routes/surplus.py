from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Restaurant, Surplus
from app.models.surplus_schema import SurplusCreate
from app.services.auth_dependency import get_current_restaurant
from app.services.surplus_service import get_discounted_price, is_expired


router = APIRouter(prefix="/surplus", tags=["Surplus"])


class SurplusUpdate(BaseModel):
    food_name: str | None = Field(default=None, min_length=1)
    original_price: float | None = Field(default=None, gt=0)
    discount_percentage: float | None = Field(
        default=None,
        ge=0,
        le=95,
    )
    available_quantity: int | None = Field(default=None, ge=0)
    expiry_time: datetime | None = None


class QuantityUpdate(BaseModel):
    available_quantity: int = Field(ge=0)


class PauseToggle(BaseModel):
    is_paused: bool


@router.post("")
def create_surplus(
    data: SurplusCreate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=data.expires_in_minutes)

    initial_discounted_price, discount_percentage = get_discounted_price(
        original_price=data.original_price,
        listed_at=now,
        expires_at=expires_at,
        now=now,
    )

    surplus = Surplus(
        restaurant_id=restaurant.id,
        item=data.item,
        original_price=data.original_price,
        discount_percentage=discount_percentage,
        quantity_available=data.quantity_available,
        expires_in_minutes=data.expires_in_minutes,
        listed_at=now,
        expires_at=expires_at,
        discount_price=initial_discounted_price,
    )

    try:
        db.add(surplus)
        db.commit()
        db.refresh(surplus)

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Surplus listing created successfully.",
        "surplus_id": surplus.id,
        "item": surplus.item,
        "original_price": float(surplus.original_price),
        "discounted_price": float(initial_discounted_price),
        "discount_percentage": discount_percentage,
        "quantity_available": surplus.quantity_available,
        "listed_at": surplus.listed_at,
        "expires_at": surplus.expires_at,
    }


@router.get("/public")
def get_public_surplus(db: Session = Depends(get_db)):
    now = datetime.utcnow()

    listings = (
        db.query(Surplus, Restaurant)
        .join(Restaurant, Surplus.restaurant_id == Restaurant.id)
        .filter(
            Restaurant.is_verified.is_(True),
            Surplus.is_paused.is_(False),
            Surplus.quantity_available > 0,
        )
        .all()
    )

    results = []

    for surplus, restaurant in listings:

        if surplus.listed_at is None or surplus.expires_at is None:
            continue

        if is_expired(surplus.expires_at, now):
            continue

        current_price, discount_percentage = get_discounted_price(
            original_price=surplus.original_price,
            listed_at=surplus.listed_at,
            expires_at=surplus.expires_at,
            now=now,
        )

        results.append(
            {
                "id": surplus.id,
                "item": surplus.item,
                "original_price": float(surplus.original_price),
                "discounted_price": float(current_price),
                "discount_percentage": discount_percentage,
                "quantity_available": surplus.quantity_available,
                "restaurant_id": restaurant.id,
                "restaurant_name": restaurant.name,
                "listed_at": surplus.listed_at,
                "expires_at": surplus.expires_at,
            }
        )

    return results


@router.get("/restaurant/me")
def get_my_surplus_listings(
    db: Session = Depends(get_db),
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    return (
        db.query(Surplus)
        .filter(Surplus.restaurant_id == restaurant.id)
        .order_by(Surplus.id.desc())
        .all()
    )


@router.put("/{surplus_id}")
def update_surplus_listing(
    surplus_id: int,
    payload: SurplusUpdate,
    db: Session = Depends(get_db),
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    item = (
        db.query(Surplus)
        .filter(
            Surplus.id == surplus_id,
            Surplus.restaurant_id == restaurant.id,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=404,
            detail="Surplus listing not found",
        )

    if payload.food_name is not None:
        food_name = payload.food_name.strip()
        if not food_name:
            raise HTTPException(
                status_code=422,
                detail="Food name cannot be empty",
            )
        item.item = food_name
    if payload.original_price is not None:
        item.original_price = payload.original_price
    if payload.discount_percentage is not None:
        item.discount_percentage = payload.discount_percentage
    if payload.available_quantity is not None:
        item.quantity_available = payload.available_quantity
    if payload.expiry_time is not None:
        expiry_time = payload.expiry_time
        if expiry_time.tzinfo is not None:
            expiry_time = expiry_time.astimezone(timezone.utc).replace(
                tzinfo=None
            )
        item.expires_at = expiry_time

    item.discount_price = round(
        item.original_price * (1 - (item.discount_percentage / 100.0)),
        2,
    )

    try:
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise

    return item


@router.patch("/{surplus_id}/quantity")
def update_surplus_quantity(
    surplus_id: int,
    payload: QuantityUpdate,
    db: Session = Depends(get_db),
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    item = (
        db.query(Surplus)
        .filter(
            Surplus.id == surplus_id,
            Surplus.restaurant_id == restaurant.id,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=404,
            detail="Surplus listing not found",
        )

    item.quantity_available = payload.available_quantity
    try:
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise

    return item


@router.patch("/{surplus_id}/pause")
def toggle_surplus_pause(
    surplus_id: int,
    payload: PauseToggle,
    db: Session = Depends(get_db),
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    item = (
        db.query(Surplus)
        .filter(
            Surplus.id == surplus_id,
            Surplus.restaurant_id == restaurant.id,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=404,
            detail="Surplus listing not found",
        )

    item.is_paused = payload.is_paused
    try:
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise

    return item


@router.delete("/{surplus_id}")
def delete_surplus_listing(
    surplus_id: int,
    db: Session = Depends(get_db),
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    item = (
        db.query(Surplus)
        .filter(
            Surplus.id == surplus_id,
            Surplus.restaurant_id == restaurant.id,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=404,
            detail="Surplus listing not found",
        )

    try:
        db.delete(item)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Surplus listing cannot be deleted because it has order history",
        ) from exc

    return {
        "message": "Listing deleted successfully",
        "id": surplus_id,
    }