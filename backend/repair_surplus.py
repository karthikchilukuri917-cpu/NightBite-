from datetime import datetime, timedelta

from app.db.database import SessionLocal
from app.db.models import Surplus

db = SessionLocal()

try:
    listings = db.query(Surplus).all()

    repaired = 0

    for item in listings:
        # Use existing creation time or current time.
        base_time = (
            item.created_at
            or item.listed_at
            or datetime.utcnow()
        )

        if item.created_at is None:
            item.created_at = base_time

        if item.listed_at is None:
            item.listed_at = base_time

        if item.expires_at is None:
            item.expires_at = base_time + timedelta(
                minutes=item.expires_in_minutes
            )

        repaired += 1

    db.commit()

    print("Total listings:", len(listings))
    print("Processed listings:", repaired)

    for item in listings:
        print(
            item.id,
            item.item,
            item.listed_at,
            item.expires_at
        )

except Exception as error:
    db.rollback()
    print("Repair failed:", error)

finally:
    db.close()