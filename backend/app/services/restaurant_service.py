from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.db.models import Restaurant


pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


def get_db() -> Session:
    return SessionLocal()


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    return pwd_context.verify(
        plain_password,
        hashed_password,
    )


def create_restaurant(
    owner_name,
    restaurant_name,
    place,
    city,
    email,
    password,
    fssai_number,
):
    db = get_db()

    try:
        existing = (
            db.query(Restaurant)
            .filter(Restaurant.email == email)
            .first()
        )

        if existing:
            return None

        restaurant = Restaurant(
            owner_name=owner_name,
            name=restaurant_name,
            place=place,
            city=city,
            email=email,
            hashed_password=hash_password(password),
            fssai_number=fssai_number,
            is_verified=True,
        )

        db.add(restaurant)
        db.commit()
        db.refresh(restaurant)

        return restaurant

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


def get_restaurant_by_email(email):
    db = get_db()

    try:
        return (
            db.query(Restaurant)
            .filter(Restaurant.email == email)
            .first()
        )
    finally:
        db.close()


def authenticate_restaurant(email, password):
    db = get_db()

    try:
        restaurant = (
            db.query(Restaurant)
            .filter(Restaurant.email == email)
            .first()
        )

        if not restaurant:
            return None

        if not verify_password(
            password,
            restaurant.hashed_password,
        ):
            return None

        return restaurant

    finally:
        db.close()