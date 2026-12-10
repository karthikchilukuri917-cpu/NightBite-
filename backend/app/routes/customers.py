from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.services.customer_service import (
    create_customer,
    authenticate_customer,
)
from app.services.jwt_service import create_access_token


router = APIRouter(
    prefix="/customer",
    tags=["Customer Auth"],
)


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