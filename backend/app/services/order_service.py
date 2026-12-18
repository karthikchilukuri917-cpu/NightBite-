from sqlalchemy.orm import Session

from app.db.models import (
    Order,
    OrderItem,
    Restaurant,
    RestaurantNotification,
    Surplus,
)
from app.services.surplus_service import get_discounted_price, is_expired


TAX_RATE = 0.05
DELIVERY_FEE = 30.0
NIGHT_FEE = 15.0


def create_orders(
    db: Session,
    customer_id: int,
    items: list[dict],
    payment_method: str,
    razorpay_order_id: str | None = None,
    razorpay_payment_id: str | None = None,
    delivery_address=None,
):
    """
    Create one Order containing multiple OrderItems.

    Prices are recalculated server-side after locking the surplus rows.
    Stock changes and order records are committed in one transaction.
    """

    if not items:
        raise ValueError("Cart is empty")

    if payment_method not in {"COD", "RAZORPAY"}:
        raise ValueError("Invalid payment method")

    # Validate and normalize cart identifiers and quantities first.
    requested_quantities = {}
    for cart_item in items:
        surplus_id = cart_item.get("surplus_id")
        quantity = cart_item.get("quantity")

        try:
            surplus_id = int(surplus_id)
            quantity = int(quantity)
        except (TypeError, ValueError):
            raise ValueError("Invalid surplus_id or quantity")

        if quantity <= 0:
            raise ValueError("Quantity must be greater than zero")

        # Aggregate duplicate cart lines so stock is checked correctly.
        requested_quantities[surplus_id] = (
            requested_quantities.get(surplus_id, 0) + quantity
        )

    locked_items = []

    try:
        # Lock rows in a consistent ID order to reduce deadlock risk.
        for surplus_id in sorted(requested_quantities):
            quantity = requested_quantities[surplus_id]

            surplus = (
                db.query(Surplus)
                .filter(Surplus.id == surplus_id)
                .with_for_update()
                .first()
            )

            if surplus is None:
                raise ValueError(f"Surplus item {surplus_id} not found")

            if surplus.is_paused:
                raise ValueError(f"{surplus.item} is paused and unavailable")

            if surplus.listed_at is None or surplus.expires_at is None:
                raise ValueError(
                    f"{surplus.item} is missing listing or expiry timestamps"
                )

            if is_expired(surplus.expires_at):
                raise ValueError(f"{surplus.item} has expired")

            if surplus.quantity_available <= 0:
                raise ValueError(f"{surplus.item} is out of stock")

            if quantity > surplus.quantity_available:
                raise ValueError(
                    f"Only {surplus.quantity_available} of "
                    f"{surplus.item} available"
                )

            unit_price, discount_percentage = get_discounted_price(
                original_price=surplus.original_price,
                listed_at=surplus.listed_at,
                expires_at=surplus.expires_at,
            )

            item_subtotal = round(unit_price * quantity, 2)

            locked_items.append(
                {
                    "surplus": surplus,
                    "quantity": quantity,
                    "unit_price": unit_price,
                    "discount_percentage": discount_percentage,
                    "subtotal": item_subtotal,
                }
            )

        if not locked_items:
            raise ValueError("Cart is empty")

        restaurant_ids = {
            entry["surplus"].restaurant_id for entry in locked_items
        }
        if len(restaurant_ids) > 1:
            raise ValueError(
                "All items in one order must belong to the same restaurant"
            )

        # Compute all financial values from the same locked, current prices.
        subtotal = round(
            sum(entry["subtotal"] for entry in locked_items),
            2,
        )
        tax = round(subtotal * TAX_RATE, 2)
        total = round(subtotal + DELIVERY_FEE + NIGHT_FEE + tax, 2)
        restaurant_id = next(iter(restaurant_ids))
        restaurant = (
            db.query(Restaurant)
            .filter(Restaurant.id == restaurant_id)
            .with_for_update()
            .first()
        )
        if restaurant is None:
            raise ValueError("Restaurant not found")
        if not restaurant.accepting_orders:
            raise ValueError("This restaurant is not accepting orders")

        address_parts = []
        if delivery_address:
            address_parts = [
                delivery_address.house_number,
                delivery_address.street,
                delivery_address.landmark,
                delivery_address.area,
                delivery_address.city,
                delivery_address.state,
            ]
            formatted_address = ", ".join(
                str(part).strip()
                for part in address_parts
                if part and str(part).strip()
            )
            if delivery_address.postal_code:
                formatted_address += f" - {delivery_address.postal_code}"
        else:
            formatted_address = None

        order = Order(
            customer_id=customer_id,
            delivery_address_id=(
                delivery_address.id if delivery_address else None
            ),
            delivery_recipient_name=(
                delivery_address.recipient_name if delivery_address else None
            ),
            delivery_mobile=(
                delivery_address.mobile if delivery_address else None
            ),
            delivery_address=formatted_address,
            delivery_postal_code=(
                delivery_address.postal_code if delivery_address else None
            ),
            restaurant_id=restaurant_id,
            subtotal=subtotal,
            tax=tax,
            delivery_fee=DELIVERY_FEE,
            night_fee=NIGHT_FEE,
            total_price=total,
            status="PLACED" if payment_method == "COD" else "PAID",
            payment_method=payment_method,
            razorpay_order_id=razorpay_order_id,
            razorpay_payment_id=razorpay_payment_id,
        )

        db.add(order)
        db.flush()

        if restaurant.new_order_alerts:
            db.add(
                RestaurantNotification(
                    restaurant_id=restaurant.id,
                    source_key=f"order:new:{order.id}",
                    type="new_order",
                    title="New order received",
                    message=f"Order #{order.id} is awaiting action.",
                )
            )

        for entry in locked_items:
            surplus = entry["surplus"]
            quantity = entry["quantity"]

            db.add(
                OrderItem(
                    order_id=order.id,
                    surplus_id=surplus.id,
                    restaurant_id=surplus.restaurant_id,
                    quantity=quantity,
                    unit_price=entry["unit_price"],
                    subtotal=entry["subtotal"],
                )
            )

            surplus.quantity_available -= quantity

        db.commit()
        db.refresh(order)
        return order

    except Exception:
        db.rollback()
        raise


def get_customer_orders(
    db: Session,
    customer_id: int,
):
    """Return all orders belonging to a customer."""

    return (
        db.query(Order)
        .filter(Order.customer_id == customer_id)
        .order_by(Order.created_at.desc())
        .all()
    )
