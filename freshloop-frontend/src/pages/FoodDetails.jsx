import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const GOLD = "#d8bb77";

const FOOD_IMAGES = {
  "paneer biryani": "/foods/paneer-biryani.jpg",
  "veg biryani": "/foods/veg-biryani.jpg",
  "vegetable biryani": "/foods/veg-biryani.jpg",
  "chicken biryani": "/foods/chicken-biryani.jpg",
  "mutton biryani": "/foods/mutton-biryani.jpg",
  "paneer butter masala": "/foods/paneer-butter-masala.jpg",
};

const normalize = (name = "") =>
  String(name).toLowerCase().trim().replace(/\s+/g, " ");

const getImage = (name) =>
  FOOD_IMAGES[normalize(name)] || null;

const getExpiry = (value) => {
  if (!value) return NaN;
  const text = String(value).trim();
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  return new Date(hasTimezone ? text : `${text}Z`).getTime();
};

export default function FoodDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [food, setFood] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadFood = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/surplus/public`);
        const data = await response.json();

        if (!response.ok || !Array.isArray(data)) {
          throw new Error("Unable to load food details.");
        }

        const selected = data.find(
          (item) => Number(item.id) === Number(id)
        );

        if (!selected) {
          throw new Error("This food listing is no longer available.");
        }

        if (!cancelled) {
          setFood(selected);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadFood();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const addToCart = () => {
    if (!food) return;

    const available = Number(food.quantity_available || 0);
    const price = Number(food.discounted_price);

    if (available <= 0 || !Number.isFinite(price)) {
      setError("This food is currently unavailable.");
      return;
    }

    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");

      if (!Array.isArray(cart)) {
        throw new Error("Invalid cart data");
      }

      const existing = cart.find(
        (item) => Number(item.surplus_id) === Number(food.id)
      );

      const nextQuantity =
        Number(existing?.quantity || 0) + quantity;

      if (nextQuantity > available) {
        setError(`Only ${available} portions are available.`);
        return;
      }

      const nextCart = cart.filter(
        (item) => Number(item.surplus_id) !== Number(food.id)
      );

      nextCart.push({
        surplus_id: food.id,
        restaurant_id: food.restaurant_id,
        item: food.item,
        restaurant: food.restaurant_name || "Restaurant",
        restaurant_name: food.restaurant_name || "Restaurant",
        image: getImage(food.item),
        original_price: Number(food.original_price),
        discount_percentage: Number(food.discount_percentage),
        discount_price: price,
        quantity: nextQuantity,
        quantity_available: available,
        expires_in_minutes: food.expires_in_minutes,
        expires_at: food.expires_at,
      });

      localStorage.setItem("cart", JSON.stringify(nextCart));

      setAdded(true);
      setError("");
    } catch {
      setError("Unable to update your cart.");
    }
  };

  if (loading) {
    return (
      <main style={styles.center}>
        <p>Loading food details...</p>
      </main>
    );
  }

  if (error && !food) {
    return (
      <main style={styles.center}>
        <h2>Food unavailable</h2>
        <p>{error}</p>
        <button style={styles.button} onClick={() => navigate("/restaurants")}>
          Back to Marketplace
        </button>
      </main>
    );
  }

  const expired =
    !food?.expires_at || getExpiry(food.expires_at) <= Date.now();

  const available = Number(food?.quantity_available || 0);
  const image = getImage(food?.item);

  return (
    <main style={styles.page}>
      <button
        style={styles.back}
        onClick={() => navigate("/restaurants")}
      >
        ← Back to Marketplace
      </button>

      <section style={styles.card}>
        <div style={styles.imageContainer}>
          {image ? (
            <img src={image} alt={food.item} style={styles.image} />
          ) : (
            <div style={styles.imageFallback}>🍽️</div>
          )}
        </div>

        <div style={styles.details}>
          <span style={styles.label}>NIGHTBITE FOOD DETAILS</span>

          <h1>{food.item}</h1>

          <p style={styles.restaurant}>
            Prepared by {food.restaurant_name || "Restaurant"}
          </p>

          <div style={styles.priceRow}>
            <strong>
              ₹{Number(food.discounted_price).toFixed(2)}
            </strong>

            <del>
              ₹{Number(food.original_price).toFixed(2)}
            </del>

            <span style={styles.discount}>
              {Math.round(Number(food.discount_percentage))}% OFF
            </span>
          </div>

          <div style={styles.infoBox}>
            <p>
              <span>Availability</span>
              <strong>{available} portions</strong>
            </p>

            <p>
              <span>Expiry</span>
              <strong>
                {expired
                  ? "Expired"
                  : new Date(food.expires_at).toLocaleString("en-IN")}
              </strong>
            </p>
          </div>

          <p style={styles.description}>
            Enjoy this surplus food listing at a discounted price.
            Available quantities are limited and subject to expiry.
          </p>

          <div style={styles.quantity}>
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
            >
              −
            </button>

            <strong>{quantity}</strong>

            <button
              onClick={() =>
                setQuantity((q) => Math.min(available, q + 1))
              }
              disabled={quantity >= available}
            >
              +
            </button>
          </div>

          <p style={styles.total}>
            Total: ₹
            {(Number(food.discounted_price) * quantity).toFixed(2)}
          </p>

          {error && <p style={styles.error}>{error}</p>}

          {added ? (
            <button
              style={styles.button}
              onClick={() => navigate("/restaurants")}
            >
              Added to Cart · Continue Shopping
            </button>
          ) : (
            <button
              style={styles.button}
              disabled={expired || available <= 0}
              onClick={addToCart}
            >
              {expired || available <= 0
                ? "Currently Unavailable"
                : "Add to Cart"}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    boxSizing: "border-box",
    padding: "110px 25px 50px",
    background: "#0b0b0b",
    color: "#fff",
  },
  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    background: "#0b0b0b",
    color: "#fff",
    gap: 15,
  },
  back: {
    marginBottom: 24,
    background: "transparent",
    border: "none",
    color: GOLD,
    cursor: "pointer",
    fontSize: 15,
  },
  card: {
    maxWidth: 1050,
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 35,
    padding: 25,
    background: "#151515",
    border: "1px solid rgba(216,187,119,.25)",
    borderRadius: 20,
    boxSizing: "border-box",
  },
  imageContainer: {
    minHeight: 350,
    borderRadius: 15,
    overflow: "hidden",
    background: "#24211b",
  },
  image: {
    width: "100%",
    height: "100%",
    minHeight: 350,
    objectFit: "cover",
  },
  imageFallback: {
    minHeight: 350,
    display: "grid",
    placeItems: "center",
    fontSize: 70,
  },
  details: {
    padding: "10px 5px",
  },
  label: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: 800,
  },
  restaurant: {
    color: "#aaa",
  },
  priceRow: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    flexWrap: "wrap",
    margin: "25px 0",
  },
  discount: {
    background: "rgba(216,187,119,.13)",
    color: GOLD,
    padding: "6px 10px",
    borderRadius: 6,
  },
  infoBox: {
    background: "#202020",
    padding: "12px 18px",
    borderRadius: 12,
  },
  description: {
    color: "#aaa",
    lineHeight: 1.7,
    margin: "22px 0",
  },
  quantity: {
    display: "flex",
    alignItems: "center",
    gap: 20,
  },
  total: {
    color: GOLD,
    fontSize: 21,
    fontWeight: 800,
  },
  button: {
    width: "100%",
    padding: 15,
    background: `linear-gradient(135deg, ${GOLD}, #a77e32)`,
    border: "none",
    borderRadius: 9,
    color: "#111",
    fontWeight: 800,
    cursor: "pointer",
  },
  error: {
    color: "#ff7777",
  },
};