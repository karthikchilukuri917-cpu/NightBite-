from datetime import datetime, timezone


# NightBite dynamic pricing curve:
# elapsed lifetime percentage -> discount percentage.
DISCOUNT_CURVE = [
    (0, 10),
    (25, 15),
    (50, 20),
    (65, 30),
    (80, 40),
    (90, 55),
    (100, 70),
]


def _as_naive_utc(value: datetime) -> datetime:
    """Normalize a datetime to naive UTC for consistent comparisons."""
    if value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


def calculate_elapsed_percentage(
    listed_at: datetime,
    expires_at: datetime,
    now: datetime | None = None,
) -> float:
    """Return the percentage of the listing lifetime that has elapsed."""
    now = now or datetime.utcnow()
    listed_at = _as_naive_utc(listed_at)
    expires_at = _as_naive_utc(expires_at)
    now = _as_naive_utc(now)

    total_seconds = (expires_at - listed_at).total_seconds()
    if total_seconds <= 0:
        return 100.0

    elapsed_seconds = (now - listed_at).total_seconds()
    percentage = (elapsed_seconds / total_seconds) * 100
    return max(0.0, min(percentage, 100.0))


def calculate_discount_from_elapsed(elapsed_percentage: float) -> float:
    """Interpolate the discount between the configured curve points."""
    elapsed_percentage = max(0.0, min(float(elapsed_percentage), 100.0))

    for index in range(len(DISCOUNT_CURVE) - 1):
        lower_percentage, lower_discount = DISCOUNT_CURVE[index]
        upper_percentage, upper_discount = DISCOUNT_CURVE[index + 1]

        if lower_percentage <= elapsed_percentage <= upper_percentage:
            span = upper_percentage - lower_percentage
            if span == 0:
                return float(upper_discount)

            progress = (elapsed_percentage - lower_percentage) / span
            discount = lower_discount + progress * (
                upper_discount - lower_discount
            )
            return round(float(discount), 2)

    return float(DISCOUNT_CURVE[-1][1])


def calculate_discount(
    listed_at: datetime,
    expires_at: datetime,
    now: datetime | None = None,
) -> float:
    """Calculate the current discount percentage."""
    elapsed_percentage = calculate_elapsed_percentage(
        listed_at=listed_at,
        expires_at=expires_at,
        now=now,
    )
    return calculate_discount_from_elapsed(elapsed_percentage)


def get_discounted_price(
    original_price: float,
    listed_at: datetime,
    expires_at: datetime,
    now: datetime | None = None,
) -> tuple[float, float]:
    """Return (discounted price, discount percentage)."""
    if original_price < 0:
        raise ValueError("Original price cannot be negative")

    discount = calculate_discount(
        listed_at=listed_at,
        expires_at=expires_at,
        now=now,
    )
    discounted_price = original_price * (1 - discount / 100)
    return round(discounted_price, 2), discount


def is_expired(
    expires_at: datetime,
    now: datetime | None = None,
) -> bool:
    """Return whether the listing has reached its expiry timestamp."""
    now = now or datetime.utcnow()
    return _as_naive_utc(now) >= _as_naive_utc(expires_at)
