import re
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import (
    Order,
    Restaurant,
    RestaurantNotification,
    Surplus,
)
from app.services.auth_dependency import get_current_restaurant
from app.services.restaurant_service import hash_password, verify_password
from app.services.surplus_service import is_expired


router = APIRouter(
    prefix="/restaurant",
    tags=["Restaurant Account"],
)


class RestaurantProfileUpdate(BaseModel):
    restaurant_name: str | None = Field(default=None, min_length=1, max_length=150)
    owner_name: str | None = Field(default=None, min_length=1, max_length=150)
    email: str | None = Field(default=None, min_length=3, max_length=254)
    place: str | None = Field(default=None, min_length=1, max_length=255)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    delivery_radius: float | None = Field(default=None, gt=0, le=100)
    opening_hours: str | None = Field(default=None, min_length=1, max_length=100)

    @field_validator(
        "restaurant_name",
        "owner_name",
        "email",
        "place",
        "city",
        "opening_hours",
    )
    @classmethod
    def normalize_text(cls, value):
        if value is None:
            return value

        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        if value is not None:
            value = value.lower()
            if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
                raise ValueError("Enter a valid email address")
        return value


class RestaurantSettingsUpdate(BaseModel):
    accepting_orders: bool | None = None
    new_order_alerts: bool | None = None
    low_stock_alerts: bool | None = None
    expiry_alerts: bool | None = None


class RestaurantPasswordUpdate(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=72)


class NotificationReadUpdate(BaseModel):
    is_read: bool


def serialize_restaurant_profile(restaurant: Restaurant) -> dict:
    return {
        "restaurant_name": restaurant.name,
        "owner_name": restaurant.owner_name,
        "email": restaurant.email,
        "place": restaurant.place,
        "city": restaurant.city,
        "fssai_number": restaurant.fssai_number,
        "is_verified": bool(restaurant.is_verified),
        "verification_status": (
            "Verified" if restaurant.is_verified else "Pending"
        ),
        "latitude": restaurant.latitude,
        "longitude": restaurant.longitude,
        "delivery_radius": restaurant.delivery_radius_km,
        "opening_hours": restaurant.opening_hours,
    }


def serialize_restaurant_settings(restaurant: Restaurant) -> dict:
    return {
        "accepting_orders": restaurant.accepting_orders,
        "new_order_alerts": restaurant.new_order_alerts,
        "low_stock_alerts": restaurant.low_stock_alerts,
        "expiry_alerts": restaurant.expiry_alerts,
    }


def serialize_notification(notification: RestaurantNotification) -> dict:
    return {
        "id": notification.id,
        "type": notification.type,
        "title": notification.title,
        "message": notification.message,
        "is_read": notification.is_read,
        "created_at": notification.created_at,
    }


def _as_naive_utc(value: datetime) -> datetime:
    if value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


def _create_notification_if_missing(
    db: Session,
    restaurant_id: int,
    source_key: str,
    notification_type: str,
    title: str,
    message: str,
) -> None:
    existing = (
        db.query(RestaurantNotification.id)
        .filter(
            RestaurantNotification.restaurant_id == restaurant_id,
            RestaurantNotification.source_key == source_key,
        )
        .first()
    )
    if existing:
        return

    db.add(
        RestaurantNotification(
            restaurant_id=restaurant_id,
            source_key=source_key,
            type=notification_type,
            title=title,
            message=message,
        )
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        created_concurrently = (
            db.query(RestaurantNotification.id)
            .filter(
                RestaurantNotification.restaurant_id == restaurant_id,
                RestaurantNotification.source_key == source_key,
            )
            .first()
        )
        if not created_concurrently:
            raise


def _sync_restaurant_notifications(
    db: Session,
    restaurant: Restaurant,
) -> None:
    if restaurant.new_order_alerts:
        orders = (
            db.query(Order)
            .filter(
                Order.restaurant_id == restaurant.id,
                Order.status.in_(("PLACED", "PAID", "CANCELLED")),
            )
            .order_by(Order.created_at.desc(), Order.id.desc())
            .limit(100)
            .all()
        )
        for order in orders:
            if order.status == "CANCELLED":
                _create_notification_if_missing(
                    db,
                    restaurant.id,
                    f"order:cancelled:{order.id}",
                    "order_cancelled",
                    "Order cancelled",
                    f"Order #{order.id} was cancelled.",
                )
            else:
                _create_notification_if_missing(
                    db,
                    restaurant.id,
                    f"order:new:{order.id}",
                    "new_order",
                    "New order received",
                    f"Order #{order.id} is awaiting action.",
                )

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    one_hour_from_now = now + timedelta(hours=1)
    surplus_items = (
        db.query(Surplus)
        .filter(
            Surplus.restaurant_id == restaurant.id,
            Surplus.is_paused.is_(False),
            Surplus.quantity_available > 0,
        )
        .all()
    )

    for item in surplus_items:
        if item.expires_at is None:
            continue

        expires_at = _as_naive_utc(item.expires_at)
        if (
            restaurant.low_stock_alerts
            and 0 < item.quantity_available <= 3
            and not is_expired(item.expires_at, now=now)
        ):
            _create_notification_if_missing(
                db,
                restaurant.id,
                f"surplus:low-stock:{item.id}",
                "low_stock",
                "Low stock",
                f"{item.item} has only {item.quantity_available} left.",
            )

        if (
            restaurant.expiry_alerts
            and now < expires_at <= one_hour_from_now
            and not is_expired(item.expires_at, now=now)
        ):
            _create_notification_if_missing(
                db,
                restaurant.id,
                f"surplus:expiring:{item.id}",
                "expiring_deal",
                "Deal expiring soon",
                f"{item.item} expires within the next hour.",
            )


@router.get("/profile")
def get_restaurant_profile(
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    return serialize_restaurant_profile(restaurant)


@router.put("/profile")
def update_restaurant_profile(
    payload: RestaurantProfileUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide at least one profile field to update.",
        )

    update_fields = {
        "restaurant_name": "name",
        "owner_name": "owner_name",
        "email": "email",
        "place": "place",
        "city": "city",
        "latitude": "latitude",
        "longitude": "longitude",
        "delivery_radius": "delivery_radius_km",
        "opening_hours": "opening_hours",
    }

    for field, column in update_fields.items():
        if field not in changes:
            continue
        value = changes[field]
        if value is None and field not in {
            "latitude",
            "longitude",
            "delivery_radius",
        }:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )
        setattr(restaurant, column, value)

    if "email" in changes:
        existing = (
            db.query(Restaurant.id)
            .filter(
                Restaurant.email == restaurant.email,
                Restaurant.id != restaurant.id,
            )
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That email address is already in use.",
            )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if "email" in changes:
            duplicate = (
                db.query(Restaurant.id)
                .filter(
                    Restaurant.email == changes["email"],
                    Restaurant.id != restaurant.id,
                )
                .first()
            )
            if duplicate:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="That email address is already in use.",
                )
        raise

    db.refresh(restaurant)
    return serialize_restaurant_profile(restaurant)


@router.get("/settings")
def get_restaurant_settings(
    restaurant: Restaurant = Depends(get_current_restaurant),
):
    return serialize_restaurant_settings(restaurant)


@router.patch("/settings")
def update_restaurant_settings(
    payload: RestaurantSettingsUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    changes = payload.model_dump(exclude_unset=True)
    if not changes or any(value is None for value in changes.values()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide at least one valid setting to update.",
        )

    for field, value in changes.items():
        setattr(restaurant, field, value)

    db.commit()
    db.refresh(restaurant)
    return serialize_restaurant_settings(restaurant)


@router.put("/settings/password")
def update_restaurant_password(
    payload: RestaurantPasswordUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    if not verify_password(
        payload.current_password,
        restaurant.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password.",
        )

    if len(payload.new_password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be no more than 72 bytes.",
        )

    restaurant.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}


@router.get("/notifications")
def get_restaurant_notifications(
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    _sync_restaurant_notifications(db, restaurant)
    items = (
        db.query(RestaurantNotification)
        .filter(RestaurantNotification.restaurant_id == restaurant.id)
        .order_by(
            RestaurantNotification.created_at.desc(),
            RestaurantNotification.id.desc(),
        )
        .limit(100)
        .all()
    )
    unread_count = (
        db.query(RestaurantNotification.id)
        .filter(
            RestaurantNotification.restaurant_id == restaurant.id,
            RestaurantNotification.is_read.is_(False),
        )
        .count()
    )
    return {
        "items": [serialize_notification(item) for item in items],
        "unread_count": unread_count,
    }


@router.patch("/notifications/{notification_id}")
def update_restaurant_notification(
    notification_id: int,
    payload: NotificationReadUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    notification = (
        db.query(RestaurantNotification)
        .filter(
            RestaurantNotification.id == notification_id,
            RestaurantNotification.restaurant_id == restaurant.id,
        )
        .first()
    )
    if notification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )

    notification.is_read = payload.is_read
    db.commit()
    db.refresh(notification)
    return serialize_notification(notification)


@router.post("/notifications/read-all")
def mark_restaurant_notifications_read(
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    (
        db.query(RestaurantNotification)
        .filter(
            RestaurantNotification.restaurant_id == restaurant.id,
            RestaurantNotification.is_read.is_(False),
        )
        .update(
            {RestaurantNotification.is_read: True},
            synchronize_session=False,
        )
    )
    db.commit()
    return {"unread_count": 0}
