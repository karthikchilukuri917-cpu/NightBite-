from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import razorpay

from app.core.config import RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
from app.db.deps import get_db
from app.db.models import Customer, CustomerAddress, Order, Surplus
from app.services.auth_dependency import get_current_customer
from app.services.checkout_service import calculate_checkout
from app.services.order_service import create_orders, get_customer_orders


router = APIRouter(tags=["Orders"])

razorpay_client = razorpay.Client(
    auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
)


class OrderItemRequest(BaseModel):
    surplus_id: int
    quantity: int = Field(gt=0)


class CreateOrderRequest(BaseModel):
    items: list[OrderItemRequest]
    payment_method: str
    delivery_address_id: int
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    razorpay_signature: str | None = None


def serialize_order(order):
    """Serialize one Order with its related OrderItems."""
    return {
        "id": order.id,
        "customer_id": order.customer_id,
        "delivery_address_id": order.delivery_address_id,
        "delivery_recipient_name": order.delivery_recipient_name,
        "delivery_mobile": order.delivery_mobile,
        "delivery_address": order.delivery_address,
        "delivery_postal_code": order.delivery_postal_code,
        "restaurant_id": order.restaurant_id,
        "restaurant_name": (
            order.restaurant.name
            if order.restaurant
            else f"Restaurant #{order.restaurant_id}"
        ),
        "subtotal": order.subtotal,
        "tax": order.tax,
        "delivery_fee": order.delivery_fee,
        "night_fee": order.night_fee,
        "total_price": order.total_price,
        "status": order.status,
        "payment_method": order.payment_method,
        "razorpay_order_id": order.razorpay_order_id,
        "razorpay_payment_id": order.razorpay_payment_id,
        "created_at": order.created_at,
        "items": [
            {
                "id": item.id,
                "surplus_id": item.surplus_id,
                "restaurant_id": item.restaurant_id,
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


def _verify_razorpay_payment(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    expected_amount_paise: int,
) -> None:
    """Verify payment signature, association, status, amount, and currency."""

    # 1. Verify the payment signature.
    try:
        razorpay_client.utility.verify_payment_signature(
            {
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            }
        )
    except razorpay.errors.SignatureVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay payment signature verification failed",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to verify Razorpay payment signature",
        ) from exc

    # 2. Fetch the Razorpay order and payment from Razorpay.
    try:
        razorpay_order = razorpay_client.order.fetch(razorpay_order_id)
        payment = razorpay_client.payment.fetch(razorpay_payment_id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to retrieve order/payment details from Razorpay",
        ) from exc

    # 3. Verify the Razorpay order amount.
    try:
        razorpay_order_amount = int(razorpay_order.get("amount"))
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay returned an invalid order amount",
        )

    if (
        razorpay_order.get("currency") != "INR"
        or razorpay_order_amount != expected_amount_paise
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay order amount or currency does not match the checkout total",
        )

    # 4. Verify the payment currency.
    if payment.get("currency") != "INR":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only INR payments are supported",
        )

    # 5. Verify that the payment belongs to the supplied Razorpay order.
    if payment.get("order_id") != razorpay_order_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment does not belong to the supplied Razorpay order",
        )

    # 6. Only captured payments can produce PAID orders.
    if payment.get("status") != "captured":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment has not been captured",
        )

    # 7. Verify the captured payment amount.
    try:
        paid_amount = int(payment.get("amount"))
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay returned an invalid payment amount",
        )

    if paid_amount != expected_amount_paise:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment amount does not match the current checkout total",
        )


@router.post("/orders")
def place_orders(
    data: CreateOrderRequest,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    """Create one order for an authenticated customer's cart."""

    customer_id = customer.id
    delivery_address = (
        db.query(CustomerAddress)
        .filter(
            CustomerAddress.id == data.delivery_address_id,
            CustomerAddress.customer_id == customer_id,
        )
        .first()
    )
    if delivery_address is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Delivery address not found or does not belong to you",
        )

    payment_method = data.payment_method.strip().upper()

    if payment_method not in {"COD", "RAZORPAY"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payment method",
        )

    if not data.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cart is empty",
        )

    cart_items = [
        item.model_dump()
        for item in data.items
    ]

    # COD must not contain Razorpay payment details.
    if payment_method == "COD":
        if (
            data.razorpay_order_id
            or data.razorpay_payment_id
            or data.razorpay_signature
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Razorpay details are not allowed for COD",
            )

    else:
        # Razorpay requires all three payment details.
        if not all(
            (
                data.razorpay_order_id,
                data.razorpay_payment_id,
                data.razorpay_signature,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Razorpay order ID, payment ID, and signature are required",
            )

        # Reject payment IDs that have already been used.
        existing_payment_order = (
            db.query(Order)
            .filter(
                Order.razorpay_payment_id == data.razorpay_payment_id
            )
            .first()
        )

        if existing_payment_order is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Razorpay payment has already been used for an order",
            )

        # Calculate the expected total on the backend.
        # Never trust prices or totals supplied by the frontend.
        try:
            checkout = calculate_checkout(
                cart_items=cart_items,
                db=db,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc

        expected_amount_paise = int(
            round(checkout["total"] * 100)
        )

        # Verify the Razorpay payment against the calculated total.
        _verify_razorpay_payment(
            razorpay_order_id=data.razorpay_order_id,
            razorpay_payment_id=data.razorpay_payment_id,
            razorpay_signature=data.razorpay_signature,
            expected_amount_paise=expected_amount_paise,
        )

    # Create the database order only after payment validation.
    try:
        order = create_orders(
            db=db,
            customer_id=customer_id,
            items=cart_items,
            payment_method=payment_method,
            razorpay_order_id=data.razorpay_order_id,
            razorpay_payment_id=data.razorpay_payment_id,
            delivery_address=delivery_address,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return {
        "message": "Order placed successfully",
        "order": serialize_order(order),
    }


@router.get("/orders/my")
def my_orders(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    """Return orders belonging to the authenticated customer."""

    orders = get_customer_orders(
        db=db,
        customer_id=customer.id,
    )

    return [
        serialize_order(order)
        for order in orders
    ]


@router.get("/orders/{order_id}")
def get_order_details(
    order_id: int,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    """Return one order belonging to the authenticated customer."""
    order = (
        db.query(Order)
        .filter(
            Order.id == order_id,
            Order.customer_id == customer.id,
        )
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )

    return serialize_order(order)