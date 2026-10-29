
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

/* ============================================================
   API
============================================================ */

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

/* ============================================================
   FOOD IMAGE MAP
   We normalize common spelling variations so the image does
   not depend on one exact spelling from the database.
============================================================ */

const FOOD_IMAGES = {
  "vegetable biryani": "/foods/veg-biryani.jpg",
  "paneer biryani": "/foods/paneer-biryani.jpg",
  "kaju biryani": "/foods/kaju-biryani.jpg",
  "raitha": "/foods/raitha.jpg",
  "paneer curry": "/foods/paneer-curry.jpg",
  "chicken biryani": "/foods/chicken-biryani.jpg",
  "mutton biryani": "/foods/mutton-biryani.jpg",
  "chicken curry": "/foods/chicken-curry.jpg",
  "paneer butter masala": "/foods/paneer-butter-masala.jpg",
  "chitti nayadu chicken biryani":
    "/foods/chitti-nayudu-biryani.jpg",
  "dum biryani": "/foods/dum-biryani.jpg",
  "mutton masala curry": "/foods/mutton-masala.jpg",
  "chicken leg piece biryani":
    "/foods/leg-piece-biryani.jpg",
  "boti curry": "/foods/boti-curry.jpg",
  "masala gravy": "/foods/masala-gravy.jpg",
};

const normalizeFoodName = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/panner/g, "paneer")
    .replace(/biriyani/g, "biryani")
    .replace(/chiti/g, "chitti");
};

const getImage = (name) => {
  const normalizedName = normalizeFoodName(name);

  return (
    FOOD_IMAGES[normalizedName] ||
    "/foods/chicken-biryani.jpg"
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
     LOAD REAL MARKETPLACE DATA
  ========================================================== */

  useEffect(() => {
    let cancelled = false;

    const loadDeals = async () => {
      try {
        setLoading(true);
        setError("");
        setMarketClosed(false);

        const response = await fetch(
          `${API_URL}/surplus/public`
        );

        const data = await response.json();

        if (cancelled) {
          return;
        }

        if (!response.ok) {
          throw new Error(
            data?.detail || "Failed to load marketplace"
          );
        }

        /*
         * When the marketplace is closed, the backend returns:
         *
         * {
         *   "message": "Marketplace opens at 11 PM"
         * }
         */

        if (
          !Array.isArray(data) &&
          data?.message
        ) {
          setMarketClosed(true);
          setItems([]);
          return;
        }

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid marketplace response"
          );
        }

        setItems(data);
      } catch (err) {
        console.error(
          "Failed to load FreshLoop deals:",
          err
        );

        if (!cancelled) {
          setError(
            err.message ||
              "Unable to load FreshLoop deals"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDeals();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ==========================================================
     ADD TO CART
  ========================================================== */

  const addToCart = (item) => {
    const cart = JSON.parse(
      localStorage.getItem("cart") || "[]"
    );

    const existingIndex = cart.findIndex(
      (cartItem) =>
        cartItem.surplus_id === item.id
    );

    if (existingIndex !== -1) {
      const existingItem = cart[existingIndex];

      if (
        existingItem.quantity >=
        item.quantity_available
      ) {
        alert("No more stock available for this item.");
        return;
      }

      cart[existingIndex] = {
        ...existingItem,
        quantity: existingItem.quantity + 1,
      };
    } else {
      cart.push({
        surplus_id: item.id,
        restaurant_id: item.restaurant_id,

        item: item.item,
        restaurant: item.restaurant,

        original_price: item.original_price,
        discount_percentage:
          item.discount_percentage,
        discount_price: item.discount_price,

        quantity: 1,
        quantity_available:
          item.quantity_available,

        expires_in_minutes:
          item.expires_in_minutes,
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
          <h2>Loading FreshLoop Deals...</h2>
          <p>
            Finding today's available surplus food.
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
            onClick={() => window.location.reload()}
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
          <h1>🌙 FreshLoop Deals</h1>

          <h2>Marketplace is currently closed</h2>

          <p>
            FreshLoop marketplace opens at 11 PM.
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
          <h1>🌙 FreshLoop Deals</h1>

          <h2>No active deals right now</h2>

          <p>
            Check again later for fresh surplus food.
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
      const restaurantId =
        item.restaurant_id;

      if (!groups[restaurantId]) {
        groups[restaurantId] = {
          id: restaurantId,
          name: item.restaurant,
          items: [],
        };
      }

      groups[restaurantId].items.push(item);

      return groups;
    },
    {}
  );

  /* ==========================================================
     RENDER
  ========================================================== */

  return (
    <div style={page}>
      <h1>🌙 FreshLoop Deals</h1>

      <p style={subtitle}>
        Fresh surplus food directly from verified
        restaurants.
      </p>

      {Object.values(restaurants).map(
        (restaurant) => (
          <div
            key={restaurant.id}
            style={restaurantBox}
          >
            <h2>
              🏪 {restaurant.name}
            </h2>

            <div style={grid}>
              {restaurant.items.map(
                (item) => (
                  <div
                    key={item.id}
                    style={card}
                  >
                    <img
                      src={getImage(item.item)}
                      alt={item.item}
                      style={img}
                    />

                    <h3>{item.item}</h3>

                    <p>
                      <span style={old}>
                        ₹
                        {item.original_price}
                      </span>

                      <span style={newP}>
                        {" "}
                        ₹
                        {item.discount_price}
                      </span>
                    </p>

                    <p style={discountText}>
                      {Math.round(
                        item.discount_percentage
                      )}
                      % OFF
                    </p>

                    <p style={stockText}>
                      {item.quantity_available}{" "}
                      available
                    </p>

                    <p style={expiryText}>
                      Expires in{" "}
                      {item.expires_in_minutes}{" "}
                      min
                    </p>

                    <button
                      style={btn}
                      disabled={
                        item.quantity_available <=
                        0
                      }
                      onClick={() =>
                        addToCart(item)
                      }
                    >
                      Add Item
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}

/* ============================================================
   STYLES
============================================================ */

const page = {
  paddingTop: 130,
  padding: 60,
  minHeight: "100vh",
  background: "#0b0b0b",
  color: "white",
  boxSizing: "border-box",
};

const subtitle = {
  color: "#aaa",
  marginBottom: 35,
};

const restaurantBox = {
  marginBottom: 40,
};

const grid = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fill, minmax(220px, 1fr))",
  gap: 16,
};

const card = {
  background: "#1a1a1a",
  padding: 12,
  borderRadius: 12,
  textAlign: "center",
};

const img = {
  width: "100%",
  height: 140,
  objectFit: "cover",
  borderRadius: 10,
};

const old = {
  textDecoration: "line-through",
  opacity: 0.6,
};

const newP = {
  color: "#00ff88",
  fontWeight: "bold",
};

const discountText = {
  color: "#00ff88",
  fontWeight: "bold",
  marginTop: 4,
};

const stockText = {
  color: "#aaa",
  fontSize: 13,
  marginBottom: 4,
};

const expiryText = {
  color: "#ffaa00",
  fontSize: 13,
  marginTop: 4,
};

const btn = {
  marginTop: 8,
  padding: 10,
  width: "100%",
  background: "#00ff88",
  border: "none",
  borderRadius: 8,
  fontWeight: "bold",
  cursor: "pointer",
};

const messageCard = {
  maxWidth: 500,
  margin: "0 auto",
  padding: 30,
  background: "#111",
  borderRadius: 16,
  textAlign: "center",
};

const errorText = {
  color: "#ff6666",
  marginBottom: 20,
};

