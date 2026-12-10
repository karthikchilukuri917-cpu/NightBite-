from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Restaurant, Surplus
from app.models.surplus_schema import SurplusCreate
from app.services.auth_dependency import get_current_restaurant
from app.services.surplus_service import get_discounted_price, is_expired


router = APIRouter(prefix="/surplus", tags=["Surplus"])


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