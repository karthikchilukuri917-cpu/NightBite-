from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Customer

from app.services.customer_service import (
    create_customer,
    authenticate_customer,
)

from app.services.jwt_service import create_access_token
from app.services.auth_dependency import get_current_customer


router = APIRouter(
    prefix="/customer",
    tags=["Customer Auth"],
)


# =========================================================
# REQUEST MODELS
# =========================================================

class CustomerRegister(BaseModel):
    name: str = Field(min_length=1)
    email: str = Field(min_length=3)
    password: str = Field(min_length=6)

    user_type: str

    student_id: str | None = None
    college_name: str | None = None

    employee_id: str | None = None
    company_name: str | None = None


class LoginRequest(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=1)


class CustomerProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=3, max_length=255)
    mobile: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=500)


# =========================================================
# PROFILE RESPONSE
# =========================================================

def profile_response(customer: Customer):
    return {
        "id": customer.id,
        "name": customer.name,
        "email": customer.email,
        "mobile": customer.mobile or "",
        "address": customer.address or "",
        "user_type": customer.user_type,
        "role": "customer",
    }


# =========================================================
# CUSTOMER REGISTRATION
# =========================================================

@router.post("/register")
def register_customer(data: CustomerRegister):

    customer = create_customer(data)

    if not customer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    token = create_access_token({
        "sub": str(customer.id),
        "role": "customer",
    })

    return {
        "message": "Customer registered successfully",
        "email": customer.email,
        "access_token": token,
        "token_type": "bearer",
    }


# =========================================================
# CUSTOMER LOGIN
# =========================================================

@router.post("/login")
def login_customer(data: LoginRequest):

    customer = authenticate_customer(
        data.email,
        data.password,
    )

    if not customer:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = create_access_token({
        "sub": str(customer.id),
        "role": "customer",
    })

    return {
        "access_token": token,
        "token_type": "bearer",
    }


# =========================================================
# GET CUSTOMER PROFILE
# =========================================================

@router.get("/profile")
def get_customer_profile(
    customer: Customer = Depends(get_current_customer),
):
    return profile_response(customer)


# =========================================================
# UPDATE CUSTOMER PROFILE
# =========================================================

@router.put("/profile")
def update_customer_profile(
    data: CustomerProfileUpdate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):

    normalized_email = data.email.strip().lower()

    if not normalized_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email cannot be empty",
        )

    existing_customer = (
        db.query(Customer)
        .filter(
            Customer.email == normalized_email,
            Customer.id != customer.id,
        )
        .first()
    )

    if existing_customer:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email address is already registered.",
        )

    try:
        customer.name = data.name.strip()
        customer.email = normalized_email

        customer.mobile = (
            data.mobile.strip()
            if data.mobile
            else None
        )

        customer.address = (
            data.address.strip()
            if data.address
            else None
        )

        db.commit()
        db.refresh(customer)

        return profile_response(customer)

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update customer profile.",
        )