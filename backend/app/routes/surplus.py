from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.db.models import Restaurant, Surplus
from app.models.surplus_schema import SurplusCreate
from app.services.jwt_service import decode_access_token
from app.services.surplus_service import get_discounted_price, is_expired


router = APIRouter(prefix="/surplus", tags=["Surplus"])
security = HTTPBearer()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_restaurant_from_token(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    payload = decode_access_token(credentials.credentials)

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token.",
        )

    restaurant_id = payload.get("sub")
    if restaurant_id is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication token is missing the restaurant ID.",
        )

    try:
        restaurant_id = int(restaurant_id)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Authentication token contains an invalid restaurant ID.",
        )

    restaurant = (
        db.query(Restaurant)
        .filter(Restaurant.id == restaurant_id)
        .first()
    )

    if restaurant is None:
        raise HTTPException(
            status_code=401,
            detail="Restaurant account was not found for this token.",
        )

    return restaurant


@router.post("")
def create_surplus(
    data: SurplusCreate,
    restaurant: Restaurant = Depends(get_restaurant_from_token),
    db: Session = Depends(get_db),
):
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=data.expires_in_minutes)

    initial_discounted_price = get_discounted_price(
        original_price=data.original_price,
        listed_at=now,
        expires_at=expires_at,
        now=now,
    )

    surplus = Surplus(
        restaurant_id=restaurant.id,
        item=data.item,
        original_price=data.original_price,
        quantity_available=data.quantity_available,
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
        raise HTTPException(
            status_code=500,
            detail="Could not create the surplus listing.",
        )

    return {
        "message": "Surplus listing created successfully.",
        "surplus_id": surplus.id,
        "item": surplus.item,
        "original_price": float(surplus.original_price),
        "discounted_price": float(initial_discounted_price),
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
            Restaurant.is_verified == 1,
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

        current_price = get_discounted_price(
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
                "quantity_available": surplus.quantity_available,
                "restaurant_id": restaurant.id,
                "restaurant_name": restaurant.name,
                "listed_at": surplus.listed_at,
                "expires_at": surplus.expires_at,
            }
        )

    return results
