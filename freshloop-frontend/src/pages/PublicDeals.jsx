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
  const [cartNotice, setCartNotice] = useState("");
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
    // Prevent mixing food from different restaurants in one cart.
    if (delta > 0 && cart.length > 0) {
      const isDifferentRestaurant = cart.some(
        (entry) =>
          String(entry.restaurant_id) !== String(item.restaurant_id)
      );

      if (isDifferentRestaurant) {
        setCartNotice(
          "Your cart already has items from another restaurant. Remove them to start this order."
        );

        window.clearTimeout(window.nbCartNoticeTimer);

        window.nbCartNoticeTimer = window.setTimeout(() => {
          setCartNotice("");
        }, 4000);

        return;
      }
    }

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
      <div className="nb-market-hero">
        <div className="nb-market-copy">
          <span className="nb-eyebrow">GOOD FOOD. SMARTER CHOICES.</span>

          <h1>
            Tonight's <span>best bites.</span>
          </h1>

          <p>
            Discover freshly prepared surplus food from nearby restaurants,
            available at prices worth coming back for.
          </p>

          <div className="nb-market-stats">
            <div>
              <strong>{restaurants.length}</strong>
              <span>Restaurants</span>
            </div>

            <div>
              <strong>{filteredItems.length}</strong>
              <span>Available deals</span>
            </div>

            <div>
              <strong>
                ₹{Math.min(
                  ...filteredItems.map((item) =>
                    Number(item.discounted_price)
                  )
                ).toFixed(0)}
              </strong>
              <span>Deals starting at</span>
            </div>
          </div>
        </div>

        <div className="nb-hero-decoration" aria-hidden="true">
          <span>NB</span>
          <small>LESS WASTE. MORE TASTE.</small>
        </div>
      </div>

      {restaurants.map((restaurant) => (
        <section
          key={restaurant.id}
          style={restaurantSection}
          data-restaurant-id={restaurant.id}
        >
          <div className="nb-restaurant-heading">
            <div className="nb-restaurant-identity">
              <span className="nb-restaurant-label">AVAILABLE AT</span>

              <h2>{restaurant.name}</h2>

              <div className="nb-restaurant-meta">
                <span>{restaurant.items.length} dishes</span>
                <span className="nb-meta-separator">•</span>
                <span>{restaurant.totalQuantity} portions available</span>
              </div>
            </div>

            <div className="nb-deal-summary">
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
                <article className="nb-food-card" key={item.id}>
                  <div className="nb-food-visual">
                    {image ? (
                      <img
                        src={image}
                        alt={item.item}
                        className="nb-food-image"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          const fallback =
                            event.currentTarget.nextElementSibling;
                          if (fallback) fallback.style.display = "flex";
                        }}
                      />
                    ) : null}

                    <div
                      className="nb-food-fallback"
                      style={{ display: image ? "none" : "flex" }}
                    >
                      <span>✦</span>
                      <small>Food image unavailable</small>
                    </div>

                    <span className="nb-food-discount">
                      {Number.isFinite(discountPercentage)
                        ? `${Math.round(discountPercentage)}% OFF`
                        : "SPECIAL DEAL"}
                    </span>
                  </div>

                  <div className="nb-food-content">
                    <div className="nb-food-title-row">
                      <h3>{item.item}</h3>
                      <span className="nb-food-availability">
                        {available} LEFT
                      </span>
                    </div>

                    <div className="nb-food-price-row">
                      <strong>
                        ₹{Number.isFinite(discountedPrice)
                          ? discountedPrice.toFixed(2)
                          : "—"}
                      </strong>

                      <span>
                        ₹{Number.isFinite(originalPrice)
                          ? originalPrice.toFixed(2)
                          : "—"}
                      </span>
                    </div>

                    <div className="nb-food-expiry">
                      <span>◷</span>
                      {getRemainingTime(item.expires_at, now)}
                    </div>

                    <div className="nb-food-action">
                      {unavailable ? (
                        <button className="nb-food-disabled" disabled>
                          {expired ? "Expired" : "Sold Out"}
                        </button>
                      ) : quantity === 0 ? (
                        <button
                          className="nb-food-add"
                          onClick={() => changeCartQuantity(item, 1)}
                        >
                          Add to cart <span>+</span>
                        </button>
                      ) : (
                        <div className="nb-food-quantity">
                          <button
                            aria-label={`Remove one ${item.item}`}
                            onClick={() => changeCartQuantity(item, -1)}
                          >
                            −
                          </button>

                          <strong>{quantity}</strong>

                          <button
                            aria-label={`Add one ${item.item}`}
                            disabled={quantity >= available}
                            onClick={() => changeCartQuantity(item, 1)}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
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

      {cartNotice && (
        <div className="nb-cart-notice" role="alert">
          <span className="nb-notice-icon">!</span>
          <span>{cartNotice}</span>
          <button
            type="button"
            onClick={() => setCartNotice("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <style>{`
        .nb-market-hero {
          position: relative;
          min-height: 185px;
          padding: 27px 34px;
          margin-bottom: 32px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          overflow: hidden;
          border: 1px solid rgba(216,187,119,.16);
          border-radius: 15px;
          background:
            radial-gradient(ellipse at 85% 40%, rgba(181,145,72,.09), transparent 40%),
            #121210;
        }

        .nb-market-copy {
          max-width: 650px;
          position: relative;
          z-index: 1;
        }

        .nb-eyebrow {
          color: #c8aa68;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
        }

        .nb-market-copy h1 {
          margin: 10px 0 8px;
          color: #f4f0e8;
          font-size: clamp(29px, 3vw, 40px);
          line-height: 1.15;
          letter-spacing: -1.3px;
        }

        .nb-market-copy h1 span {
          color: #d8bb77;
        }

        .nb-market-copy > p {
          max-width: 470px;
          color: #aaa69d;
          font-size: 12px;
          line-height: 1.65;
        }

        .nb-market-stats {
          display: flex;
          gap: 27px;
          margin-top: 20px;
        }

        .nb-market-stats div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .nb-market-stats strong {
          color: #e6d2a0;
          font-size: 16px;
        }

        .nb-market-stats span {
          color: #88847b;
          font-size: 10px;
        }

        .nb-hero-decoration {
          width: 125px;
          height: 125px;
          flex-shrink: 0;
          margin-right: 25px;
          border: 1px solid rgba(216,187,119,.24);
          border-radius: 50%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: radial-gradient(circle,rgba(216,187,119,.09),transparent 70%);
        }

        .nb-hero-decoration span {
          color: rgba(216,187,119,.72);
          font-family: Georgia,serif;
          font-size: 48px;
          letter-spacing: -8px;
        }

        .nb-hero-decoration small {
          color: #a69a7b;
          font-size: 8px;
          letter-spacing: 1.5px;
        }

        .nb-restaurant-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 0 2px 15px;
          margin-bottom: 19px;
          border-bottom: 1px solid #292820;
          background: transparent;
          border-radius: 0;
        }

        .nb-restaurant-identity {
          min-width: 0;
        }

        .nb-restaurant-label {
          display: block;
          margin-bottom: 6px;
          color: #9c895b;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .nb-restaurant-identity h2 {
          margin: 0;
          color: #f1eee6;
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -.4px;
        }

        .nb-restaurant-meta {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 7px;
          color: #85837c;
          font-size: 11px;
        }

        .nb-meta-separator {
          color: #c4a45f;
        }

        .nb-deal-summary {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 13px;
          border: 1px solid rgba(216,187,119,.18);
          border-radius: 8px;
          background: rgba(216,187,119,.045);
        }

        .nb-deal-summary span {
          color: #918b7c;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .nb-deal-summary strong {
          color: #dfc37e;
          font-size: 19px;
        }

        .nb-food-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid #282720;
          border-radius: 12px;
          background: #151512;
          transition: transform .2s ease, border-color .2s ease;
        }

        .nb-food-card:hover {
          transform: translateY(-3px);
          border-color: rgba(216,187,119,.4);
        }

        .nb-food-visual {
          position: relative;
          height: 165px;
          overflow: hidden;
          background: #201e18;
        }

        .nb-food-image {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .4s ease;
        }

        .nb-food-card:hover .nb-food-image {
          transform: scale(1.045);
        }

        .nb-food-fallback {
          width: 100%;
          height: 100%;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;
          color: #c6a45a;
        }

        .nb-food-fallback span {
          font-size: 42px;
        }

        .nb-food-fallback small {
          color: #8c8677;
          font-size: 11px;
        }

        .nb-food-discount {
          position: absolute;
          top: 13px;
          left: 13px;
          padding: 7px 10px;
          border-radius: 5px;
          background: #d8bb77;
          color: #15130e;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: .5px;
        }

        .nb-food-content {
          padding: 14px;
        }

        .nb-food-title-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .nb-food-title-row h3 {
          margin: 0;
          color: #f0ede6;
          font-size: 15px;
          line-height: 1.35;
          font-weight: 700;
        }

        .nb-food-availability {
          flex-shrink: 0;
          color: #8eaa8b;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .5px;
        }

        .nb-food-price-row {
          display: flex;
          align-items: baseline;
          gap: 9px;
          margin-top: 12px;
        }

        .nb-food-price-row strong {
          color: #e4c77f;
          font-size: 21px;
          font-weight: 800;
        }

        .nb-food-price-row span {
          color: #77746d;
          font-size: 12px;
          text-decoration: line-through;
        }

        .nb-food-expiry {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-top: 11px;
          color: #bba875;
          font-size: 11px;
        }

        .nb-food-expiry span {
          font-size: 16px;
        }

        .nb-food-action {
          margin-top: 14px;
        }

        .nb-food-add {
          width: 100%;
          min-height: 39px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 15px;
          border: 1px solid #d8bb77;
          border-radius: 8px;
          background: #d8bb77;
          color: #17140e;
          font-size: 12px;
          font-weight: 800;
          transition: background .2s ease;
        }

        .nb-food-add:hover {
          background: #ead49d;
        }

        .nb-food-add span {
          font-size: 21px;
        }

        .nb-food-quantity {
          min-height: 39px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 4px;
          border: 1px solid rgba(216,187,119,.35);
          border-radius: 8px;
          background: rgba(216,187,119,.08);
        }

        .nb-food-quantity button {
          width: 36px;
          height: 35px;
          border: 0;
          border-radius: 6px;
          background: #d8bb77;
          color: #17140e;
          font-size: 21px;
          font-weight: 700;
        }

        .nb-food-quantity button:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .nb-food-quantity strong {
          color: #f2e5c5;
          font-size: 16px;
        }

        .nb-food-disabled {
          width: 100%;
          min-height: 39px;
          border: 1px solid #38352d;
          border-radius: 8px;
          background: #24231e;
          color: #77746d;
          font-weight: 700;
          font-size: 12px;
        }

        .nb-cart-notice {
          position: fixed;
          top: 88px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 1200;
          width: min(480px,calc(100% - 30px));
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 15px 17px;
          border: 1px solid rgba(216,187,119,.35);
          border-radius: 12px;
          background: #191813;
          color: #eee8d9;
          box-shadow: 0 15px 45px rgba(0,0,0,.5);
          font-size: 13px;
          line-height: 1.5;
          animation: nbNoticeIn .22s ease-out;
        }

        .nb-notice-icon {
          width: 25px;
          height: 25px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: rgba(216,187,119,.15);
          color: #e4c77f;
          font-weight: 900;
        }

        .nb-cart-notice button {
          margin-left: auto;
          border: 0;
          background: transparent;
          color: #aaa;
          font-size: 22px;
        }

        @keyframes nbNoticeIn {
          from { opacity: 0; transform: translate(-50%,-8px); }
          to { opacity: 1; transform: translate(-50%,0); }
        }

        @media (max-width: 600px) {
          .nb-restaurant-heading {
            align-items: flex-start;
          }

          .nb-restaurant-identity h2 {
            font-size: 17px;
          }

          .nb-restaurant-meta {
            flex-wrap: wrap;
            gap: 5px;
          }

          .nb-deal-summary {
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
            padding: 8px;
          }
        }

        @media (max-width: 640px) {
          .nb-market-hero {
            min-height: auto;
            padding: 27px 22px;
            margin-bottom: 34px;
          }

          .nb-hero-decoration {
            display: none;
          }

          .nb-market-stats {
            gap: 20px;
            flex-wrap: wrap;
          }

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

        .nb-cart-dock button:focus-visible,
        .nb-food-quantity button:focus-visible {
          outline: 2px solid #fff0bd;
          outline-offset: 3px;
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
  padding: "96px clamp(20px, 4vw, 64px) 150px",
  background: "#0b0b09",
  color: "#f5f2ea",
  boxSizing: "border-box",
};

const restaurantSection = {
  marginBottom: 48,
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(235px, 270px))",
  alignItems: "stretch",
  gap: 18,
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
  color: "#ff7777",
  marginBottom: 20,
};

const secondaryButton = {
  marginTop: 15,
  padding: "12px 20px",
  border: "1px solid rgba(216,187,119,.3)",
  borderRadius: 8,
  background: "#292319",
  color: "#d8bb77",
  fontWeight: 700,
  cursor: "pointer",
};

const button = {
  padding: "12px 15px",
  border: 0,
  borderRadius: 8,
  background: "#d8bb77",
  color: "#111",
  fontWeight: 800,
  cursor: "pointer",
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