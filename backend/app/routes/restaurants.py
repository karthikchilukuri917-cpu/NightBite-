
from datetime import datetime, time
from math import asin, cos, radians, sin, sqrt

import pytz
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Restaurant, Surplus


router = APIRouter(
    prefix="/restaurants",
    tags=["Restaurants"],
)

IST = pytz.timezone("Asia/Kolkata")


# --------------------------------------------------
# 🌙 MARKET TIME CHECK
# --------------------------------------------------
def is_market_open():
    now = datetime.now(IST).time()
    return now >= time(23, 0) or now <= time(3, 0)


# --------------------------------------------------
# 🌍 HAVERSINE DISTANCE
# --------------------------------------------------
def haversine(
    lat1: float,
    lon1: float,
    lat2: float,
    lon2: float,
) -> float:
    lon1, lat1, lon2, lat2 = map(
        radians,
        [lon1, lat1, lon2, lat2],
    )

    dlon = lon2 - lon1
    dlat = lat2 - lat1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1)
        * cos(lat2)
        * sin(dlon / 2) ** 2
    )

    c = 2 * asin(sqrt(a))

    return 6371 * c


# --------------------------------------------------
# 📋 LIST VERIFIED RESTAURANTS
# --------------------------------------------------
@router.get("/")
def list_restaurants(
    db: Session = Depends(get_db),
):
    if not is_market_open():
        return {
            "message": "Marketplace opens at 11 PM"
        }

    restaurants = (
        db.query(Restaurant)
        .filter(Restaurant.is_verified.is_(True))
        .all()
    )

    return [
        {
            "id": restaurant.id,
            "name": restaurant.name,
            "city": restaurant.city,
            "serving_model": restaurant.serving_model,
            "verified": restaurant.is_verified,
            "fssai": restaurant.fssai_number,
        }
        for restaurant in restaurants
    ]


# --------------------------------------------------
# 📍 NEARBY RESTAURANTS
# --------------------------------------------------
@router.get("/nearby")
def get_nearby_restaurants(
    lat: float = Query(...),
    lon: float = Query(...),
    db: Session = Depends(get_db),
):
    if not is_market_open():
        return {
            "message": "Marketplace opens at 11 PM"
        }

    restaurants = (
        db.query(Restaurant)
        .filter(Restaurant.is_verified.is_(True))
        .all()
    )

    nearby = []

    for restaurant in restaurants:

        # Restaurants without complete location
        # configuration cannot participate in
        # geographic search.
        if (
            restaurant.latitude is None
            or restaurant.longitude is None
            or restaurant.delivery_radius_km is None
        ):
            continue

        distance = haversine(
            lat,
            lon,
            restaurant.latitude,
            restaurant.longitude,
        )

        if distance <= restaurant.delivery_radius_km:
            nearby.append(
                {
                    "id": restaurant.id,
                    "name": restaurant.name,
                    "city": restaurant.city,
                    "distance_km": round(distance, 2),
                    "delivery_radius_km": restaurant.delivery_radius_km,
                    "verified": restaurant.is_verified,
                    "fssai": restaurant.fssai_number,
                }
            )

    return sorted(
        nearby,
        key=lambda restaurant: restaurant["distance_km"],
    )


# --------------------------------------------------
# 🍱 SHOW ITEMS OF SELECTED RESTAURANT
# --------------------------------------------------
@router.get("/{restaurant_id}/surplus")
def get_restaurant_surplus(
    restaurant_id: int,
    db: Session = Depends(get_db),
):
    if not is_market_open():
        return {
            "message": "Marketplace opens at 11 PM"
        }

    restaurant = (
        db.query(Restaurant)
        .filter(
            Restaurant.id == restaurant_id,
            Restaurant.is_verified.is_(True),
        )
        .first()
    )

    if not restaurant:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found",
        )

    items = []
    if restaurant.accepting_orders:
        items = (
            db.query(Surplus)
            .filter(
                Surplus.restaurant_id == restaurant_id,
                Surplus.is_paused.is_(False),
                Surplus.quantity_available > 0,
                Surplus.expires_in_minutes > 0,
            )
            .all()
        )

    return {
        "restaurant": restaurant.name,
        "verified": restaurant.is_verified,
        "fssai": restaurant.fssai_number,
        "city": restaurant.city,
        "serving_model": restaurant.serving_model,
        "items": [
            {
                "id": item.id,
                "item": item.item,
                "original_price": item.original_price,
                "discount_percentage": item.discount_percentage,
                "discount_price": item.discount_price,
                "quantity_available": item.quantity_available,
                "expires_in_minutes": item.expires_in_minutes,
            }
            for item in items
        ],
    }

