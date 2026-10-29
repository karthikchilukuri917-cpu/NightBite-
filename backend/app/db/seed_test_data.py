
from app.db.database import SessionLocal
from app.db.models import Restaurant, Surplus
from passlib.context import CryptContext


pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


db = SessionLocal()


try:
    # --------------------------------------------------
    # CHECK IF TEST RESTAURANT ALREADY EXISTS
    # --------------------------------------------------

    restaurant = (
        db.query(Restaurant)
        .filter(
            Restaurant.email == "testkitchen@freshloop.com"
        )
        .first()
    )

    if restaurant:
        print(
            f"Test restaurant already exists "
            f"(id={restaurant.id})"
        )

    else:
        restaurant = Restaurant(
            owner_name="FreshLoop Test Owner",
            name="FreshLoop Test Kitchen",
            place="Hyderabad",
            city="Hyderabad",
            email="testkitchen@freshloop.com",
            hashed_password=pwd_context.hash(
                "test123"
            ),
            fssai_number="FSSAI-TEST-001",
            is_verified=True,
            latitude=17.3850,
            longitude=78.4867,
            delivery_radius_km=5.0,
            serving_model="batch",
        )

        db.add(restaurant)
        db.commit()
        db.refresh(restaurant)

        print(
            f"Created test restaurant "
            f"(id={restaurant.id})"
        )

    # --------------------------------------------------
    # CHECK IF TEST SURPLUS DATA ALREADY EXISTS
    # --------------------------------------------------

    existing_items = (
        db.query(Surplus)
        .filter(
            Surplus.restaurant_id == restaurant.id
        )
        .count()
    )

    if existing_items > 0:
        print(
            f"Restaurant already has "
            f"{existing_items} surplus item(s)."
        )

    else:
        items = [
            {
                "item": "Paneer Biryani",
                "original_price": 200,
                "discount_percentage": 40,
                "quantity_available": 5,
                "expires_in_minutes": 60,
            },
            {
                "item": "Vegetable Biryani",
                "original_price": 150,
                "discount_percentage": 40,
                "quantity_available": 8,
                "expires_in_minutes": 45,
            },
            {
                "item": "Paneer Curry",
                "original_price": 180,
                "discount_percentage": 40,
                "quantity_available": 4,
                "expires_in_minutes": 30,
            },
        ]

        for data in items:
            discount_price = round(
                data["original_price"]
                * (
                    1
                    - data["discount_percentage"]
                    / 100
                ),
                2,
            )

            surplus = Surplus(
                restaurant_id=restaurant.id,
                item=data["item"],
                original_price=data["original_price"],
                discount_percentage=data[
                    "discount_percentage"
                ],
                discount_price=discount_price,
                quantity_available=data[
                    "quantity_available"
                ],
                expires_in_minutes=data[
                    "expires_in_minutes"
                ],
            )

            db.add(surplus)

        db.commit()

        print("Created 3 test surplus items.")

    print("\nFreshLoop test data is ready.")
    print(
        f"Restaurant ID: {restaurant.id}"
    )

finally:
    db.close()

