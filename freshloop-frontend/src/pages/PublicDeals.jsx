import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

const FOOD_IMAGES = {
  "vegetable biryani": "/foods/veg-biryani.jpg",
  "veg biryani": "/foods/veg-biryani.jpg",
  "paneer biryani": "/foods/paneer-biryani.jpg",
  "kaju biryani": "/foods/kaju-biryani.jpg",
  "chicken biryani": "/foods/chicken-biryani.jpg",
  "chicken dum biryani": "/foods/chicken-biryani.jpg",
  "dum biryani": "/foods/chicken-dum-biryani.jpg",
  "mutton biryani": "/foods/mutton-biryani.jpg",
  "chitti nayadu chicken biryani": "/foods/chitti-nayudu-biryani.jpg",
  "chicken leg piece biryani": "/foods/leg-piece-biryani.jpg",
  raitha: "/foods/raitha.jpg",
  "paneer curry": "/foods/paneer-curry.jpg",
  "chicken curry": "/foods/chicken-curry.jpg",
  "paneer butter masala": "/foods/paneer-butter-masala.jpg",
  "mutton masala curry": "/foods/mutton-masala.jpg",
  "boti curry": "/foods/boti-curry.jpg",
  "masala gravy": "/foods/masala-gravy.jpg",
};

const normalizeFoodName = (name = "") =>
  String(name)
    .toLowerCase()
    .trim()
    .replace(/panner/g, "paneer")
    .replace(/biriyani/g, "biryani")
    .replace(/chiti/g, "chitti")
    .replace(/\s+/g, " ");

const getImage = (name) => FOOD_IMAGES[normalizeFoodName(name)] || null;

/*
 * The API currently returns timezone-naive ISO timestamps.
 * The backend stores these values as UTC, so append Z when no
 * timezone is supplied. If the backend later returns an explicit
 * offset, it is respected unchanged.
 */
const parseExpiryDate = (expiresAt) => {
  if (!expiresAt) return NaN;
  const value = String(expiresAt).trim();
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasTimezone ? value : `${value}Z`).getTime();
};

const isExpired = (expiresAt, now = Date.now()) => {
  const expiry = parseExpiryDate(expiresAt);
  return !Number.isFinite(expiry) || expiry <= now;
};

const getRemainingTime = (expiresAt, now = Date.now()) => {
  const expiry = parseExpiryDate(expiresAt);
  if (!Number.isFinite(expiry)) return "Expiry unavailable";
  const remaining = expiry - now;
  if (remaining <= 0) return "Expired";

  const minutes = Math.ceil(remaining / 60000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours > 0) return rest ? `${hours}h ${rest}m left` : `${hours}h left`;
  return `${minutes}m left`;
};

const getMinutesUntilExpiry = (expiresAt) => {
  const expiry = parseExpiryDate(expiresAt);
  if (!Number.isFinite(expiry)) return null;
  return Math.max(0, Math.ceil((expiry - Date.now()) / 60000));
};

const readCart = () => {
  try {
    const value = JSON.parse(localStorage.getItem("cart") || "[]");
    if (!Array.isArray(value)) return [];
    return value
      .filter((item) => item && item.surplus_id != null)
      .map((item) => ({
        ...item,
        quantity: Math.max(1, Number(item.quantity || 1)),
      }));
  } catch {
    return [];
  }
};

export default function PublicDeals() {
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState(readCart);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [marketClosed, setMarketClosed] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [pulseItem, setPulseItem] = useState(null);
  const searchParams = new URLSearchParams(location.search);
  const searchQuery = (searchParams.get("search") || "")
    .trim()
    .toLowerCase();

  const saveCart = (nextCart) => {
    setCart(nextCart);
    localStorage.setItem("cart", JSON.stringify(nextCart));
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const loadDeals = async () => {
    try {
      setLoading(true);
      setError("");
      setMarketClosed(false);

      const response = await fetch(`${API_URL}/surplus/public`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.detail || "Failed to load marketplace");
      }

      if (!Array.isArray(data) && data?.message) {
        setMarketClosed(true);
        setItems([]);
        return;
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid marketplace response");
      }

      // Expired or sold-out listings are not offered to customers.
      setItems(
        data.filter(
          (item) =>
            !isExpired(item.expires_at) &&
            Number(item.quantity_available) > 0
        )
      );
    } catch (err) {
      console.error("Marketplace loading error:", err);
      setError(err.message || "Unable to load marketplace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeals();
  }, []);

  useEffect(() => {
    const restaurantId = location.state?.scrollToRestaurantId;
    if (restaurantId == null || loading) return;

    const target = Array.from(
      document.querySelectorAll("[data-restaurant-id]")
    ).find(
      (element) => element.dataset.restaurantId === String(restaurantId)
    );
    if (!target) return;

    target.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    navigate(
      `${location.pathname}${location.search}${location.hash}`,
      { replace: true, state: null }
    );
  }, [
    items,
    loading,
    location.hash,
    location.pathname,
    location.search,
    location.state,
    navigate,
  ]);

  const getCartQuantity = (itemId) => {
    const row = cart.find(
      (entry) => Number(entry.surplus_id) === Number(itemId)
    );
    return Number(row?.quantity || 0);
  };

  const changeCartQuantity = (item, delta) => {
    if (isExpired(item.expires_at)) {
      alert("Sorry, this food item has expired.");
      return;
    }

    const available = Number(item.quantity_available) || 0;
    const current = getCartQuantity(item.id);
    const nextQuantity = current + delta;

    if (delta > 0 && nextQuantity > available) {
      alert("No more stock available for this item.");
      return;
    }

    const nextCart = cart.filter(
      (entry) => Number(entry.surplus_id) !== Number(item.id)
    );

    if (nextQuantity > 0) {
      const existing = cart.find(
        (entry) => Number(entry.surplus_id) === Number(item.id)
      );

      nextCart.push(
        existing
          ? {
              ...existing,
              quantity: nextQuantity,
              quantity_available: available,
              expires_at: item.expires_at,
            }
          : {
              surplus_id: item.id,
              restaurant_id: item.restaurant_id,
              item: item.item,
              restaurant: item.restaurant_name || "Restaurant",
              restaurant_name: item.restaurant_name || "Restaurant",
              image: getImage(item.item),
              original_price: Number(item.original_price),
              discount_percentage: Number(item.discount_percentage),
              // Keep the property expected by the existing Checkout page.
              discount_price: Number(item.discounted_price),
              quantity: nextQuantity,
              quantity_available: available,
              expires_in_minutes: getMinutesUntilExpiry(item.expires_at),
              expires_at: item.expires_at,
            }
      );
    }

    saveCart(nextCart);

    if (delta > 0) {
      setPulseItem(item.id);
      window.setTimeout(() => setPulseItem(null), 550);
    }
  };

  const totalQuantity = useMemo(
    () => cart.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [cart]
  );

  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (sum, row) =>
          sum +
          Number(row.discount_price || 0) *
            Number(row.quantity || 0),
        0
      ),
    [cart]
  );

  const proceedToCheckout = () => {
    if (!cart.length) return;
    localStorage.setItem("cart", JSON.stringify(cart));
    navigate("/checkout");
  };

  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;

    return items.filter((item) => {
      const foodName = String(item.item || "").toLowerCase();
      const restaurantName = String(
        item.restaurant_name || ""
      ).toLowerCase();

      return (
        foodName.includes(searchQuery) ||
        restaurantName.includes(searchQuery)
      );
    });
  }, [items, searchQuery]);

  const restaurants = useMemo(
    () =>
      Object.values(
        filteredItems.reduce((groups, item) => {
          const id = item.restaurant_id ?? "restaurant";

          if (!groups[id]) {
            groups[id] = {
              id,
              name: item.restaurant_name || "Restaurant",
              items: [],
              lowestPrice: Number(item.discounted_price) || Infinity,
              totalQuantity: 0,
            };
          }

          groups[id].items.push(item);

          groups[id].lowestPrice = Math.min(
            groups[id].lowestPrice,
            Number(item.discounted_price) || Infinity
          );

          groups[id].totalQuantity += Number(
            item.quantity_available || 0
          );

          return groups;
        }, {})
      ),
    [filteredItems]
  );

  if (loading) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h2>Loading NightBite Deals...</h2>
          <p>Finding available surplus food.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h2>Unable to load deals</h2>
          <p style={errorText}>{error}</p>
          <button style={button} onClick={loadDeals}>Try Again</button>
        </div>
      </div>
    );
  }

  if (marketClosed || filteredItems.length === 0) {
    return (
      <div style={page}>
        <div style={messageCard}>
          <h1>🌙 NightBite Deals</h1>
          <h2>
            {marketClosed
              ? "Marketplace is currently closed"
              : "No active deals right now"}
          </h2>
          <p>Check again later for available surplus food.</p>
          <button style={secondaryButton} onClick={loadDeals}>
            Refresh Deals
          </button>
        </div>
        {cart.length > 0 && (
          <CartDock
            cart={cart}
            totalQuantity={totalQuantity}
            cartTotal={cartTotal}
            onCheckout={proceedToCheckout}
          />
        )}
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={marketHeader}>
        <h1 style={heading}>NightBite Deals</h1>
        <p style={subtitle}>
          Discover freshly prepared surplus food at exclusive discounted prices.
        </p>
      </div>

      {restaurants.map((restaurant) => (
        <section
          key={restaurant.id}
          style={restaurantSection}
          data-restaurant-id={restaurant.id}
        >
          <div className="nb-restaurant-header">
            <div className="nb-restaurant-info">
              <div className="nb-restaurant-title-row">
                <h2>{restaurant.name}</h2>

                <span className="nb-verified-badge">
                  ✓ VERIFIED
                </span>
              </div>

              <p>
                {restaurant.items.length} food listings
                <span> · </span>
                {restaurant.totalQuantity} portions available
              </p>
            </div>

            <div className="nb-restaurant-price">
              <span>DEALS FROM</span>
              <strong>
                ₹{restaurant.lowestPrice === Infinity
                  ? "—"
                  : restaurant.lowestPrice.toFixed(0)}
              </strong>
            </div>
          </div>

          <div style={grid}>
            {restaurant.items.map((item) => {
              const originalPrice = Number(item.original_price);
              const discountedPrice = Number(item.discounted_price);
              const discountPercentage = Number(item.discount_percentage);
              const available = Number(item.quantity_available);
              const quantity = getCartQuantity(item.id);
              const expired = isExpired(item.expires_at, now);
              const unavailable = expired || available <= 0;
              const image = getImage(item.item);

              return (
                <article key={item.id} style={card}>
                  {image ? (
                    <img
                      src={image}
                      alt={item.item}
                      style={foodImage}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                        const fallback = event.currentTarget.nextElementSibling;
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                  ) : null}

                  <div
                    style={{
                      ...imageFallback,
                      display: image ? "none" : "flex",
                    }}
                  >
                    <span>🍽️</span>
                    <small>Image coming soon</small>
                  </div>

                  <h3 style={foodName}>{item.item}</h3>

                  <div style={priceRow}>
                    <span style={oldPrice}>
                      ₹{Number.isFinite(originalPrice) ? originalPrice.toFixed(2) : "—"}
                    </span>
                    <strong style={discountedPriceStyle}>
                      ₹{Number.isFinite(discountedPrice) ? discountedPrice.toFixed(2) : "—"}
                    </strong>
                    <span style={discountBadge}>
                      {Number.isFinite(discountPercentage)
                        ? `${Math.round(discountPercentage)}% OFF`
                        : "DEAL"}
                    </span>
                  </div>

                  <p style={stockText}>{available} portions available</p>

                  <div
                    style={{
                      ...expiryText,
                      color: expired ? "#ff7777" : "#e4b85c",
                    }}
                  >
                    ⏳ {getRemainingTime(item.expires_at, now)}
                  </div>

                  {unavailable ? (
                    <button style={disabledButton} disabled>
                      {expired ? "Expired" : "Out of Stock"}
                    </button>
                  ) : quantity === 0 ? (
                    <button
                      style={button}
                      onClick={() => changeCartQuantity(item, 1)}
                    >
                      Add to Cart
                    </button>
                  ) : (
                    <div style={quantityControl}>
                      <button
                        style={quantityButton}
                        aria-label={`Remove one ${item.item}`}
                        onClick={() => changeCartQuantity(item, -1)}
                      >
                        −
                      </button>
                      <strong style={quantityValue}>{quantity}</strong>
                      <button
                        style={quantityButton}
                        aria-label={`Add one ${item.item}`}
                        disabled={quantity >= available}
                        onClick={() => changeCartQuantity(item, 1)}
                      >
                        +
                      </button>
                      {pulseItem === item.id && (
                        <span key={pulseItem} className="nb-added-pulse">
                          +1
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}

      {cart.length > 0 && (
        <CartDock
          cart={cart}
          totalQuantity={totalQuantity}
          cartTotal={cartTotal}
          onCheckout={proceedToCheckout}
        />
      )}

      <style>{`
        .nb-restaurant-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 22px 24px;
          margin-bottom: 20px;

          background:
            linear-gradient(
              110deg,
              rgba(216, 187, 119, 0.09),
              rgba(255, 255, 255, 0.015)
            );

          border: 1px solid rgba(216, 187, 119, 0.22);
          border-radius: 14px;
        }

        .nb-restaurant-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .nb-restaurant-title-row h2 {
          margin: 0;
          color: #e8dfca;
          font-size: 21px;
          font-weight: 700;
        }

        .nb-verified-badge {
          padding: 5px 9px;
          border: 1px solid rgba(216, 187, 119, 0.35);
          border-radius: 20px;
          color: #d8bb77;
          background: rgba(216, 187, 119, 0.08);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .nb-restaurant-info p {
          margin: 9px 0 0;
          color: #929292;
          font-size: 12px;
        }

        .nb-restaurant-price {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 5px;
        }

        .nb-restaurant-price span {
          color: #858585;
          font-size: 9px;
          letter-spacing: 1.3px;
          font-weight: 700;
        }

        .nb-restaurant-price strong {
          color: #d8bb77;
          font-size: 23px;
        }

        @media (max-width: 600px) {
          .nb-restaurant-header {
            padding: 17px;
            align-items: flex-start;
          }

          .nb-restaurant-title-row h2 {
            font-size: 17px;
          }

          .nb-restaurant-price strong {
            font-size: 19px;
          }
        }

        @keyframes nbAddedPulse {
          0% { opacity: 0; transform: translateY(7px) scale(.8); }
          35% { opacity: 1; transform: translateY(-5px) scale(1.12); }
          100% { opacity: 0; transform: translateY(-19px) scale(1); }
        }
        .nb-added-pulse {
          position: absolute;
          right: 4px;
          top: -19px;
          color: #f0ca73;
          font-weight: 800;
          font-size: 13px;
          pointer-events: none;
          animation: nbAddedPulse .55s ease-out forwards;
        }
        .nb-cart-dock button:focus-visible,
        .nb-quantity-control button:focus-visible {
          outline: 2px solid #fff0bd;
          outline-offset: 3px;
        }
        @media (max-width: 640px) {
          .nb-cart-dock {
            width: calc(100% - 24px) !important;
            min-height: 58px !important;
            bottom: 10px !important;
            padding: 8px 10px !important;
            gap: 8px !important;
          }
          .nb-cart-thumbnails img,
          .nb-cart-thumbnails .nb-thumb-fallback {
            width: 38px !important;
            height: 38px !important;
          }
          .nb-cart-total {
            font-size: 16px !important;
          }
          .nb-cart-checkout {
            padding: 11px 12px !important;
            font-size: 12px !important;
          }
          .nb-cart-meta {
            font-size: 11px !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .nb-added-pulse { animation: none; }
        }
      `}</style>
    </div>
  );
}

function CartDock({ cart, totalQuantity, cartTotal, onCheckout }) {
  const visibleItems = cart.slice(0, 4);
  const extraItems = Math.max(0, cart.length - visibleItems.length);

  return (
    <aside className="nb-cart-dock" style={cartDock} aria-label="Shopping cart">
      <div className="nb-cart-thumbnails" style={thumbnailStack}>
        {visibleItems.map((item, index) => {
          const image = item.image || getImage(item.item);
          return (
            <div
              key={item.surplus_id}
              title={`${item.item} × ${item.quantity}`}
              style={{
                ...thumbnailWrap,
                marginLeft: index === 0 ? 0 : -17,
                zIndex: visibleItems.length - index,
              }}
            >
              {image ? (
                <img src={image} alt={item.item} style={thumbnailImage} />
              ) : (
                <span className="nb-thumb-fallback" style={thumbnailFallback}>
                  🍽️
                </span>
              )}
            </div>
          );
        })}
        {extraItems > 0 && (
          <span style={extraCount}>+{extraItems}</span>
        )}
      </div>

      <div style={dockDivider} />

      <div style={dockDetails}>
        <strong style={dockTitle}>🛒 Your Cart</strong>
        <span className="nb-cart-meta" style={dockMeta}>
          {cart.length} {cart.length === 1 ? "item" : "items"} · {totalQuantity} portions
        </span>
      </div>

      <div style={dockDivider} />

      <strong className="nb-cart-total" style={dockTotal}>
        ₹{cartTotal.toFixed(2)}
      </strong>

      <button
        className="nb-cart-checkout"
        style={dockCheckoutButton}
        onClick={onCheckout}
      >
        View Cart / Checkout →
      </button>
    </aside>
  );
}

/* -------------------- STYLES -------------------- */

const page = {
  minHeight: "100vh",
  padding: "110px 45px 155px",
  background: "#0b0b0b",
  color: "#fff",
  boxSizing: "border-box",
};

const marketHeader = { marginBottom: 40 };
const heading = {
  fontSize: 34,
  fontWeight: 800,
  color: "#d8bb77",
  marginBottom: 10,
};
const subtitle = { color: "#aaa", fontSize: 15 };
const restaurantSection = { marginBottom: 45 };
const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(235px, 1fr))",
  gap: 22,
};
const card = {
  background: "linear-gradient(145deg, #1d1d1d, #111)",
  padding: 15,
  borderRadius: 17,
  border: "1px solid rgba(198,164,90,0.15)",
  textAlign: "left",
  boxSizing: "border-box",
};
const foodImage = {
  width: "100%",
  height: 155,
  objectFit: "cover",
  borderRadius: 12,
};
const imageFallback = {
  width: "100%",
  height: 155,
  borderRadius: 12,
  background: "linear-gradient(145deg, #292319, #171717)",
  border: "1px solid rgba(198,164,90,0.18)",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  color: "#c6a45a",
  fontSize: 28,
};
const foodName = {
  fontSize: 18,
  margin: "16px 0 12px",
  color: "#fff",
};
const priceRow = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 10,
  marginBottom: 8,
};
const oldPrice = {
  color: "#888",
  textDecoration: "line-through",
  fontSize: 14,
};
const discountedPriceStyle = {
  color: "#d8bb77",
  fontSize: 22,
  fontWeight: 800,
};
const discountBadge = {
  display: "inline-block",
  padding: "5px 9px",
  background: "rgba(198,164,90,0.13)",
  color: "#d8bb77",
  border: "1px solid rgba(198,164,90,0.3)",
  borderRadius: 6,
  fontSize: 11,
  fontWeight: 800,
};
const stockText = {
  color: "#aaa",
  fontSize: 13,
  marginTop: 15,
  marginBottom: 10,
};
const expiryText = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 13,
  marginBottom: 15,
};
const button = {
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
const disabledButton = {
  ...button,
  background: "#333",
  color: "#999",
  cursor: "not-allowed",
};
const quantityControl = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 20,
  position: "relative",
  padding: 7,
  borderRadius: 10,
  background: "rgba(216,187,119,0.10)",
  border: "1px solid rgba(216,187,119,0.35)",
};
const quantityButton = {
  width: 36,
  height: 36,
  border: "none",
  borderRadius: 8,
  background: "linear-gradient(135deg, #d8bb77, #a77e32)",
  color: "#111",
  fontSize: 22,
  fontWeight: 800,
  cursor: "pointer",
};
const quantityValue = {
  color: "#fff",
  minWidth: 20,
  textAlign: "center",
  fontSize: 17,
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
const errorText = { color: "#ff6666", marginBottom: 20 };
const secondaryButton = {
  ...button,
  width: "auto",
  marginTop: 15,
  background: "#292319",
  color: "#d8bb77",
  border: "1px solid rgba(198,164,90,0.3)",
};

/* Compact floating horizontal cart dock */
const cartDock = {
  position: "fixed",
  left: "50%",
  bottom: 18,
  transform: "translateX(-50%)",
  zIndex: 1000,
  width: "min(540px, calc(100% - 32px))",
  minHeight: 68,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "9px 13px",
  borderRadius: 999,
  background: "rgba(12, 12, 11, 0.97)",
  border: "1.5px solid #c6a45a",
  boxShadow:
    "0 8px 34px rgba(0,0,0,0.55), 0 0 20px rgba(198,164,90,0.12)",
  backdropFilter: "blur(14px)",
  boxSizing: "border-box",
};
const thumbnailStack = {
  display: "flex",
  alignItems: "center",
  flexShrink: 0,
  paddingLeft: 3,
};
const thumbnailWrap = {
  width: 40,
  height: 40,
  borderRadius: "50%",
  overflow: "hidden",
  border: "2px solid #d8bb77",
  background: "#25221b",
  position: "relative",
  flexShrink: 0,
};
const thumbnailImage = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};
const thumbnailFallback = {
  width: 40,
  height: 40,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 22,
};
const extraCount = {
  width: 42,
  height: 42,
  marginLeft: -12,
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  background: "#292319",
  color: "#f0ca73",
  border: "1px solid #c6a45a",
  fontWeight: 800,
  zIndex: 0,
};
const dockDivider = {
  width: 1,
  height: 48,
  background: "rgba(198,164,90,0.35)",
  flexShrink: 0,
};
const dockDetails = {
  display: "flex",
  flexDirection: "column",
  gap: 5,
  minWidth: 0,
  flex: 1,
};
const dockTitle = { color: "#fff", fontSize: 18, whiteSpace: "nowrap" };
const dockMeta = { color: "#c9c1ae", fontSize: 13, whiteSpace: "nowrap" };
const dockTotal = {
  color: "#f4d17e",
  fontSize: 23,
  whiteSpace: "nowrap",
  flexShrink: 0,
};
const dockCheckoutButton = {
  padding: "14px 21px",
  border: "none",
  borderRadius: 999,
  background: "linear-gradient(135deg, #f0cf7d, #b88b39)",
  color: "#17130a",
  fontWeight: 800,
  fontSize: 14,
  whiteSpace: "nowrap",
  cursor: "pointer",
  flexShrink: 0,
};