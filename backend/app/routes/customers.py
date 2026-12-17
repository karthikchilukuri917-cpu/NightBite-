from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, Field, field_validator
import re
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.db.models import Customer, CustomerAddress

from app.services.customer_service import (
    create_customer,
    authenticate_customer,
    hash_password,
    verify_password,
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


class CustomerPasswordUpdate(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=72)


class CustomerProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=3, max_length=255)
    mobile: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be empty.")
        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()
        email_pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
        if not re.match(email_pattern, value):
            raise ValueError("Please enter a valid email address.")
        return value

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, value):
        if value is None or not value.strip():
            return None

        value = value.strip()
        if not re.fullmatch(r"[0-9+\s()-]+", value):
            raise ValueError("Mobile number contains invalid characters.")

        digit_count = len(re.sub(r"\D", "", value))
        if not 7 <= digit_count <= 15:
            raise ValueError("Mobile number must contain 7 to 15 digits.")

        return value

    @field_validator("address")
    @classmethod
    def validate_address(cls, value):
        if value is None:
            return None

        value = value.strip()
        return value or None


class CustomerLocationUpdate(BaseModel):
    address: str = Field(min_length=1, max_length=1000)
    latitude: float | None = None
    longitude: float | None = None


class CustomerAddressCreate(BaseModel):
    label: str = Field(default="Home", min_length=1, max_length=50)
    recipient_name: str = Field(min_length=1, max_length=150)
    mobile: str = Field(min_length=7, max_length=30)
    house_number: str = Field(min_length=1, max_length=150)
    street: str = Field(min_length=1, max_length=255)
    landmark: str | None = Field(default=None, max_length=255)
    area: str = Field(min_length=1, max_length=150)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    postal_code: str = Field(min_length=3, max_length=15)
    latitude: float | None = None
    longitude: float | None = None
    is_default: bool = False


class CustomerAddressUpdate(BaseModel):
    label: str | None = Field(default=None, min_length=1, max_length=50)
    recipient_name: str | None = Field(default=None, min_length=1, max_length=150)
    mobile: str | None = Field(default=None, min_length=7, max_length=30)
    house_number: str | None = Field(default=None, min_length=1, max_length=150)
    street: str | None = Field(default=None, min_length=1, max_length=255)
    landmark: str | None = Field(default=None, max_length=255)
    area: str | None = Field(default=None, min_length=1, max_length=150)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    state: str | None = Field(default=None, min_length=1, max_length=100)
    postal_code: str | None = Field(default=None, min_length=3, max_length=15)
    latitude: float | None = None
    longitude: float | None = None
    is_default: bool | None = None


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
        "latitude": customer.latitude,
        "longitude": customer.longitude,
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
# SAVE CUSTOMER LOCATION
# =========================================================

@router.put("/location")
def update_customer_location(
    data: CustomerLocationUpdate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    location = data.address.strip()

    if not location:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Address cannot be empty.",
        )

    try:
        customer.address = location
        customer.latitude = data.latitude
        customer.longitude = data.longitude
        db.commit()
        db.refresh(customer)

        return {
            "message": "Location saved successfully.",
            "address": customer.address,
            "latitude": customer.latitude,
            "longitude": customer.longitude,
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save customer location.",
        )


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


@router.put("/password")
def update_customer_password(
    data: CustomerPasswordUpdate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    if not verify_password(
        data.current_password,
        customer.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if verify_password(
        data.new_password,
        customer.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password.",
        )

    if len(data.new_password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be no more than 72 bytes.",
        )

    try:
        customer.hashed_password = hash_password(data.new_password)
        db.commit()

        return {"message": "Password updated successfully."}

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update password.",
        )


# =========================================================
# CUSTOMER ADDRESS BOOK
# =========================================================

def address_response(address: CustomerAddress):
    return {
        "id": address.id,
        "customer_id": address.customer_id,
        "label": address.label,
        "recipient_name": address.recipient_name,
        "mobile": address.mobile,
        "house_number": address.house_number,
        "street": address.street,
        "landmark": address.landmark,
        "area": address.area,
        "city": address.city,
        "state": address.state,
        "postal_code": address.postal_code,
        "latitude": address.latitude,
        "longitude": address.longitude,
        "is_default": address.is_default,
        "created_at": (
            address.created_at.isoformat()
            if address.created_at
            else None
        ),
    }


def get_owned_address(
    db: Session,
    customer_id: int,
    address_id: int,
):
    address = (
        db.query(CustomerAddress)
        .filter(
            CustomerAddress.id == address_id,
            CustomerAddress.customer_id == customer_id,
        )
        .first()
    )

    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found.",
        )

    return address


def clear_default_address(
    db: Session,
    customer_id: int,
    except_address_id: int | None = None,
):
    query = db.query(CustomerAddress).filter(
        CustomerAddress.customer_id == customer_id,
        CustomerAddress.is_default.is_(True),
    )

    if except_address_id is not None:
        query = query.filter(CustomerAddress.id != except_address_id)

    query.update(
        {CustomerAddress.is_default: False},
        synchronize_session=False,
    )


@router.get("/addresses")
def list_customer_addresses(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    addresses = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.customer_id == customer.id)
        .order_by(
            CustomerAddress.is_default.desc(),
            CustomerAddress.created_at.desc(),
            CustomerAddress.id.desc(),
        )
        .all()
    )

    return [address_response(address) for address in addresses]


@router.post(
    "/addresses",
    status_code=status.HTTP_201_CREATED,
)
def create_customer_address(
    data: CustomerAddressCreate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    has_addresses = (
        db.query(CustomerAddress.id)
        .filter(CustomerAddress.customer_id == customer.id)
        .first()
        is not None
    )
    make_default = data.is_default or not has_addresses

    if make_default:
        clear_default_address(db, customer.id)

    address = CustomerAddress(
        customer_id=customer.id,
        **data.model_dump(exclude={"is_default"}),
        is_default=make_default,
    )
    db.add(address)
    db.commit()
    db.refresh(address)

    return address_response(address)


@router.put("/addresses/{address_id}")
def update_customer_address(
    address_id: int,
    data: CustomerAddressUpdate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    address = get_owned_address(db, customer.id, address_id)
    updates = data.model_dump(exclude_unset=True)

    non_nullable_fields = {
        "label",
        "recipient_name",
        "mobile",
        "house_number",
        "street",
        "area",
        "city",
        "state",
        "postal_code",
        "is_default",
    }
    if any(
        field in updates and updates[field] is None
        for field in non_nullable_fields
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Required address fields cannot be null.",
        )

    if updates.get("is_default") is True:
        clear_default_address(
            db,
            customer.id,
            except_address_id=address.id,
        )

    for field, value in updates.items():
        setattr(address, field, value)

    db.commit()
    db.refresh(address)

    return address_response(address)


@router.delete("/addresses/{address_id}")
def delete_customer_address(
    address_id: int,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    address = get_owned_address(db, customer.id, address_id)
    was_default = address.is_default
    db.delete(address)

    if was_default:
        replacement = (
            db.query(CustomerAddress)
            .filter(CustomerAddress.customer_id == customer.id)
            .order_by(CustomerAddress.created_at.desc(), CustomerAddress.id.desc())
            .first()
        )
        if replacement:
            replacement.is_default = True

    db.commit()

    return {"message": "Address deleted successfully."}


@router.put("/addresses/{address_id}/default")
def set_default_customer_address(
    address_id: int,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    address = get_owned_address(db, customer.id, address_id)
    clear_default_address(
        db,
        customer.id,
        except_address_id=address.id,
    )
    address.is_default = True
    db.commit()
    db.refresh(address)

    return address_response(address)