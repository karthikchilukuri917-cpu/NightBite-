from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.services.jwt_service import create_access_token
from app.services.restaurant_service import (
    authenticate_restaurant,
    create_restaurant,
)

router = APIRouter(
    prefix="/auth",
    tags=["Restaurant Auth"],
)


class RestaurantRegister(BaseModel):
    owner_name: str = Field(min_length=1)
    restaurant_name: str = Field(min_length=1)
    place: str = Field(min_length=1)
    city: str = Field(min_length=1)
    email: str = Field(min_length=3)
    password: str = Field(min_length=6)
    fssai_number: str = Field(min_length=1)


class LoginRequest(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=1)


@router.post("/register")
def register_restaurant(data: RestaurantRegister):

    restaurant = create_restaurant(
        owner_name=data.owner_name,
        restaurant_name=data.restaurant_name,
        place=data.place,
        city=data.city,
        email=data.email,
        password=data.password,
        fssai_number=data.fssai_number,
    )

    if restaurant is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Restaurant already exists",
        )

    token = create_access_token({
        "sub": str(restaurant.id),
        "role": "restaurant",
    })

    return {
        "message": "Restaurant registered successfully",
        "email": restaurant.email,
        "restaurant_name": restaurant.name,
        "access_token": token,
        "token_type": "bearer",
    }


@router.post("/login")
def login_restaurant(data: LoginRequest):

    restaurant = authenticate_restaurant(
        data.email,
        data.password,
    )

    if restaurant is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    token = create_access_token({
        "sub": str(restaurant.id),
        "role": "restaurant",
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "restaurant_name": restaurant.name,
    }