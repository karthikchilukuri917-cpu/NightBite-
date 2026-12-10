import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

/* ============================================================
   API CONFIGURATION
============================================================ */

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

/* ============================================================
   FOOD IMAGE MAP
   Paths verified against the repository's existing assets.
============================================================ */

const FOOD_IMAGES = {
  "vegetable biryani": "/foods/veg-biryani.jpg",
  "veg biryani": "/foods/veg-biryani.jpg",
  "paneer biryani": "/foods/paneer-biryani.jpg",
  "kaju biryani": "/foods/kaju-biryani.jpg",
  "chicken biryani": "/foods/chicken-biryani.jpg",
  "mutton biryani": "/foods/mutton-biryani.jpg",
  "dum biryani": "/foods/dum-biryani.jpg",

  "chitti nayadu chicken biryani":
    "/foods/chitti-nayudu-biryani.jpg",

  "chicken leg piece biryani":
    "/foods/leg-piece-biryani.jpg",

  "raitha": "/foods/raitha.jpg",
  "paneer curry": "/foods/paneer-curry.jpg",
  "chicken curry": "/foods/chicken-curry.jpg",

  "paneer butter masala":
    "/foods/paneer-butter-masala.jpg",

  "mutton masala curry": "/foods/mutton-masala.jpg",
  "boti curry": "/foods/boti-curry.jpg",
  "masala gravy": "/foods/masala-gravy.jpg",
};

const normalizeFoodName = (name = "") => {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/panner/g, "paneer")
    .replace(/biriyani/g, "biryani")
    .replace(/chiti/g, "chitti")
    .replace(/\s+/g, " ");
};

const getImage = (name) => {
  return FOOD_IMAGES[normalizeFoodName(name)] || null;
};

/* ============================================================
   EXPIRY HELPERS
============================================================ */

const getRemainingTime = (expiresAt) => {
  if (!expiresAt) {
    return "Expiry unavailable";
  }

  const expiryTime = new Date(expiresAt).getTime();
  const remainingMs = expiryTime - Date.now();

  if (!Number.isFinite(expiryTime)) {
    return "Expiry unavailable";
  }

  if (remainingMs <= 0) {
    return "Expired";
  }

  const totalMinutes = Math.ceil(remainingMs / 60000);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return minutes > 0
      ? `${hours}h ${minutes}m left`
      : `${hours}h left`;
  }

  return `${totalMinutes}m left`;
};

const getMinutesUntilExpiry = (expiresAt) => {
  if (!expiresAt) return null;

  const expiryTime = new Date(expiresAt).getTime();

  if (!Number.isFinite(expiryTime)) return null;

  return Math.max(
    0,
    Math.ceil((expiryTime - Date.now()) / 60000)
  );
};

/* ============================================================
   COMPONENT
============================================================ */

export default function PublicDeals() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [marketClosed, setMarketClosed] = useState(false);

  /* ==========================================================
     LOAD MARKETPLACE DATA
  ========================================================== */

  const loadDeals = async () => {
    try {
      setLoading(true);
      setError("");
      setMarketClosed(false);

      const response = await fetch(
        `${API_URL}/surplus/public`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.detail || "Failed to load marketplace"
        );
      }

      if (!Array.isArray(data) && data?.message) {
        setMarketClosed(true);
        setItems([]);
        return;
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid marketplace response");
      }

      setItems(data);
    } catch (err) {
      console.error("Marketplace loading error:", err);

      setError(
        err.message || "Unable to load marketplace"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeals();
  }, []);

  /* ==========================================================
     ADD TO CART
  ========================================================== */

  const addToCart = (item) => {
    let cart = [];

    try {
      cart = JSON.parse(
        localStorage.getItem("cart") || "[]"
      );

      if (!Array.isArray(cart)) {
        cart = [];
      }
    } catch {
      cart = [];
    }

    const existingIndex = cart.findIndex(
      (cartItem) =>
        Number(cartItem.surplus_id) === Number(item.id)
    );

    if (existingIndex !== -1) {
      const existingItem = cart[existingIndex];

      if (
        Number(existingItem.quantity) >=
        Number(item.quantity_available)
      ) {
        alert("No more stock available for this item.");
        return;
      }

      cart[existingIndex] = {
        ...existingItem,
        quantity: Number(existingItem.quantity) + 1,
      };
    } else {
      cart.push({
        surplus_id: item.id,
        restaurant_id: item.restaurant_id,

        item: item.item,

        restaurant: item.restaurant_name || "Restaurant",
        restaurant_name: item.restaurant_name || "Restaurant",

        original_price: Number(item.original_price),

        discount_percentage: Number(
          item.discount_percentage
        ),

        // Checkout currently expects this property.
        discount_price: Number(item.discounted_price),

        quantity: 1,

        quantity_available: Number(
          item.quantity_available
        ),

        expires_in_minutes: getMinutesUntilExpiry(
          item.expires_at
        ),

        expires_at: item.expires_at,
      });
    }

    localStorage.setItem(
      "cart",
      JSON.stringify(cart)
    );

    navigate("/checkout");
  };

  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h2>Loading NightBite Deals...</h2>

          <p>
            Finding available surplus food.
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     ERROR
  ========================================================== */

  if (error) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h2>Unable to load deals</h2>

          <p style={errorText}>
            {error}
          </p>

          <button
            style={btn}
            onClick={loadDeals}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  /* ==========================================================
     MARKET CLOSED
  ========================================================== */

  if (marketClosed) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h1>🌙 NightBite Deals</h1>

          <h2>Marketplace is currently closed</h2>

          <p>
            Check back later for available surplus food.
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     EMPTY MARKETPLACE
  ========================================================== */

  if (items.length === 0) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h1>🌙 NightBite Deals</h1>

          <h2>No active deals right now</h2>

          <p>
            Check again later for available surplus food.
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     GROUP ITEMS BY RESTAURANT
  ========================================================== */

  const restaurants = items.reduce(
    (groups, item) => {
      const restaurantId = item.restaurant_id;

      if (!groups[restaurantId]) {
        groups[restaurantId] = {
          id: restaurantId,
          name: item.restaurant_name || "Restaurant",
          items: [],
        };
      }

      groups[restaurantId].items.push(item);

      return groups;
    },
    {}
  );

  /* ==========================================================
     RENDER MARKETPLACE
  ========================================================== */

  return (
    <div style={page}>
      <div style={marketHeader}>
        <h1 style={heading}>
          NightBite Deals
        </h1>

        <p style={subtitle}>
          Discover freshly prepared surplus food at
          exclusive discounted prices.
        </p>
      </div>

      {Object.values(restaurants).map((restaurant) => (
        <section
          key={restaurant.id}
          style={restaurantBox}
        >
          <h2 style={restaurantHeading}>
            {restaurant.name}
          </h2>

          <div style={grid}>
            {restaurant.items.map((item) => {
              const originalPrice = Number(
                item.original_price
              );

              const discountedPrice = Number(
                item.discounted_price
              );

              const discountPercentage = Number(
                item.discount_percentage
              );

              const available = Number(
                item.quantity_available
              );

              const image = getImage(item.item);

              return (
                <article
                  key={item.id}
                  style={card}
                >
                  {/* FOOD IMAGE */}

                  {image ? (
                    <>
                      <img
                        src={image}
                        alt={item.item}
                        style={img}
                        onError={(event) => {
                          event.currentTarget.style.display = "none";

                          const placeholder =
                            event.currentTarget.nextElementSibling;

                          if (placeholder) {
                            placeholder.style.display = "flex";
                          }
                        }}
                      />

                      <div style={imagePlaceholderHidden}>
                        <span>🍽️</span>
                        <small>Image unavailable</small>
                      </div>
                    </>
                  ) : (
                    <div style={imagePlaceholder}>
                      <span>🍽️</span>
                      <small>Image coming soon</small>
                    </div>
                  )}

                  {/* FOOD NAME */}

                  <h3 style={foodName}>
                    {item.item}
                  </h3>

                  {/* PRICING */}

                  <div style={priceSection}>
                    <span style={oldPrice}>
                      ₹{originalPrice.toFixed(2)}
                    </span>

                    <span style={discountedPriceStyle}>
                      ₹{discountedPrice.toFixed(2)}
                    </span>
                  </div>

                  <div style={discountBadge}>
                    {Math.round(discountPercentage)}% OFF
                  </div>

                  {/* STOCK */}

                  <p style={stockText}>
                    {available} portions available
                  </p>

                  {/* EXPIRY */}

                  <div style={expiryBox}>
                    <span>⏳</span>

                    <span>
                      {getRemainingTime(item.expires_at)}
                    </span>
                  </div>

                  {/* ADD TO CART */}

                  <button
                    style={{
                      ...btn,
                      opacity: available <= 0 ? 0.5 : 1,
                      cursor:
                        available <= 0
                          ? "not-allowed"
                          : "pointer",
                    }}
                    disabled={available <= 0}
                    onClick={() => addToCart(item)}
                  >
                    Add to Cart
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ============================================================
   STYLES
============================================================ */

const page = {
  minHeight: "100vh",
  padding: "110px 45px 60px",
  background: "#0b0b0b",
  color: "#fff",
  boxSizing: "border-box",
};

const marketHeader = {
  marginBottom: 40,
};

const heading = {
  fontSize: 34,
  fontWeight: 800,
  color: "#d8bb77",
  marginBottom: 10,
};

const subtitle = {
  color: "#aaa",
  fontSize: 15,
};

const restaurantBox = {
  marginBottom: 45,
};

const restaurantHeading = {
  fontSize: 23,
  color: "#d8bb77",
  marginBottom: 20,
  paddingBottom: 12,
  borderBottom: "1px solid rgba(198,164,90,0.2)",
};

const grid = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fill, minmax(235px, 1fr))",
  gap: 22,
};

const card = {
  background: "linear-gradient(145deg, #1d1d1d, #111)",
  padding: 15,
  borderRadius: 17,
  border: "1px solid rgba(198,164,90,0.15)",
  textAlign: "left",
  transition: "transform 0.2s ease, border 0.2s ease",
  boxSizing: "border-box",
};

const img = {
  width: "100%",
  height: 155,
  objectFit: "cover",
  borderRadius: 12,
};

const imagePlaceholder = {
  width: "100%",
  height: 155,
  borderRadius: 12,
  background: "linear-gradient(145deg, #292319, #171717)",
  border: "1px solid rgba(198,164,90,0.18)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  color: "#c6a45a",
  fontSize: 30,
};

const imagePlaceholderHidden = {
  ...imagePlaceholder,
  display: "none",
};

const foodName = {
  fontSize: 18,
  margin: "16px 0 12px",
  color: "#fff",
};

const priceSection = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBottom: 8,
};

const oldPrice = {
  color: "#888",
  textDecoration: "line-through",
  fontSize: 14,
};

const discountedPriceStyle = {
  color: "#d8bb77",
  fontSize: 23,
  fontWeight: 800,
};

const discountBadge = {
  display: "inline-block",
  padding: "5px 10px",
  background: "rgba(198,164,90,0.13)",
  color: "#d8bb77",
  border: "1px solid rgba(198,164,90,0.3)",
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 800,
};

const stockText = {
  color: "#aaa",
  fontSize: 13,
  marginTop: 15,
  marginBottom: 10,
};

const expiryBox = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  color: "#e4b85c",
  fontSize: 13,
  marginBottom: 15,
};

const btn = {
  width: "100%",
  padding: "12px 15px",
  background: "linear-gradient(135deg, #d8bb77, #a77e32)",
  color: "#111",
  border: "none",
  borderRadius: 9,
  fontSize: 14,
  fontWeight: 800,
  cursor: "pointer",
};

const messageCard = {
  maxWidth: 500,
  margin: "50px auto",
  padding: 35,
  background: "#151515",
  border: "1px solid rgba(198,164,90,0.25)",
  borderRadius: 16,
  textAlign: "center",
};

const errorText = {
  color: "#ff6666",
  marginBottom: 20,
};