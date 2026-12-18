from sqlalchemy.orm import Session

from app.db.models import Restaurant, Surplus
from app.services.surplus_service import get_discounted_price, is_expired


TAX_RATE = 0.05
DELIVERY_FEE = 30.0
NIGHT_FEE = 15.0


def calculate_checkout(
    cart_items: list[dict],
    db: Session,
):
    """
    Calculate a checkout preview using server-side dynamic pricing.

    This function does not reserve inventory. The order-creation
    transaction must lock rows and revalidate price, expiry, and stock.
    Frontend-supplied prices are ignored.
    """

    if not cart_items:
        raise ValueError("Cart is empty")

    # Normalize and aggregate repeated entries for the same surplus item.
    requested_quantities: dict[int, int] = {}

    for cart_item in cart_items:
        if not isinstance(cart_item, dict):
            raise ValueError("Invalid cart item")

        surplus_id = cart_item.get("surplus_id")
        quantity = cart_item.get("quantity")

        if surplus_id is None or quantity is None:
            raise ValueError("Cart item requires surplus_id and quantity")

        # Avoid accepting fractional values such as 1.5 as quantity.
        try:
            parsed_id = int(surplus_id)
            parsed_quantity = int(quantity)
        except (TypeError, ValueError, OverflowError):
            raise ValueError("Invalid surplus_id or quantity")

        if isinstance(quantity, float) and not quantity.is_integer():
            raise ValueError("Quantity must be a whole number")

        if isinstance(quantity, str):
            if not quantity.strip() or str(parsed_quantity) != quantity.strip():
                raise ValueError("Quantity must be a whole number")

        if parsed_id <= 0:
            raise ValueError("Invalid surplus_id")

        if parsed_quantity <= 0:
            raise ValueError("Quantity must be greater than zero")

        requested_quantities[parsed_id] = (
            requested_quantities.get(parsed_id, 0) + parsed_quantity
        )

    calculated_items = []
    subtotal = 0.0

    # Stable ordering makes the lookup sequence deterministic.
    for surplus_id in sorted(requested_quantities):
        quantity = requested_quantities[surplus_id]

        surplus = (
            db.query(Surplus)
            .filter(Surplus.id == surplus_id)
            .first()
        )

        if surplus is None:
            raise ValueError(f"Surplus item {surplus_id} not found")

        restaurant = (
            db.query(Restaurant)
            .filter(Restaurant.id == surplus.restaurant_id)
            .first()
        )
        if restaurant is None:
            raise ValueError("Restaurant not found")
        if not restaurant.accepting_orders:
            raise ValueError("This restaurant is not accepting orders")

        if surplus.is_paused:
            raise ValueError(f"{surplus.item} is paused and unavailable")

        if surplus.listed_at is None:
            raise ValueError(f"{surplus.item} has no listed time")

        if surplus.expires_at is None:
            raise ValueError(f"{surplus.item} has no expiry time")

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
        subtotal += item_subtotal

        calculated_items.append(
            {
                "surplus_id": surplus.id,
                "restaurant_id": surplus.restaurant_id,
                "item": surplus.item,
                "quantity": quantity,
                "original_price": round(float(surplus.original_price), 2),
                "discount_percentage": discount_percentage,
                "unit_price": unit_price,
                "subtotal": item_subtotal,
                "quantity_available": surplus.quantity_available,
                "expires_in_minutes": surplus.expires_in_minutes,
                "listed_at": surplus.listed_at,
                "expires_at": surplus.expires_at,
            }
        )

    subtotal = round(subtotal, 2)
    tax = round(subtotal * TAX_RATE, 2)
    total = round(subtotal + DELIVERY_FEE + NIGHT_FEE + tax, 2)

    return {
        "items": calculated_items,
        "subtotal": subtotal,
        "tax": tax,
        "delivery_fee": DELIVERY_FEE,
        "night_fee": NIGHT_FEE,
        "total": total,
    }
