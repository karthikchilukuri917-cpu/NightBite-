from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.db.models import Customer


pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


def get_db() -> Session:
    return SessionLocal()


# =========================================================
# EMAIL
# =========================================================

def normalize_email(email: str) -> str:
    return email.strip().lower()


# =========================================================
# PASSWORD
# =========================================================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:

    if not hashed_password:
        return False

    try:
        return pwd_context.verify(
            plain_password,
            hashed_password,
        )
    except Exception:
        return False


# =========================================================
# REGISTER
# =========================================================

def create_customer(data):
    db = get_db()

    try:
        email = normalize_email(data.email)

        existing = (
            db.query(Customer)
            .filter(Customer.email == email)
            .first()
        )

        if existing:
            return None

        customer = Customer(
            name=data.name.strip(),

            email=email,

            hashed_password=hash_password(
                data.password
            ),

            user_type=data.user_type.strip().lower(),

            student_id=(
                data.student_id.strip()
                if data.student_id
                else None
            ),

            college_name=(
                data.college_name.strip()
                if data.college_name
                else None
            ),

            employee_id=(
                data.employee_id.strip()
                if data.employee_id
                else None
            ),

            company_name=(
                data.company_name.strip()
                if data.company_name
                else None
            ),
        )

        db.add(customer)
        db.commit()
        db.refresh(customer)

        return customer

    finally:
        db.close()


# =========================================================
# LOGIN
# =========================================================

def authenticate_customer(
    email: str,
    password: str,
):
    db = get_db()

    try:
        normalized_email = normalize_email(
            email
        )

        customer = (
            db.query(Customer)
            .filter(
                Customer.email
                == normalized_email
            )
            .first()
        )

        if not customer:
            return None

        if not verify_password(
            password,
            customer.hashed_password,
        ):
            return None

        return customer

    finally:
        db.close()