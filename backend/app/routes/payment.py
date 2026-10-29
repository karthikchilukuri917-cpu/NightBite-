import os
import uuid

import razorpay
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
from app.db.deps import get_db
from app.services.checkout_service import calculate_checkout
from app.services.jwt_service import decode_access_token
from app.services.order_service import create_orders


router = APIRouter(prefix="/payment", tags=["Payment"])
security = HTTPBearer()

client = razorpay.Client(
    auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
)


class PaymentItem(BaseModel):
    surplus_id: int
    quantity: int = Field(gt=0)


class CreatePaymentOrderRequest(BaseModel):
    items: list[PaymentItem]


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class TestPaymentRequest(BaseModel):
    items: list[PaymentItem]


def is_payment_test_mode_enabled() -> bool:
    return os.getenv("PAYMENT_TEST_MODE", "false").strip().lower() == "true"


def get_customer_id_from_token(token: str) -> int:
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

    customer_id = payload.get("sub")
    try:
        customer_id = int(customer_id)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid customer identity",
        )

    return customer_id


@router.get("/test")
def test_payment():
    return {"message": "Payment route working"}


@router.post("/create-order")
def create_payment_order(
    data: CreatePaymentOrderRequest,
    db: Session = Depends(get_db),
):
    """
    Create a Razorpay order using the server-calculated checkout total.
    The client must never submit a trusted price.
    """
    if not data.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    cart_items = [item.model_dump() for item in data.items]

    try:
        checkout = calculate_checkout(cart_items=cart_items, db=db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    amount_paise = int(round(checkout["total"] * 100))

    try:
        razorpay_order = client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "payment_capture": 1,
            }
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to create payment order with Razorpay",
        ) from exc

    return {
        "order_id": razorpay_order["id"],
        "amount": amount_paise,
        "currency": "INR",
        "key": RAZORPAY_KEY_ID,
        "checkout": checkout,
    }


@router.post("/verify")
def verify_payment(
    data: VerifyPaymentRequest,
):
    """
    Verify the Razorpay signature and confirm the payment is captured.

    This endpoint verifies a payment only. It does not create a NightBite
    database order because the request does not contain a customer/cart
    reference tied to the Razorpay order. That association must be persisted
    when /create-order is called before order creation can safely be added.
    """
    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": data.razorpay_order_id,
                "razorpay_payment_id": data.razorpay_payment_id,
                "razorpay_signature": data.razorpay_signature,
            }
        )
    except razorpay.errors.SignatureVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment verification failed",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to verify payment signature",
        ) from exc

    try:
        payment = client.payment.fetch(data.razorpay_payment_id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to retrieve payment status from Razorpay",
        ) from exc

    if payment.get("order_id") != data.razorpay_order_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment does not belong to the supplied Razorpay order",
        )

    if payment.get("status") != "captured":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment has not been captured",
        )

    return {
        "verified": True,
        "payment_status": payment.get("status"),
        "message": "Razorpay payment verified and captured",
        "razorpay_order_id": data.razorpay_order_id,
        "razorpay_payment_id": data.razorpay_payment_id,
    }


@router.post("/test-success")
def simulate_successful_payment(
    data: TestPaymentRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    """Development-only simulated payment. No real money is charged."""
    if not is_payment_test_mode_enabled():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment test mode is disabled",
        )

    customer_id = get_customer_id_from_token(credentials.credentials)

    if not data.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    cart_items = [item.model_dump() for item in data.items]

    try:
        checkout = calculate_checkout(cart_items=cart_items, db=db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    test_id = uuid.uuid4().hex[:16]
    test_razorpay_order_id = f"test_rzp_order_{test_id}"
    test_razorpay_payment_id = f"test_rzp_payment_{test_id}"

    try:
        order = create_orders(
            db=db,
            customer_id=customer_id,
            items=cart_items,
            payment_method="RAZORPAY",
            razorpay_order_id=test_razorpay_order_id,
            razorpay_payment_id=test_razorpay_payment_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "message": "TEST PAYMENT SUCCESSFUL - NO REAL MONEY WAS CHARGED",
        "test_mode": True,
        "payment_status": "PAID",
        "razorpay_order_id": test_razorpay_order_id,
        "razorpay_payment_id": test_razorpay_payment_id,
        "checkout": checkout,
        "order": {
            "id": order.id,
            "customer_id": order.customer_id,
            "restaurant_id": order.restaurant_id,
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
                    "id": order_item.id,
                    "surplus_id": order_item.surplus_id,
                    "restaurant_id": order_item.restaurant_id,
                    "quantity": order_item.quantity,
                    "unit_price": order_item.unit_price,
                    "subtotal": order_item.subtotal,
                }
                for order_item in order.items
            ],
        },
    }
