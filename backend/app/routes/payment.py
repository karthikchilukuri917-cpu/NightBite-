import os
import uuid
from types import SimpleNamespace

import razorpay
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
from app.db.deps import get_db
from app.db.models import (
    Customer,
    CustomerAddress,
    PaymentAttempt,
    Order,
)
from app.services.auth_dependency import get_current_customer
from app.services.checkout_service import calculate_checkout
from app.services.order_service import create_orders


router = APIRouter(prefix="/payment", tags=["Payment"])

client = razorpay.Client(
    auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
)


class PaymentItem(BaseModel):
    surplus_id: int
    quantity: int = Field(gt=0)


class CreatePaymentOrderRequest(BaseModel):
    items: list[PaymentItem]
    delivery_address_id: int


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class TestPaymentRequest(BaseModel):
    items: list[PaymentItem]
    delivery_address_id: int


def is_payment_test_mode_enabled() -> bool:
    return (
        os.getenv("PAYMENT_TEST_MODE", "false").strip().lower()
        == "true"
    )


@router.get("/test")
def test_payment():
    return {"message": "Payment route working"}


# ------------------------------------------
# CREATE RAZORPAY ORDER - CUSTOMER ONLY
# ------------------------------------------

@router.post("/create-order")
def create_payment_order(
    data: CreatePaymentOrderRequest,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    if not data.items:
        raise HTTPException(
            status_code=400,
            detail="Cart is empty",
        )

    delivery_address = (
        db.query(CustomerAddress)
        .filter(
            CustomerAddress.id == data.delivery_address_id,
            CustomerAddress.customer_id == customer.id,
        )
        .first()
    )
    if delivery_address is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery address not found or does not belong to you",
        )

    cart_items = [
        item.model_dump()
        for item in data.items
    ]

    try:
        checkout = calculate_checkout(
            cart_items=cart_items,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    amount_paise = int(round(checkout["total"] * 100))

    try:
        razorpay_order = client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "payment_capture": 1,
        })

        payment_attempt = PaymentAttempt(
            customer_id=customer.id,
            delivery_address_id=delivery_address.id,
            delivery_address_snapshot={
                "id": delivery_address.id,
                "recipient_name": delivery_address.recipient_name,
                "mobile": delivery_address.mobile,
                "house_number": delivery_address.house_number,
                "street": delivery_address.street,
                "landmark": delivery_address.landmark,
                "area": delivery_address.area,
                "city": delivery_address.city,
                "state": delivery_address.state,
                "postal_code": delivery_address.postal_code,
            },
            razorpay_order_id=razorpay_order["id"],
            amount=amount_paise,
            cart_items=cart_items,
            status="CREATED",
        )

        db.add(payment_attempt)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=502,
            detail="Unable to create and save payment order",
        ) from exc

    return {
        "order_id": razorpay_order["id"],
        "amount": amount_paise,
        "currency": "INR",
        "key": RAZORPAY_KEY_ID,
        "checkout": checkout,
    }


# ------------------------------------------
# VERIFY RAZORPAY PAYMENT
# ------------------------------------------

@router.post("/verify")
def verify_payment(
    data: VerifyPaymentRequest,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    # 1. Find the payment attempt
    attempt = (
        db.query(PaymentAttempt)
        .filter(
            PaymentAttempt.razorpay_order_id
            == data.razorpay_order_id
        )
        .with_for_update()
        .first()
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Payment attempt not found",
        )

    # 2. Verify customer ownership
    if attempt.customer_id != customer.id:
        raise HTTPException(
            status_code=403,
            detail="This payment does not belong to you",
        )

    # 3. Prevent duplicate order creation
    if attempt.status == "PAID":
        existing_order = (
            db.query(Order)
            .filter(
                Order.razorpay_order_id
                == data.razorpay_order_id
            )
            .first()
        )

        if existing_order:
            return {
                "verified": True,
                "message": "Payment already verified and order created",
                "order_id": existing_order.id,
                "payment_status": "PAID",
            }

        raise HTTPException(
            status_code=409,
            detail="Payment is marked paid but its order is missing",
        )

    if attempt.status != "CREATED":
        raise HTTPException(
            status_code=400,
            detail="Payment attempt is not valid for verification",
        )

    if not attempt.delivery_address_snapshot:
        raise HTTPException(
            status_code=400,
            detail="Payment attempt has no saved delivery address",
        )
    delivery_address = SimpleNamespace(
        **attempt.delivery_address_snapshot
    )

    # 4. Verify Razorpay signature
    try:
        client.utility.verify_payment_signature({
            "razorpay_order_id": data.razorpay_order_id,
            "razorpay_payment_id": data.razorpay_payment_id,
            "razorpay_signature": data.razorpay_signature,
        })

    except razorpay.errors.SignatureVerificationError as exc:
        raise HTTPException(
            status_code=400,
            detail="Payment verification failed",
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to verify payment signature",
        ) from exc

    # 5. Fetch payment details from Razorpay
    try:
        payment = client.payment.fetch(
            data.razorpay_payment_id
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve payment status",
        ) from exc

    if payment.get("order_id") != data.razorpay_order_id:
        raise HTTPException(
            status_code=400,
            detail="Payment does not belong to this Razorpay order",
        )

    if payment.get("status") != "captured":
        raise HTTPException(
            status_code=400,
            detail="Payment has not been captured",
        )

    # 6. Verify actual payment amount
    if int(payment.get("amount", 0)) != attempt.amount:
        raise HTTPException(
            status_code=400,
            detail="Payment amount does not match checkout amount",
        )

    # 7. Create NightBite database order
    try:
        order = create_orders(
            db=db,
            customer_id=customer.id,
            items=attempt.cart_items,
            payment_method="RAZORPAY",
            razorpay_order_id=data.razorpay_order_id,
            razorpay_payment_id=data.razorpay_payment_id,
            delivery_address=delivery_address,
        )

        # 8. Mark payment attempt as paid
        attempt.status = "PAID"
        attempt.razorpay_payment_id = data.razorpay_payment_id

        db.commit()
        db.refresh(order)

    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create order after payment",
        ) from exc

    return {
        "verified": True,
        "payment_status": "PAID",
        "message": "Payment verified and NightBite order created successfully",
        "razorpay_order_id": data.razorpay_order_id,
        "razorpay_payment_id": data.razorpay_payment_id,
        "order_id": order.id,
        "total_price": order.total_price,
    }


# ------------------------------------------
# TEST PAYMENT - CUSTOMER ONLY
# ------------------------------------------

@router.post("/test-success")
def simulate_successful_payment(
    data: TestPaymentRequest,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    """
    Development-only simulated payment.
    No real money is charged.
    Only authenticated customers can use this endpoint.
    """

    if not is_payment_test_mode_enabled():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment test mode is disabled",
        )

    if not data.items:
        raise HTTPException(
            status_code=400,
            detail="Cart is empty",
        )

    delivery_address = (
        db.query(CustomerAddress)
        .filter(
            CustomerAddress.id == data.delivery_address_id,
            CustomerAddress.customer_id == customer.id,
        )
        .first()
    )
    if delivery_address is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery address not found or does not belong to you",
        )

    cart_items = [
        item.model_dump()
        for item in data.items
    ]

    try:
        checkout = calculate_checkout(
            cart_items=cart_items,
            db=db,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    test_id = uuid.uuid4().hex[:16]

    test_razorpay_order_id = (
        f"test_rzp_order_{test_id}"
    )

    test_razorpay_payment_id = (
        f"test_rzp_payment_{test_id}"
    )

    try:
        order = create_orders(
            db=db,
            customer_id=customer.id,
            items=cart_items,
            payment_method="RAZORPAY",
            razorpay_order_id=test_razorpay_order_id,
            razorpay_payment_id=test_razorpay_payment_id,
            delivery_address=delivery_address,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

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
                    "id": item.id,
                    "surplus_id": item.surplus_id,
                    "restaurant_id": item.restaurant_id,
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "subtotal": item.subtotal,
                }
                for item in order.items
            ],
        },
    }