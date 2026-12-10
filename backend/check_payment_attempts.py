from app.db.database import SessionLocal
from app.db.models import PaymentAttempt

db = SessionLocal()

try:
    attempts = (
        db.query(PaymentAttempt)
        .order_by(PaymentAttempt.id.desc())
        .all()
    )

    if not attempts:
        print("No payment attempts found.")
    else:
        for attempt in attempts:
            print("\n------------------------------")
            print("ID:", attempt.id)
            print("Customer ID:", attempt.customer_id)
            print("Razorpay Order ID:", attempt.razorpay_order_id)
            print("Amount:", attempt.amount, "paise")
            print("Cart Items:", attempt.cart_items)
            print("Status:", attempt.status)
            print("Created At:", attempt.created_at)

finally:
    db.close()