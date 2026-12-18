from datetime import datetime, timedelta

import pytz
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Order, Restaurant, RestaurantNotification, Surplus
from app.services.auth_dependency import get_current_restaurant


router = APIRouter(
    prefix="/restaurant",
    tags=["Restaurant Dashboard"],
)


class OrderStatusUpdate(BaseModel):
    status: str


IST = pytz.timezone("Asia/Kolkata")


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


def serialize_deal(deal: Surplus, now_utc: datetime) -> dict | None:
    """Serialize a surplus listing using its actual stored expiry timestamp."""
    expires_at = deal.expires_at

    # Support older records that may not have expires_at populated.
    if expires_at is None:
        start_time = deal.listed_at or deal.created_at

        if start_time is None or not deal.expires_in_minutes:
            return None

        expires_at = start_time + timedelta(
            minutes=deal.expires_in_minutes
        )

    remaining_seconds = max(
        int((expires_at - now_utc).total_seconds()),
        0,
    )

    return {
        "id": deal.id,
        "item": deal.item,
        "original_price": float(deal.original_price or 0),
        "discount_percentage": float(deal.discount_percentage or 0),
        "discount_price": float(deal.discount_price or 0),
        "quantity_available": deal.quantity_available,
        "is_paused": deal.is_paused,
        "expires_in_minutes": deal.expires_in_minutes,
        "expires_at": expires_at.isoformat() + "Z",
        "remaining_seconds": remaining_seconds,
        "created_at": (
            deal.created_at.isoformat() + "Z"
            if deal.created_at
            else None
        ),
    }


@router.get("/dashboard")
def restaurant_dashboard(
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    today_start, tomorrow_start = get_today_range()

    now_utc = datetime.utcnow()
    raw_deals = (
        db.query(Surplus)
        .filter(
            Surplus.restaurant_id == restaurant.id,
            Surplus.quantity_available > 0,
        )
        .order_by(Surplus.created_at.desc())
        .all()
    )

    deals = []
    for deal in raw_deals:
        serialized = serialize_deal(deal, now_utc)

        if serialized and serialized["remaining_seconds"] > 0:
            deals.append(serialized)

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
            if (
                order.status
                and order.status.upper() != "CANCELLED"
                and (
                    (
                        (order.payment_method or "").upper() == "RAZORPAY"
                        and bool(order.razorpay_payment_id)
                    )
                    or (
                        (order.payment_method or "").upper() == "COD"
                        and order.status.upper() == "DELIVERED"
                    )
                )
            )
        ),
        2,
    )

    meals_rescued = sum(
        int(item.quantity or 0)
        for order in today_orders
        if order.status.upper() != "CANCELLED"
        for item in order.items
    )

    orders = [
        {
            "id": order.id,
            "customer_id": order.customer_id,
            "customer": {
                "name": (
                    order.customer.name
                    if order.customer
                    else "Unknown Customer"
                ),
                "email": (
                    order.customer.email
                    if order.customer
                    else None
                ),
                "mobile": (
                    order.customer.mobile
                    if order.customer
                    else None
                ),
                "address": (
                    order.customer.address
                    if order.customer
                    else None
                ),
            },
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
                    "item_name": (
                        item.surplus.item
                        if item.surplus
                        else f"Surplus Item #{item.surplus_id}"
                    ),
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
            "active_deals": sum(
                not deal["is_paused"]
                for deal in deals
            ),
            "today_orders": len(today_orders),
            "pending_orders": len(pending_orders),
            "today_earnings": today_earnings,
            "meals_rescued": meals_rescued,
        },
        "orders": orders,
        "deals": deals,
    }


@router.get("/orders")
def restaurant_order_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: str | None = Query(None, max_length=30),
    status: str | None = Query(None),
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    restaurant_query = db.query(Order).filter(
        Order.restaurant_id == restaurant.id
    )

    status_rows = (
        restaurant_query
        .with_entities(
            Order.status,
            func.count(Order.id),
        )
        .group_by(Order.status)
        .all()
    )
    raw_counts = {
        (order_status or "").upper(): count
        for order_status, count in status_rows
    }
    status_counts = {
        "all": sum(raw_counts.values()),
        "pending": (
            raw_counts.get("PLACED", 0)
            + raw_counts.get("PAID", 0)
        ),
        "preparing": (
            raw_counts.get("ACCEPTED", 0)
            + raw_counts.get("PREPARING", 0)
        ),
        "out_for_delivery": raw_counts.get("OUT_FOR_DELIVERY", 0),
        "delivered": raw_counts.get("DELIVERED", 0),
        "cancelled": raw_counts.get("CANCELLED", 0),
    }

    base_query = restaurant_query

    # Search by order ID across the entire restaurant history.
    if search and search.strip():
        search_value = search.strip()

        if not search_value.isdigit():
            return {
                "total": 0,
                "skip": skip,
                "limit": limit,
                "has_more": False,
                "orders": [],
                "status_counts": status_counts,
            }

        base_query = base_query.filter(
            Order.id == int(search_value)
        )

    # Filter by order status.
    if status:
        normalized_status = status.strip().upper()
        if normalized_status == "PENDING":
            base_query = base_query.filter(
                Order.status.in_(("PLACED", "PAID"))
            )
        elif normalized_status == "PREPARING_GROUP":
            base_query = base_query.filter(
                Order.status.in_(("ACCEPTED", "PREPARING"))
            )
        elif normalized_status != "ALL":
            base_query = base_query.filter(
                Order.status == normalized_status
            )

    total = base_query.count()
    history_orders = (
        base_query
        .order_by(Order.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    orders = [
        {
            "id": order.id,
            "customer_id": order.customer_id,
            "customer": {
                "name": (
                    order.customer.name
                    if order.customer
                    else "Unknown Customer"
                ),
                "email": (
                    order.customer.email
                    if order.customer
                    else None
                ),
                "mobile": (
                    order.customer.mobile
                    if order.customer
                    else None
                ),
                "address": (
                    order.customer.address
                    if order.customer
                    else None
                ),
            },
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
                    "item_name": (
                        item.surplus.item
                        if item.surplus
                        else f"Surplus Item #{item.surplus_id}"
                    ),
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "subtotal": item.subtotal,
                }
                for item in order.items
            ],
        }
        for order in history_orders
    ]

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "has_more": skip + len(orders) < total,
        "orders": orders,
        "status_counts": status_counts,
    }


@router.get("/analytics/revenue")
def restaurant_revenue_analytics(
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    now = datetime.now(IST)
    today_start = now.replace(
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )
    tomorrow_start = today_start + timedelta(days=1)
    week_start = today_start - timedelta(days=6)
    month_start = today_start.replace(day=1)

    today_utc = today_start.astimezone(pytz.UTC).replace(tzinfo=None)
    tomorrow_utc = tomorrow_start.astimezone(pytz.UTC).replace(tzinfo=None)
    week_utc = week_start.astimezone(pytz.UTC).replace(tzinfo=None)
    month_utc = month_start.astimezone(pytz.UTC).replace(tzinfo=None)

    revenue_query = db.query(Order).filter(
        Order.restaurant_id == restaurant.id,
        func.upper(Order.status) != "CANCELLED",
        or_(
            and_(
                func.upper(Order.payment_method) == "RAZORPAY",
                Order.razorpay_payment_id.isnot(None),
                Order.razorpay_payment_id != "",
            ),
            and_(
                func.upper(Order.payment_method) == "COD",
                func.upper(Order.status) == "DELIVERED",
            ),
        ),
    )

    def revenue_summary(start_utc=None, end_utc=None):
        query = revenue_query
        if start_utc is not None:
            query = query.filter(Order.created_at >= start_utc)
        if end_utc is not None:
            query = query.filter(Order.created_at < end_utc)

        total, order_count = (
            query
            .with_entities(
                func.coalesce(func.sum(Order.total_price), 0),
                func.count(Order.id),
            )
            .one()
        )

        return round(float(total or 0), 2), order_count

    total_revenue, total_orders = revenue_summary()
    today_revenue, _ = revenue_summary(today_utc, tomorrow_utc)
    week_revenue, _ = revenue_summary(week_utc, tomorrow_utc)
    month_revenue, _ = revenue_summary(month_utc, tomorrow_utc)

    trend = []
    for day_offset in range(7):
        day_start = week_start + timedelta(days=day_offset)
        day_end = day_start + timedelta(days=1)
        day_start_utc = day_start.astimezone(pytz.UTC).replace(tzinfo=None)
        day_end_utc = day_end.astimezone(pytz.UTC).replace(tzinfo=None)
        day_revenue, day_orders = revenue_summary(
            day_start_utc,
            day_end_utc,
        )
        trend.append({
            "date": day_start.date().isoformat(),
            "revenue": day_revenue,
            "orders": day_orders,
        })

    return {
        "total_revenue": total_revenue,
        "today_revenue": today_revenue,
        "week_revenue": week_revenue,
        "month_revenue": month_revenue,
        "average_order_value": (
            round(total_revenue / total_orders, 2)
            if total_orders
            else 0
        ),
        "total_paid_orders": total_orders,
        "trend": trend,
    }


@router.patch("/orders/{order_id}/status")
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .filter(
            Order.id == order_id,
            Order.restaurant_id == restaurant.id,
        )
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found.",
        )

    current_status = (order.status or "").upper()
    new_status = data.status.strip().upper()
    allowed_transitions = {
        "PLACED": {"ACCEPTED", "CANCELLED"},
        "PAID": {"ACCEPTED", "CANCELLED"},
        "ACCEPTED": {"PREPARING", "CANCELLED"},
        "PREPARING": {"OUT_FOR_DELIVERY", "CANCELLED"},
        "OUT_FOR_DELIVERY": {"DELIVERED"},
        "DELIVERED": set(),
        "CANCELLED": set(),
    }

    if new_status not in allowed_transitions.get(current_status, set()):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change order status from {current_status or 'UNKNOWN'} "
                f"to {new_status or 'EMPTY'}."
            ),
        )

    try:
        order.status = new_status
        if new_status == "CANCELLED" and restaurant.new_order_alerts:
            db.add(
                RestaurantNotification(
                    restaurant_id=restaurant.id,
                    source_key=f"order:cancelled:{order.id}",
                    type="order_cancelled",
                    title="Order cancelled",
                    message=f"Order #{order.id} was cancelled.",
                )
            )
        db.commit()
        db.refresh(order)
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update order status.",
        ) from exc

    return {
        "message": "Order status updated successfully.",
        "order_id": order.id,
        "status": order.status,
    }
