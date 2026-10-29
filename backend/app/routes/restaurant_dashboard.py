from datetime import datetime, timedelta

import pytz
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Order, Restaurant, Surplus
from app.services.jwt_service import decode_access_token


router = APIRouter(
    prefix="/restaurant",
    tags=["Restaurant Dashboard"],
)

security = HTTPBearer()

IST = pytz.timezone("Asia/Kolkata")


def get_authenticated_restaurant(
    credentials: HTTPAuthorizationCredentials,
    db: Session,
):
    payload = decode_access_token(credentials.credentials)

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )

    restaurant_id = payload.get("sub")

    if restaurant_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid restaurant identity",
        )

    try:
        restaurant_id = int(restaurant_id)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid restaurant identity",
        )

    restaurant = (
        db.query(Restaurant)
        .filter(Restaurant.id == restaurant_id)
        .first()
    )

    if restaurant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Restaurant not found",
        )

    return restaurant


def get_today_range():
    now = datetime.now(IST)

    start = now.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    end = start + timedelta(days=1)

    start_utc = start.astimezone(pytz.UTC).replace(
        tzinfo=None
    )

    end_utc = end.astimezone(pytz.UTC).replace(
        tzinfo=None
    )

    return start_utc, end_utc


@router.get("/dashboard")
def restaurant_dashboard(
    credentials: HTTPAuthorizationCredentials = Depends(
        security
    ),
    db: Session = Depends(get_db),
):
    restaurant = get_authenticated_restaurant(
        credentials,
        db,
    )

    today_start, tomorrow_start = get_today_range()

    active_deals = (
        db.query(Surplus)
        .filter(
            Surplus.restaurant_id == restaurant.id,
            Surplus.quantity_available > 0,
            Surplus.expires_in_minutes > 0,
        )
        .order_by(Surplus.created_at.desc())
        .all()
    )

    today_orders = (
        db.query(Order)
        .filter(
            Order.restaurant_id == restaurant.id,
            Order.created_at >= today_start,
            Order.created_at < tomorrow_start,
        )
        .order_by(Order.created_at.desc())
        .all()
    )

    pending_statuses = {"PLACED", "PAID"}

    pending_orders = [
        order
        for order in today_orders
        if order.status.upper() in pending_statuses
    ]

    today_earnings = round(
        sum(
            float(order.total_price or 0)
            for order in today_orders
            if order.status.upper() != "CANCELLED"
        ),
        2,
    )

    meals_rescued = sum(
        int(item.quantity or 0)
        for order in today_orders
        if order.status.upper() != "CANCELLED"
        for item in order.items
    )

    deals = [
        {
            "id": deal.id,
            "item": deal.item,
            "original_price": deal.original_price,
            "discount_percentage": deal.discount_percentage,
            "discount_price": deal.discount_price,
            "quantity_available": deal.quantity_available,
            "expires_in_minutes": deal.expires_in_minutes,
            "created_at": deal.created_at,
        }
        for deal in active_deals
    ]

    orders = [
        {
            "id": order.id,
            "customer_id": order.customer_id,
            "subtotal": order.subtotal,
            "tax": order.tax,
            "delivery_fee": order.delivery_fee,
            "night_fee": order.night_fee,
            "total_price": order.total_price,
            "status": order.status,
            "payment_method": order.payment_method,
            "created_at": order.created_at,
            "items": [
                {
                    "id": item.id,
                    "surplus_id": item.surplus_id,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "subtotal": item.subtotal,
                }
                for item in order.items
            ],
        }
        for order in today_orders
    ]

    return {
        "restaurant": {
            "id": restaurant.id,
            "name": restaurant.name,
            "owner_name": restaurant.owner_name,
            "email": restaurant.email,
            "place": restaurant.place,
            "city": restaurant.city,
            "fssai_number": restaurant.fssai_number,
            "is_verified": restaurant.is_verified,
            "latitude": restaurant.latitude,
            "longitude": restaurant.longitude,
            "delivery_radius_km": restaurant.delivery_radius_km,
            "serving_model": restaurant.serving_model,
        },
        "stats": {
            "active_deals": len(active_deals),
            "today_orders": len(today_orders),
            "pending_orders": len(pending_orders),
            "today_earnings": today_earnings,
            "meals_rescued": meals_rescued,
        },
        "orders": orders,
        "deals": deals,
    }
