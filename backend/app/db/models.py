from datetime import datetime

from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    JSON,
    Boolean,
)
from sqlalchemy.orm import relationship

from app.db.database import Base


# =========================================================
# RESTAURANT
# =========================================================

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    owner_name = Column(
        String,
        nullable=False,
    )

    name = Column(
        String,
        nullable=False,
    )

    place = Column(
        String,
        nullable=False,
    )

    city = Column(
        String,
        nullable=False,
    )

    email = Column(
        String,
        unique=True,
        index=True,
        nullable=False,
    )

    hashed_password = Column(
        String,
        nullable=False,
    )

    fssai_number = Column(
        String,
        nullable=False,
    )

    is_verified = Column(
        Integer,
        default=0,
        nullable=False,
    )

    latitude = Column(
        Float,
        nullable=True,
    )

    longitude = Column(
        Float,
        nullable=True,
    )

    delivery_radius_km = Column(
        Float,
        nullable=True,
    )

    serving_model = Column(
        String,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )

    surplus_items = relationship(
        "Surplus",
        back_populates="restaurant",
    )

    orders = relationship(
        "Order",
        back_populates="restaurant",
    )


# =========================================================
# CUSTOMER
# =========================================================

class Customer(Base):
    __tablename__ = "customers"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    name = Column(
        String,
        nullable=False,
    )

    mobile = Column(
        String,
        nullable=True,
    )

    address = Column(
        String,
        nullable=True,
    )

    latitude = Column(
        Float,
        nullable=True,
    )

    longitude = Column(
        Float,
        nullable=True,
    )

    email = Column(
        String,
        unique=True,
        index=True,
        nullable=False,
    )

    hashed_password = Column(
        String,
        nullable=False,
    )

    user_type = Column(
        String,
        nullable=False,
    )

    student_id = Column(
        String,
        nullable=True,
    )

    college_name = Column(
        String,
        nullable=True,
    )

    employee_id = Column(
        String,
        nullable=True,
    )

    company_name = Column(
        String,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )

    orders = relationship(
        "Order",
        back_populates="customer",
    )

    addresses = relationship(
        "CustomerAddress",
        back_populates="customer",
        cascade="all, delete-orphan",
    )


# =========================================================
# CUSTOMER ADDRESSES
# =========================================================

class CustomerAddress(Base):
    __tablename__ = "customer_addresses"

    id = Column(Integer, primary_key=True, index=True)

    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    label = Column(String(50), nullable=False, default="Home")
    recipient_name = Column(String(150), nullable=False)
    mobile = Column(String(30), nullable=False)
    house_number = Column(String(150), nullable=False)
    street = Column(String(255), nullable=False)
    landmark = Column(String(255), nullable=True)
    area = Column(String(150), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    postal_code = Column(String(15), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    customer = relationship(
        "Customer",
        back_populates="addresses",
    )


# =========================================================
# SURPLUS
# =========================================================

class Surplus(Base):
    __tablename__ = "surplus_items"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    restaurant_id = Column(
        Integer,
        ForeignKey("restaurants.id"),
        nullable=False,
    )

    item = Column(
        String,
        nullable=False,
    )

    original_price = Column(
        Float,
        nullable=False,
    )

    discount_percentage = Column(
        Float,
        nullable=False,
    )

    discount_price = Column(
        Float,
        nullable=False,
    )

    quantity_available = Column(
        Integer,
        nullable=False,
        default=0,
    )

    is_paused = Column(
        Boolean,
        default=False,
        nullable=False,
    )

    expires_in_minutes = Column(
        Integer,
        nullable=False,
    )

    listed_at = Column(
        DateTime,
        nullable=True,
    )

    expires_at = Column(
        DateTime,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )

    restaurant = relationship(
        "Restaurant",
        back_populates="surplus_items",
    )

    order_items = relationship(
        "OrderItem",
        back_populates="surplus",
    )


# =========================================================
# ORDER
# =========================================================

class Order(Base):
    __tablename__ = "orders"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False,
    )

    restaurant_id = Column(
        Integer,
        ForeignKey("restaurants.id"),
        nullable=False,
    )

    # -----------------------------------------------------
    # FINANCIAL SNAPSHOT
    # -----------------------------------------------------

    subtotal = Column(
        Float,
        nullable=False,
    )

    tax = Column(
        Float,
        nullable=False,
        default=0,
    )

    delivery_fee = Column(
        Float,
        nullable=False,
        default=0,
    )

    night_fee = Column(
        Float,
        nullable=False,
        default=0,
    )

    total_price = Column(
        Float,
        nullable=False,
    )

    # -----------------------------------------------------
    # ORDER STATUS
    # -----------------------------------------------------

    status = Column(
        String,
        default="PLACED",
        nullable=False,
    )

    payment_method = Column(
        String,
        nullable=False,
        default="COD",
    )

    razorpay_order_id = Column(
        String,
        nullable=True,
    )

    razorpay_payment_id = Column(
        String,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )

    # -----------------------------------------------------
    # RELATIONSHIPS
    # -----------------------------------------------------

    customer = relationship(
        "Customer",
        back_populates="orders",
    )

    restaurant = relationship(
        "Restaurant",
        back_populates="orders",
    )

    items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
    )


# =========================================================
# ORDER ITEM
# =========================================================

class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    order_id = Column(
        Integer,
        ForeignKey("orders.id"),
        nullable=False,
    )

    surplus_id = Column(
        Integer,
        ForeignKey("surplus_items.id"),
        nullable=False,
    )

    restaurant_id = Column(
        Integer,
        ForeignKey("restaurants.id"),
        nullable=False,
    )

    quantity = Column(
        Integer,
        nullable=False,
    )

    unit_price = Column(
        Float,
        nullable=False,
    )

    subtotal = Column(
        Float,
        nullable=False,
    )

    # -----------------------------------------------------
    # RELATIONSHIPS
    # -----------------------------------------------------

    order = relationship(
        "Order",
        back_populates="items",
    )

    surplus = relationship(
        "Surplus",
        back_populates="order_items",
    )

    restaurant = relationship(
        "Restaurant",
    )


# =========================================================
# PROMOTION
# =========================================================

class Promotion(Base):
    __tablename__ = "promotions"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    code = Column(
        String,
        unique=True,
        nullable=False,
    )

    discount_percent = Column(
        Float,
        nullable=False,
    )

    max_discount = Column(
        Float,
        nullable=True,
    )

    first_order_only = Column(
        Integer,
        default=0,
        nullable=False,
    )

    valid_from = Column(
        DateTime,
        nullable=True,
    )

    valid_to = Column(
        DateTime,
        nullable=True,
    )


# =========================================================
# PAYMENT ATTEMPT
# =========================================================

class PaymentAttempt(Base):
    __tablename__ = "payment_attempts"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False,
    )

    razorpay_order_id = Column(
        String,
        unique=True,
        nullable=False,
        index=True,
    )

    razorpay_payment_id = Column(
        String,
        unique=True,
        nullable=True,
    )

    amount = Column(
        Integer,
        nullable=False,
    )

    cart_items = Column(
        JSON,
        nullable=False,
    )

    status = Column(
        String,
        nullable=False,
        default="CREATED",
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )