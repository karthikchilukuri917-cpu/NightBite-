import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AddressManager from "../components/AddressManager";
import {
  getCustomerToken,
  clearCustomerSession,
} from "../utils/session";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const EMPTY_PROFILE = {
  name: "",
  email: "",
  mobile: "",
  address: "",
};

const EMPTY_PASSWORD = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};

const SECTIONS = [
  ["overview", "Overview", "◈"],
  ["profile", "My Profile", "◉"],
  ["orders", "My Orders", "▤"],
  ["active", "Active Orders", "↗"],
  ["addresses", "Saved Addresses", "⌖"],
  ["settings", "Account Settings", "⚙"],
];

const SECTION_TITLES = Object.fromEntries(
  SECTIONS.map(([id, label]) => [id, label])
);

function getToken() {
  return (getCustomerToken() || "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(text || "Unexpected server response.");
  }
}

function getOrderStatus(order) {
  return String(order.status || "PLACED")
    .trim()
    .toUpperCase()
    .replaceAll(" ", "_");
}

const ACTIVE_ORDER_STATUSES = [
  "PLACED",
  "PAID",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
];

function isActiveOrder(order) {
  return ACTIVE_ORDER_STATUSES.includes(getOrderStatus(order));
}

function formatStatus(status) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const ORDER_STEPS = [
  "Order Placed",
  "Order Accepted",
  "Preparing Food",
  "Out for Delivery",
  "Delivered",
];

const ORDER_PROGRESS = {
  PLACED: 1,
  PAID: 1,
  ACCEPTED: 2,
  PREPARING: 3,
  OUT_FOR_DELIVERY: 4,
  DELIVERED: 5,
};

function getOrderProgress(status) {
  return ORDER_PROGRESS[status] || 0;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

function OrderCard({ order, onTrack, onOrderAgain, reordering }) {
  const status = getOrderStatus(order);
  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <article className="cd-order-card">
      <div className="cd-order-heading">
        <div>
          <strong>Order #{order.id}</strong>
          <span>
            {order.restaurant_name ||
              `Restaurant #${order.restaurant_id}`}
          </span>
          <span>{formatDate(order.created_at)}</span>
        </div>
        <span className={`cd-status cd-status-${status.toLowerCase()}`}>
          {formatStatus(status)}
        </span>
      </div>

      {status === "CANCELLED" ? (
        <div className="cd-order-cancelled">
          This order was cancelled.
        </div>
      ) : (
        <div className="cd-order-progress">
          <div className="cd-progress-track">
            {ORDER_STEPS.map((step, index) => {
              const stepNumber = index + 1;
              const progress = getOrderProgress(status);
              const completed = stepNumber < progress;
              const current = stepNumber === progress;

              return (
                <div
                  key={step}
                  className={`cd-progress-step ${
                    completed ? "is-completed" : ""
                  } ${current ? "is-current" : ""}`}
                >
                  <span className="cd-progress-dot">
                    {completed ? "✓" : stepNumber}
                  </span>
                  <span className="cd-progress-label">
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="cd-order-items">
        {items.length > 0 ? (
          items.map((item, index) => (
            <div
              className="cd-order-item"
              key={item.id || `${order.id}-${index}`}
            >
              <span>
                {item.item_name || `Surplus item #${item.surplus_id}`}
              </span>
              <span>× {item.quantity}</span>
            </div>
          ))
        ) : (
          <p className="cd-muted">No item details were returned.</p>
        )}
      </div>

      <div className="cd-order-footer">
        <strong>
          Total: ₹{Number(order.total_price || 0).toFixed(2)}
        </strong>
        <div className="cd-order-actions">
          {isActiveOrder(order) && (
            <button
              type="button"
              className="cd-button cd-button-secondary"
              onClick={() => onTrack(order)}
            >
              Track order
            </button>
          )}
          <button
            type="button"
            className="cd-button cd-button-primary"
            disabled={reordering}
            onClick={() => onOrderAgain(order)}
          >
            {reordering ? "Checking availability..." : "Order again"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const handleSessionExpired = useCallback(() => {
    if (authExpiredRef.current) return;

    authExpiredRef.current = true;

    clearCustomerSession();

    setProfileError("Your session has expired. Please sign in again.");
    setOrdersError("Your session has expired. Please sign in again.");

    navigate("/login", { replace: true });
  }, [navigate]);
  const [section, setSection] = useState(
    location.state?.section || "overview"
  );
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({ ...EMPTY_PROFILE });
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [orderSort, setOrderSort] = useState("NEWEST");
  const previousOrderStatuses = useRef({});
  const authExpiredRef = useRef(false);
  const [orderStatusNotice, setOrderStatusNotice] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [notice]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ ...EMPTY_PASSWORD });
  const [savingPassword, setSavingPassword] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [reorderingId, setReorderingId] = useState(null);

  const loadProfile = useCallback(async () => {
    const token = getToken();

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setProfileLoading(true);
    setProfileError("");

    try {
      const response = await fetch(`${API_URL}/customer/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load your profile.");
      }

      setProfile(data);
      setProfileForm({
        name: data.name || "",
        email: data.email || "",
        mobile: data.mobile || "",
        address: data.address || "",
      });
    } catch (error) {
      setProfileError(error.message || "Unable to load your profile.");
    } finally {
      setProfileLoading(false);
    }
  }, [navigate, handleSessionExpired]);

  const loadOrders = useCallback(async (silent = false) => {
    const token = getToken();

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (!silent) {
      setOrdersLoading(true);
      setOrdersError("");
    }

    try {
      const response = await fetch(`${API_URL}/orders/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load your orders.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid order data received from the server.");
      }

      const currentStatuses = {};

      data.forEach((order) => {
        const orderId = String(order.id);
        const currentStatus = getOrderStatus(order);
        const previousStatus = previousOrderStatuses.current[orderId];

        currentStatuses[orderId] = currentStatus;

        // Notify only when an already-loaded order changes status.
        if (previousStatus && previousStatus !== currentStatus) {
          const messages = {
            ACCEPTED: `Order #${order.id} has been accepted by the restaurant.`,
            PREPARING: `Order #${order.id} is now being prepared.`,
            OUT_FOR_DELIVERY: `Order #${order.id} is out for delivery!`,
            DELIVERED: `Order #${order.id} has been delivered.`,
            CANCELLED: `Order #${order.id} was cancelled.`,
          };

          if (messages[currentStatus]) {
            setOrderStatusNotice(messages[currentStatus]);
          }
        }
      });

      previousOrderStatuses.current = currentStatuses;
      setOrders(data);
    } catch (error) {
      setOrdersError(error.message || "Unable to load your orders.");
    } finally {
      if (!silent) {
        setOrdersLoading(false);
      }
    }
  }, [navigate, handleSessionExpired]);

  useEffect(() => {
    if (!getToken()) {
      navigate("/login", { replace: true });
      return;
    }

    loadProfile();
    loadOrders();
  }, [loadOrders, loadProfile, navigate]);

  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (
        !authExpiredRef.current &&
        document.visibilityState === "visible"
      ) {
        loadOrders(true);
      }
    }, 5000);

    return () => clearInterval(refreshInterval);
  }, [loadOrders]);

  const activeOrders = useMemo(
    () => orders.filter(isActiveOrder),
    [orders]
  );
  const deliveredOrders = useMemo(
    () => orders.filter((order) => getOrderStatus(order) === "DELIVERED"),
    [orders]
  );
  const cancelledOrders = useMemo(
    () => orders.filter((order) => getOrderStatus(order) === "CANCELLED"),
    [orders]
  );
  const orderSummary = useMemo(() => ({
    total: orders.length,
    active: activeOrders.length,
    delivered: deliveredOrders.length,
    cancelled: cancelledOrders.length,
  }), [orders, activeOrders, deliveredOrders, cancelledOrders]);
  const recentActivity = useMemo(() => {
    return [...orders]
      .sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      )
      .slice(0, 5);
  }, [orders]);
  const totalSpent = useMemo(
    () =>
      orders
        .filter((order) => getOrderStatus(order) !== "CANCELLED")
        .reduce(
          (total, order) =>
            total + Number(order.total_price || 0),
          0
        ),
    [orders]
  );
  const displayedOrders = useMemo(() => {
    let result =
      section === "active"
        ? activeOrders
        : section === "overview"
          ? orders.slice(0, 3)
          : orders;

    if (section === "orders") {
      if (orderFilter === "ACTIVE") {
        result = result.filter(isActiveOrder);
      } else if (orderFilter === "DELIVERED") {
        result = result.filter(
          (order) => getOrderStatus(order) === "DELIVERED"
        );
      } else if (orderFilter === "CANCELLED") {
        result = result.filter(
          (order) => getOrderStatus(order) === "CANCELLED"
        );
      } else if (orderFilter !== "ALL") {
        result = result.filter(
          (order) => getOrderStatus(order) === orderFilter
        );
      }

      const query = orderSearch.trim().toLowerCase();

      if (query) {
        result = result.filter((order) =>
          String(order.id).toLowerCase().includes(query)
        );
      }
    }

    const sortedResult = [...result];

    switch (orderSort) {
      case "OLDEST":
        sortedResult.sort(
          (a, b) =>
            new Date(a.created_at || 0) -
            new Date(b.created_at || 0)
        );
        break;

      case "PRICE_HIGH":
        sortedResult.sort(
          (a, b) =>
            Number(b.total_price || 0) -
            Number(a.total_price || 0)
        );
        break;

      case "PRICE_LOW":
        sortedResult.sort(
          (a, b) =>
            Number(a.total_price || 0) -
            Number(b.total_price || 0)
        );
        break;

      default:
        sortedResult.sort(
          (a, b) =>
            new Date(b.created_at || 0) -
            new Date(a.created_at || 0)
        );
    }

    return sortedResult;
  }, [section, activeOrders, orders, orderFilter, orderSearch, orderSort]);

  const saveProfile = async (event) => {
    event.preventDefault();

    const normalizedProfile = {
      name: profileForm.name.trim(),
      email: profileForm.email.trim().toLowerCase(),
      mobile: profileForm.mobile.trim(),
      address: profileForm.address.trim(),
    };

    // Name validation
    if (!normalizedProfile.name) {
      setProfileError("Name cannot be empty.");
      return;
    }

    // Email validation
    const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

    if (!emailPattern.test(normalizedProfile.email)) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    // Mobile validation
    if (normalizedProfile.mobile) {
      if (!/^[+0-9\s()-]+$/.test(normalizedProfile.mobile)) {
        setProfileError("Mobile number contains invalid characters.");
        return;
      }

      const digits = normalizedProfile.mobile.replace(/\D/g, "");

      if (digits.length < 7 || digits.length > 15) {
        setProfileError("Mobile number must contain 7–15 digits.");
        return;
      }
    }

    const token = getToken();

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setSavingProfile(true);
    setProfileError("");
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/customer/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(normalizedProfile),
      });
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update your profile.");
      }

      setProfile(data);
      setProfileForm({
        name: data.name || "",
        email: data.email || "",
        mobile: data.mobile || "",
        address: data.address || "",
      });
      const updatedUser = {
        ...(JSON.parse(
          localStorage.getItem("customer_user") ||
          localStorage.getItem("user") ||
          "null"
        ) || {}),
        role: "customer",
        name: data.name,
        email: data.email,
        mobile: data.mobile,
      };

      localStorage.setItem("customer_user", JSON.stringify(updatedUser));
      localStorage.setItem("user", JSON.stringify(updatedUser));

      window.dispatchEvent(new Event("nightbite:customer-profile-updated"));
      setEditingProfile(false);
      setNotice("Profile updated successfully.");
    } catch (error) {
      setProfileError(error.message || "Unable to update your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    const token = getToken();

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setActionError("The new password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);
    setActionError("");
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/customer/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: passwordForm.current_password,
          new_password: passwordForm.new_password,
        }),
      });
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update your password.");
      }

      setPasswordForm({ ...EMPTY_PASSWORD });
      setShowPasswordForm(false);
      setNotice(data.message || "Password updated successfully.");
    } catch (error) {
      setActionError(error.message || "Unable to update your password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const trackOrder = (order) => {
    localStorage.setItem("latestOrder", JSON.stringify(order));
    navigate("/tracking");
  };

  const orderAgain = async (order) => {
    setReorderingId(order.id);
    setActionError("");
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/surplus/public`);
      const listings = await readResponse(response);

      if (!response.ok) {
        throw new Error(listings.detail || "Unable to check item availability.");
      }

      if (!Array.isArray(listings)) {
        throw new Error("Invalid marketplace data received from the server.");
      }

      const listingsById = new Map(
        listings.map((listing) => [Number(listing.id), listing])
      );
      const availableCart = [];
      let unavailableCount = 0;

      for (const previousItem of order.items || []) {
        const listing = listingsById.get(Number(previousItem.surplus_id));
        const available = Number(listing?.quantity_available || 0);

        if (!listing || available <= 0) {
          unavailableCount += 1;
          continue;
        }

        const previousQuantity = Math.max(
          1,
          Number(previousItem.quantity) || 1
        );
        const quantity = Math.min(previousQuantity, available);

        if (quantity < previousQuantity) {
          unavailableCount += 1;
        }

        availableCart.push({
          surplus_id: listing.id,
          restaurant_id: listing.restaurant_id,
          item: listing.item,
          restaurant: listing.restaurant_name || "Restaurant",
          restaurant_name: listing.restaurant_name || "Restaurant",
          original_price: Number(listing.original_price),
          discount_percentage: Number(listing.discount_percentage),
          discount_price: Number(listing.discounted_price),
          quantity,
          quantity_available: available,
          expires_at: listing.expires_at,
        });
      }

      if (availableCart.length === 0) {
        throw new Error("None of the items from this order are currently available.");
      }

      let existingCart;

      try {
        existingCart = JSON.parse(localStorage.getItem("cart") || "[]");
      } catch {
        throw new Error("Your current cart data is invalid. Please clear it before reordering.");
      }

      if (!Array.isArray(existingCart)) {
        throw new Error("Your current cart data is invalid. Please clear it before reordering.");
      }

      if (
        existingCart.length > 0 &&
        !window.confirm("Replace your current cart with these items?")
      ) {
        return;
      }

      localStorage.setItem("cart", JSON.stringify(availableCart));

      if (unavailableCount > 0) {
        window.alert(
          `${unavailableCount} item${unavailableCount === 1 ? " was" : "s were"} unavailable or had reduced stock. Available items were added to your cart.`
        );
      }

      navigate("/checkout");
    } catch (error) {
      setActionError(error.message || "Unable to reorder these items.");
    } finally {
      setReorderingId(null);
    }
  };

  const logout = () => {
    clearCustomerSession();
    localStorage.removeItem("name");
    localStorage.removeItem("userType");
    localStorage.removeItem("cart");
    navigate("/login", { replace: true });
  };

  const cancelProfileEdit = () => {
    setProfileForm({
      name: profile?.name || "",
      email: profile?.email || "",
      mobile: profile?.mobile || "",
      address: profile?.address || "",
    });
    setEditingProfile(false);
    setProfileError("");
  };

  const renderOrders = () => {
    if (ordersLoading) {
      return <p className="cd-muted">Loading orders from your account...</p>;
    }

    if (ordersError) {
      return (
        <div className="cd-alert cd-alert-error">
          {ordersError}
          <button type="button" onClick={loadOrders}>
            Try again
          </button>
        </div>
      );
    }

    if (displayedOrders.length === 0) {
      return (
        <div className="cd-empty">
          <span className="cd-empty-mark">◌</span>
          <h3>{section === "active" ? "No active orders" : "No orders yet"}</h3>
          <p>
            {section === "active"
              ? "Active orders will appear here when you place an order."
              : "Orders placed through NightBite will appear here."}
          </p>
          <button
            type="button"
            className="cd-button cd-button-primary"
            onClick={() => navigate("/restaurants")}
          >
            Browse marketplace
          </button>
        </div>
      );
    }

    return (
      <div className="cd-order-list">
        {displayedOrders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onTrack={trackOrder}
            onOrderAgain={orderAgain}
            reordering={reorderingId === order.id}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="cd-page">
      <div className="cd-layout">
        <aside className="cd-sidebar">
          <div className="cd-brand">
            <span className="cd-brand-mark">N</span>
            <div>
              <strong>NIGHTBITE</strong>
              <span>Customer space</span>
            </div>
          </div>

          <nav className="cd-nav" aria-label="Customer dashboard">
            {SECTIONS.map(([id, label, icon]) => (
              <button
                type="button"
                key={id}
                className={`cd-nav-item${section === id ? " is-active" : ""}`}
                onClick={() => {
                  setSection(id);
                  setActionError("");
                  setNotice("");
                }}
              >
                <span aria-hidden="true">{icon}</span>
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="cd-nav-item cd-logout"
            onClick={logout}
          >
            <span aria-hidden="true">↪</span>
            Sign out
          </button>
        </aside>

        <main className="cd-main">
          <header className="cd-topbar">
            <div>
              <p className="cd-eyebrow">CUSTOMER DASHBOARD</p>
              <h1>{SECTION_TITLES[section]}</h1>
            </div>
            <button
              type="button"
              className="cd-button cd-button-secondary"
              onClick={() => navigate("/restaurants")}
            >
              Browse restaurants
            </button>
          </header>

          {notice && (
            <div
              className="nb-success-toast"
              role="status"
              aria-live="polite"
            >
              <div className="nb-success-toast-icon">
                ✓
              </div>

              <div className="nb-success-toast-content">
                <span className="nb-success-toast-heading">
                  {notice.toLowerCase().includes("profile")
                    ? "PROFILE UPDATED"
                    : notice.toLowerCase().includes("password")
                    ? "PASSWORD UPDATED"
                    : "SUCCESS"}
                </span>

                <strong>{notice}</strong>
                <p>Your changes have been saved successfully.</p>
              </div>

              <button
                type="button"
                className="nb-success-toast-close"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          )}
          {orderStatusNotice && (
            <div className="nb-order-toast" role="status" aria-live="polite">
              <div className="nb-order-toast-icon">
                ✓
              </div>

              <div className="nb-order-toast-content">
                <div className="nb-order-toast-heading">
                  ORDER UPDATE
                  <span>JUST NOW</span>
                </div>

                <strong>{orderStatusNotice}</strong>

                <p>
                  Your order status has been updated. Track your order
                  for the latest progress.
                </p>
              </div>

              <button
                type="button"
                className="nb-order-toast-close"
                onClick={() => setOrderStatusNotice("")}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          )}
          {actionError && (
            <div className="cd-alert cd-alert-error">{actionError}</div>
          )}

          {section === "overview" && (
            <section className="cd-section">
              <div className="cd-welcome">
                <div>
                  <p className="cd-eyebrow">YOUR NIGHTBITE ACCOUNT</p>
                  <h2>
                    Welcome back, {profile?.name || "Customer"}.
                  </h2>
                  <p>
                    Your orders, profile, and saved places — all in one place.
                  </p>
                </div>
                <button
                  type="button"
                  className="cd-button cd-button-primary"
                  onClick={() => navigate("/restaurants")}
                >
                  Find something delicious
                </button>
              </div>

              {profileError && (
                <div className="cd-alert cd-alert-error">
                  {profileError}
                  <button type="button" onClick={loadProfile}>
                    Try again
                  </button>
                </div>
              )}

              <div className="cd-stats">
                <StatCard
                  label="Total orders"
                  value={orders.length}
                  loading={ordersLoading}
                />

                <StatCard
                  label="Active orders"
                  value={activeOrders.length}
                  loading={ordersLoading}
                />

                <StatCard
                  label="Delivered"
                  value={deliveredOrders.length}
                  loading={ordersLoading}
                />

                <StatCard
                  label="Total spent"
                  value={`₹${totalSpent.toFixed(2)}`}
                  loading={ordersLoading}
                />
              </div>

              <div className="cd-section-heading">
                <div>
                  <p className="cd-eyebrow">LATEST ACTIVITY</p>
                  <h2>Recent orders</h2>
                </div>
                <button
                  type="button"
                  className="cd-text-button"
                  onClick={() => setSection("orders")}
                >
                  View all orders →
                </button>
              </div>
              {renderOrders()}

              <div className="cd-activity-panel">
                <div className="cd-section-heading">
                  <div>
                    <p className="cd-eyebrow">YOUR ORDER HISTORY</p>
                    <h2>Recent Activity</h2>
                  </div>
                </div>

                {ordersLoading && recentActivity.length === 0 ? (
                  <p className="cd-muted">Loading recent activity...</p>
                ) : recentActivity.length === 0 ? (
                  <p className="cd-muted">
                    Your recent activity will appear here after your first order.
                  </p>
                ) : (
                  <div className="cd-activity-list">
                    {recentActivity.map((order) => {
                      const status = getOrderStatus(order);

                      return (
                        <div className="cd-activity-item" key={order.id}>
                          <div className="cd-activity-icon">
                            {status === "DELIVERED"
                              ? "✓"
                              : status === "CANCELLED"
                                ? "×"
                                : "↗"}
                          </div>

                          <div className="cd-activity-details">
                            <strong>Order #{order.id}</strong>
                            <span>
                              {order.restaurant_name ||
                                `Restaurant #${order.restaurant_id}`}
                            </span>
                            <small>
                              Placed: {formatDate(order.created_at)}
                            </small>
                          </div>

                          <span
                            className={`cd-status cd-status-${status.toLowerCase()}`}
                          >
                            {formatStatus(status)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {section === "profile" && (
            <section className="cd-section cd-panel">
              <div className="cd-section-heading">
                <div>
                  <p className="cd-eyebrow">PERSONAL DETAILS</p>
                  <h2>My Profile</h2>
                </div>
                {!editingProfile && (
                  <button
                    type="button"
                    className="cd-button cd-button-secondary"
                    onClick={() => {
                      setEditingProfile(true);
                      setProfileError("");
                    }}
                    disabled={profileLoading || !profile}
                  >
                    Edit profile
                  </button>
                )}
              </div>

              {profileLoading ? (
                <p className="cd-muted">Loading your profile...</p>
              ) : profileError ? (
                <div className="cd-alert cd-alert-error">
                  {profileError}
                  <button type="button" onClick={loadProfile}>
                    Try again
                  </button>
                </div>
              ) : editingProfile ? (
                <form className="cd-form" onSubmit={saveProfile}>
                  <div className="cd-form-grid">
                    <FormField
                      label="Full name"
                      name="name"
                      value={profileForm.name}
                      onChange={(event) =>
                        setProfileForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                    />
                    <FormField
                      label="Email address"
                      name="email"
                      type="email"
                      value={profileForm.email}
                      onChange={(event) =>
                        setProfileForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                      required
                    />
                    <FormField
                      label="Mobile number"
                      name="mobile"
                      type="tel"
                      value={profileForm.mobile}
                      onChange={(event) =>
                        setProfileForm((current) => ({
                          ...current,
                          mobile: event.target.value,
                        }))
                      }
                    />
                    <label className="cd-field cd-field-wide">
                      <span>Delivery address</span>
                      <textarea
                        name="address"
                        value={profileForm.address}
                        onChange={(event) =>
                          setProfileForm((current) => ({
                            ...current,
                            address: event.target.value,
                          }))
                        }
                        rows={3}
                      />
                    </label>
                  </div>
                  <div className="cd-form-actions">
                    <button
                      type="submit"
                      className="cd-button cd-button-primary"
                      disabled={savingProfile}
                    >
                      {savingProfile ? "Saving..." : "Save changes"}
                    </button>
                    <button
                      type="button"
                      className="cd-button cd-button-secondary"
                      onClick={cancelProfileEdit}
                      disabled={savingProfile}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="cd-profile-grid">
                  <ProfileValue label="Full name" value={profile?.name} />
                  <ProfileValue label="Email address" value={profile?.email} />
                  <ProfileValue label="Mobile number" value={profile?.mobile} />
                  <ProfileValue
                    label="Delivery address"
                    value={profile?.address}
                  />
                </div>
              )}
            </section>
          )}

          {(section === "orders" || section === "active") && (
            <section className="cd-section">
              {section === "orders" && (
                <div className="cd-section-heading">
                  <div>
                    <p className="cd-eyebrow">ORDER HISTORY</p>
                    <h2>My Orders</h2>
                  </div>
                  <div className="cd-order-filters">
                    <input
                      type="search"
                      placeholder="Search by order ID..."
                      value={orderSearch}
                      onChange={(event) => setOrderSearch(event.target.value)}
                      aria-label="Search orders by order ID"
                    />

                    <select
                      value={orderFilter}
                      onChange={(event) => setOrderFilter(event.target.value)}
                      aria-label="Filter orders by status"
                    >
                      <option value="ALL">All Orders</option>
                      <option value="ACTIVE">Active Orders</option>
                      <option value="PLACED">Placed</option>
                      <option value="PAID">Paid</option>
                      <option value="ACCEPTED">Accepted</option>
                      <option value="PREPARING">Preparing</option>
                      <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>

                    <select
                      value={orderSort}
                      onChange={(event) => setOrderSort(event.target.value)}
                      aria-label="Sort orders"
                    >
                      <option value="NEWEST">Newest First</option>
                      <option value="OLDEST">Oldest First</option>
                      <option value="PRICE_HIGH">Highest Amount</option>
                      <option value="PRICE_LOW">Lowest Amount</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    className="cd-button cd-button-secondary"
                    onClick={loadOrders}
                    disabled={ordersLoading}
                  >
                    {ordersLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
              )}
              {section === "active" && (
                <div className="cd-section-heading">
                  <div>
                    <p className="cd-eyebrow">LIVE ORDER STATUS</p>
                    <h2>Active Orders</h2>
                    <p className="cd-muted">
                      Track orders that have not been delivered or cancelled.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cd-button cd-button-secondary"
                    onClick={loadOrders}
                    disabled={ordersLoading}
                  >
                    {ordersLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
              )}
              {section === "orders" && (
                <div className="cd-order-summary">
                  <div>
                    <span>Total</span>
                    <strong>{orderSummary.total}</strong>
                  </div>

                  <div>
                    <span>Active</span>
                    <strong>{orderSummary.active}</strong>
                  </div>

                  <div>
                    <span>Delivered</span>
                    <strong>{orderSummary.delivered}</strong>
                  </div>

                  <div>
                    <span>Cancelled</span>
                    <strong>{orderSummary.cancelled}</strong>
                  </div>
                </div>
              )}
              {renderOrders()}
            </section>
          )}

          {section === "addresses" && (
            <section className="cd-section cd-panel">
              <p className="cd-eyebrow">DELIVERY DETAILS</p>
              <h2 className="cd-panel-title">Saved Addresses</h2>
              <AddressManager />
            </section>
          )}

          {section === "settings" && (
            <section className="cd-section cd-panel">
              <div className="cd-section-heading">
                <div>
                  <p className="cd-eyebrow">SECURITY & ACCESS</p>
                  <h2>Account Settings</h2>
                </div>
              </div>

              <div className="cd-account-summary">
                <span className="cd-avatar">
                  {(profile?.name || "C").charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{profile?.name || "Customer account"}</strong>
                  <span>{profile?.email || "Signed-in customer"}</span>
                </div>
              </div>

              <div className="cd-settings-block">
                <div>
                  <h3>Security</h3>
                  <p className="cd-muted">
                    Manage your account password and security.
                  </p>
                </div>

                {!showPasswordForm ? (
                  <button
                    type="button"
                    className="cd-button cd-button-secondary"
                    onClick={() => {
                      setShowPasswordForm(true);
                      setActionError("");
                      setNotice("");
                    }}
                  >
                    Change password
                  </button>
                ) : (
                  <div className="cd-password-panel">
                    <div className="cd-section-heading">
                      <div>
                        <h3>Update your password</h3>
                        <p className="cd-muted">
                          Enter your current password and choose a new one.
                        </p>
                      </div>
                    </div>

                    <form className="cd-form" onSubmit={changePassword}>
                      <div className="cd-form-grid">
                        <FormField
                          label="Current password"
                          name="current_password"
                          type="password"
                          value={passwordForm.current_password}
                          onChange={(event) =>
                            setPasswordForm((current) => ({
                              ...current,
                              current_password: event.target.value,
                            }))
                          }
                          required
                        />

                        <FormField
                          label="New password (at least 8 characters)"
                          name="new_password"
                          type="password"
                          value={passwordForm.new_password}
                          onChange={(event) =>
                            setPasswordForm((current) => ({
                              ...current,
                              new_password: event.target.value,
                            }))
                          }
                          minLength={8}
                          maxLength={72}
                          required
                        />

                        <FormField
                          label="Confirm new password"
                          name="confirm_password"
                          type="password"
                          value={passwordForm.confirm_password}
                          onChange={(event) =>
                            setPasswordForm((current) => ({
                              ...current,
                              confirm_password: event.target.value,
                            }))
                          }
                          minLength={8}
                          maxLength={72}
                          required
                        />
                      </div>

                      <div className="cd-form-actions">
                        <button
                          type="submit"
                          className="cd-button cd-button-primary"
                          disabled={savingPassword}
                        >
                          {savingPassword
                            ? "Updating..."
                            : "Update password"}
                        </button>

                        <button
                          type="button"
                          className="cd-button cd-button-secondary"
                          disabled={savingPassword}
                          onClick={() => {
                            setShowPasswordForm(false);
                            setPasswordForm({ ...EMPTY_PASSWORD });
                            setActionError("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              <div className="cd-settings-block cd-danger-zone">
                <div>
                  <h3>Sign out</h3>
                  <p className="cd-muted">
                    End this customer session on this device.
                  </p>
                </div>
                <button
                  type="button"
                  className="cd-button cd-button-danger"
                  onClick={logout}
                >
                  Sign out
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      <style>{`
        .cd-page {
          min-height: 100vh;
          box-sizing: border-box;
          padding: 108px 24px 56px;
          color: #f4f0e5;
          background:
            radial-gradient(ellipse at 75% 0%, rgba(198,164,90,.12), transparent 38%),
            #090909;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
        }
        .cd-layout {
          display: grid;
          grid-template-columns: 240px minmax(0, 1fr);
          gap: 28px;
          max-width: 1440px;
          margin: 0 auto;
        }
        .cd-sidebar {
          display: flex;
          flex-direction: column;
          min-height: 650px;
          padding: 22px 14px;
          border: 1px solid rgba(198,164,90,.2);
          border-radius: 20px;
          background: rgba(15,15,14,.9);
        }
        .cd-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 6px 8px 22px;
          border-bottom: 1px solid rgba(255,255,255,.08);
        }
        .cd-brand-mark {
          display: flex;
          flex: 0 0 42px;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          border: 1px solid rgba(218,187,115,.55);
          border-radius: 50%;
          color: #e2c47f;
          background: rgba(198,164,90,.1);
          font-size: 19px;
          font-weight: 800;
          line-height: 1;
          text-align: center;
        }
        .cd-avatar {
          display: grid;
          flex: 0 0 auto;
          place-items: center;
          width: 42px;
          height: 42px;
          border: 1px solid rgba(218,187,115,.55);
          border-radius: 50%;
          color: #e2c47f;
          background: rgba(198,164,90,.1);
          font-weight: 800;
        }
        .cd-brand > div {
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 4px;
          min-width: 0;
        }
        .cd-brand strong,
        .cd-brand div > span,
        .cd-account-summary > div > span {
          display: block;
        }
        .cd-brand strong {
          margin: 0;
          color: #e5c779;
          letter-spacing: 2px;
          font-size: 13px;
          line-height: 1.2;
          white-space: nowrap;
        }
        .cd-brand div > span {
          margin: 0;
          color: #88847a;
          font-size: 11px;
          line-height: 1.35;
        }
        .cd-nav {
          display: grid;
          gap: 7px;
          margin-top: 22px;
        }
        .cd-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 12px 13px;
          border: 1px solid transparent;
          border-radius: 11px;
          color: #aaa69b;
          background: transparent;
          text-align: left;
          cursor: pointer;
          font: inherit;
          transition: .18s ease;
        }
        .cd-nav-item > span {
          width: 20px;
          color: #c6a45a;
          text-align: center;
        }
        .cd-nav-item:hover, .cd-nav-item.is-active {
          border-color: rgba(198,164,90,.24);
          color: #f1d68f;
          background: rgba(198,164,90,.1);
        }
        .cd-logout {
          margin-top: auto;
          color: #d3a6a0;
        }
        .cd-logout > span {
          color: #d38b80;
        }
        .cd-main { min-width: 0; }
        .cd-topbar, .cd-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .cd-topbar { margin: 4px 0 25px; }
        .cd-topbar h1 {
          margin: 4px 0 0;
          font-size: clamp(24px, 3vw, 34px);
          letter-spacing: -.7px;
        }
        .cd-eyebrow {
          margin: 0 0 7px;
          color: #c6a45a;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }
        .cd-section { display: grid; gap: 22px; }
        .cd-welcome, .cd-panel, .cd-order-card, .cd-stat {
          border: 1px solid rgba(198,164,90,.2);
          border-radius: 18px;
          background: linear-gradient(135deg, rgba(24,23,20,.96), rgba(13,13,12,.96));
        }
        .cd-welcome {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          min-height: 170px;
          padding: 28px;
          background:
            radial-gradient(ellipse at 100% 0%, rgba(198,164,90,.17), transparent 45%),
            linear-gradient(135deg, #191813, #10100f);
        }
        .cd-welcome h2 {
          margin: 0;
          font-size: clamp(23px, 3vw, 32px);
        }
        .cd-welcome p:not(.cd-eyebrow) {
          margin: 10px 0 0;
          color: #aaa69b;
        }
        .cd-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
        .cd-stat { padding: 18px 20px; }
        .cd-stat span { display: block; color: #99958a; font-size: 13px; }
        .cd-stat strong {
          display: block;
          margin-top: 10px;
          color: #e6ca82;
          font-size: 28px;
        }
        .cd-section-heading { margin: 5px 0 0; }
        .cd-section-heading h2, .cd-panel-title {
          margin: 0;
          font-size: 22px;
        }
        .cd-section-heading .cd-muted { margin: 8px 0 0; }
        .cd-panel { padding: 24px; }
        .cd-panel-title { margin-bottom: 22px; }
        .cd-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 10px 15px;
          border: 1px solid transparent;
          border-radius: 10px;
          font: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: .18s ease;
        }
        .cd-button:disabled { opacity: .55; cursor: not-allowed; }
        .cd-button-primary {
          border-color: #dfc37b;
          color: #17140e;
          background: linear-gradient(120deg, #b9954e, #ead592);
        }
        .cd-button-primary:hover:not(:disabled) { filter: brightness(1.08); }
        .cd-button-secondary {
          border-color: rgba(198,164,90,.35);
          color: #e4c879;
          background: rgba(198,164,90,.08);
        }
        .cd-button-secondary:hover:not(:disabled) { background: rgba(198,164,90,.16); }
        .cd-button-danger {
          border-color: rgba(211,139,128,.42);
          color: #edaaa0;
          background: rgba(211,139,128,.08);
        }
        .cd-text-button {
          border: 0;
          color: #dfc47e;
          background: transparent;
          cursor: pointer;
          font: inherit;
        }
        .cd-order-list { display: grid; gap: 14px; }
        .cd-order-card { padding: 20px; }
        /* Recent Activity */
        .cd-activity-panel {
          padding: 22px;
          border: 1px solid rgba(198,164,90,.2);
          border-radius: 18px;
          background: linear-gradient(
            135deg,
            rgba(24,23,20,.96),
            rgba(13,13,12,.96)
          );
        }

        .cd-activity-list {
          display: grid;
          gap: 0;
          margin-top: 18px;
        }

        .cd-activity-item {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 0;
          border-bottom: 1px solid rgba(255,255,255,.07);
        }

        .cd-activity-item:last-child {
          border-bottom: none;
        }

        .cd-activity-icon {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(198,164,90,.3);
          border-radius: 50%;
          background: rgba(198,164,90,.1);
          color: #e6ca82;
          font-weight: 800;
        }

        .cd-activity-details {
          flex: 1;
          min-width: 0;
          display: grid;
          gap: 4px;
        }

        .cd-activity-details strong {
          color: #eee;
          font-size: 14px;
        }

        .cd-activity-details span,
        .cd-activity-details small {
          color: #99958a;
          font-size: 12px;
        }

        @media (max-width: 600px) {
          .cd-activity-item {
            flex-wrap: wrap;
          }

          .cd-activity-item > .cd-status {
            margin-left: 52px;
          }
        }

        .cd-order-heading, .cd-order-footer, .cd-order-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }
        .cd-order-heading > div { display: grid; gap: 5px; }
        /* Order progress tracker */
        .cd-order-progress {
          margin: 22px 0 18px;
        }

        .cd-progress-track {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 8px;
        }

        .cd-progress-step {
          min-width: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          text-align: center;
        }

        .cd-progress-dot {
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(198,164,90,.3);
          border-radius: 50%;
          background: #151515;
          color: #aaa;
          font-size: 12px;
          font-weight: 700;
          transition: .2s ease;
        }

        .cd-progress-step.is-completed .cd-progress-dot {
          background: #c6a45a;
          border-color: #c6a45a;
          color: #111;
        }

        .cd-progress-step.is-current .cd-progress-dot {
          border: 2px solid #e6ca82;
          background: rgba(198,164,90,.18);
          color: #e6ca82;
          box-shadow: 0 0 12px rgba(198,164,90,.2);
        }

        .cd-progress-label {
          color: #888;
          font-size: 11px;
          line-height: 1.35;
        }

        .cd-progress-step.is-completed .cd-progress-label,
        .cd-progress-step.is-current .cd-progress-label {
          color: #e6ca82;
        }

        .cd-order-cancelled {
          margin: 16px 0;
          padding: 12px 14px;
          border: 1px solid rgba(220,80,80,.3);
          border-radius: 10px;
          background: rgba(140,35,35,.12);
          color: #e5a0a0;
        }

        @media (max-width: 600px) {
          .cd-progress-track {
            gap: 3px;
          }

          .cd-progress-dot {
            width: 25px;
            height: 25px;
            font-size: 10px;
          }

          .cd-progress-label {
            font-size: 9px;
          }
        }

        .cd-order-heading > div > span, .cd-muted {
          color: #98948a;
          font-size: 13px;
        }
        .cd-order-items {
          display: grid;
          gap: 9px;
          margin: 17px 0;
          padding: 14px 0;
          border-top: 1px solid rgba(255,255,255,.08);
          border-bottom: 1px solid rgba(255,255,255,.08);
        }
        .cd-order-item {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #c5c0b4;
          font-size: 13px;
        }
        .cd-order-footer > strong { color: #e6ca82; }
        .cd-order-actions { justify-content: flex-end; }
        .cd-status {
          padding: 6px 10px;
          border: 1px solid rgba(198,164,90,.3);
          border-radius: 20px;
          color: #e5c879;
          background: rgba(198,164,90,.1);
          font-size: 11px;
          font-weight: 800;
        }
        .cd-status-delivered { color: #9dc79e; border-color: rgba(105,180,118,.3); background: rgba(105,180,118,.1); }
        .cd-status-cancelled { color: #e5a099; border-color: rgba(211,139,128,.3); background: rgba(211,139,128,.1); }
        /* Recent Orders: Empty State */
        .cd-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          box-sizing: border-box;
          width: 100%;
          min-height: 230px;
          padding: 38px 20px;
          border: 1px dashed rgba(198,164,90,.28);
          border-radius: 16px;
          text-align: center;
        }
        .cd-empty-mark {
          display: block;
          flex: 0 0 auto;
          margin: 0;
          color: #d7b967;
          font-size: 36px;
          line-height: 1;
        }
        .cd-empty h3 {
          margin: 0;
          padding: 0;
          color: #f4f0e5;
          font-size: 18px;
          line-height: 1.4;
        }
        .cd-empty p {
          width: 100%;
          max-width: 400px;
          margin: 0;
          padding: 0;
          color: #99958a;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }
        .cd-empty .cd-button {
          display: inline-flex;
          flex: 0 0 auto;
          align-items: center;
          justify-content: center;
          max-width: 100%;
          margin: 0;
          white-space: normal;
        }
        .cd-alert {
          padding: 13px 15px;
          border: 1px solid;
          border-radius: 11px;
          font-size: 13px;
        }
        .cd-alert button {
          margin-left: 12px;
          border: 0;
          color: inherit;
          background: transparent;
          text-decoration: underline;
          cursor: pointer;
        }
        .cd-alert-error { border-color: rgba(211,139,128,.35); color: #edaaa0; background: rgba(211,139,128,.08); }
        .cd-alert-success { border-color: rgba(105,180,118,.35); color: #b7d5a9; background: rgba(105,180,118,.08); }
        .nb-success-toast {
          position: fixed;
          top: 88px;
          right: 28px;
          z-index: 9999;

          display: flex;
          align-items: center;
          gap: 14px;

          width: min(370px, calc(100vw - 32px));
          box-sizing: border-box;
          padding: 17px 44px 17px 16px;

          border: 1px solid rgba(216, 187, 119, 0.5);
          border-radius: 14px;

          background:
            radial-gradient(
              circle at 0% 50%,
              rgba(216, 187, 119, 0.14),
              transparent 65%
            ),
            linear-gradient(135deg, #191713, #0d0d0d);

          box-shadow:
            0 14px 40px rgba(0, 0, 0, 0.55),
            0 0 20px rgba(216, 187, 119, 0.08);

          animation: nbSuccessEnter 0.35s ease-out;
        }

        .nb-success-toast-icon {
          flex: 0 0 38px;
          width: 38px;
          height: 38px;

          display: grid;
          place-items: center;

          border: 1px solid rgba(216, 187, 119, 0.55);
          border-radius: 50%;

          background: rgba(216, 187, 119, 0.13);
          color: #e5c779;

          font-size: 20px;
          font-weight: 800;
        }

        .nb-success-toast-content {
          flex: 1;
          min-width: 0;
        }

        .nb-success-toast-heading {
          display: block;
          margin-bottom: 5px;

          color: #d8bb77;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
        }

        .nb-success-toast-content strong {
          display: block;
          color: #f4f0e5;
          font-size: 13px;
          line-height: 1.5;
        }

        .nb-success-toast-content p {
          margin: 4px 0 0;
          color: #99958a;
          font-size: 11px;
          line-height: 1.5;
        }

        .nb-success-toast-close {
          position: absolute;
          top: 9px;
          right: 9px;

          width: 25px;
          height: 25px;

          border: 0;
          border-radius: 6px;
          background: transparent;

          color: #aaa69b;
          font-size: 19px;
          cursor: pointer;
        }

        .nb-success-toast-close:hover {
          background: rgba(216, 187, 119, 0.12);
          color: #e5c779;
        }

        @keyframes nbSuccessEnter {
          from {
            opacity: 0;
            transform: translateX(25px);
          }

          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @media (max-width: 600px) {
          .nb-success-toast {
            top: 75px;
            right: 16px;
          }
        }

        .nb-order-toast {
          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 16px;
          width: min(100%, 620px);
          box-sizing: border-box;
          margin: 18px auto;
          padding: 19px 48px 19px 20px;
          border: 1px solid rgba(218, 187, 119, 0.48);
          border-radius: 15px;
          background:
            radial-gradient(
              circle at 0% 50%,
              rgba(216, 187, 119, 0.13),
              transparent 55%
            ),
            linear-gradient(135deg, #191713, #0d0d0d);
          box-shadow:
            0 12px 35px rgba(0, 0, 0, 0.4),
            0 0 22px rgba(216, 187, 119, 0.07);
          animation: nbToastEnter 0.35s ease-out;
        }

        .nb-order-toast-icon {
          display: grid;
          place-items: center;
          flex: 0 0 40px;
          width: 40px;
          height: 40px;
          border: 1px solid rgba(216, 187, 119, 0.5);
          border-radius: 50%;
          background: rgba(216, 187, 119, 0.12);
          color: #e5c779;
          font-size: 19px;
          font-weight: 800;
        }

        .nb-order-toast-content {
          flex: 1;
          min-width: 0;
        }

        .nb-order-toast-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 8px;
          color: #d8bb77;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.8px;
        }

        .nb-order-toast-heading span {
          padding: 3px 7px;
          border-radius: 20px;
          background: rgba(216, 187, 119, 0.12);
          color: #d8bb77;
          font-size: 9px;
          letter-spacing: 0.7px;
        }

        .nb-order-toast-content strong {
          display: block;
          color: #f4f0e5;
          font-size: 15px;
          line-height: 1.5;
        }

        .nb-order-toast-content p {
          margin: 5px 0 0;
          color: #99958a;
          font-size: 12px;
          line-height: 1.5;
        }

        .nb-order-toast-close {
          position: absolute;
          top: 12px;
          right: 13px;
          width: 29px;
          height: 29px;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          background: rgba(255,255,255,0.04);
          color: #aaa69b;
          font-size: 19px;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .nb-order-toast-close:hover {
          border-color: rgba(216,187,119,0.4);
          background: rgba(216,187,119,0.12);
          color: #e5c779;
        }

        @keyframes nbToastEnter {
          from {
            opacity: 0;
            transform: translateY(-12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 600px) {
          .nb-order-toast {
            gap: 11px;
            padding: 15px 42px 15px 13px;
          }

          .nb-order-toast-icon {
            flex-basis: 34px;
            width: 34px;
            height: 34px;
          }

          .nb-order-toast-content strong {
            font-size: 13px;
          }
        }

        .cd-profile-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .cd-profile-value {
          padding: 15px;
          border: 1px solid rgba(255,255,255,.07);
          border-radius: 12px;
          background: rgba(255,255,255,.025);
        }
        .cd-profile-value span, .cd-profile-value strong { display: block; }
        .cd-profile-value span { margin-bottom: 8px; color: #918d83; font-size: 12px; }
        .cd-profile-value strong { overflow-wrap: anywhere; font-size: 14px; font-weight: 600; }
        .cd-form { display: grid; gap: 18px; }
        .cd-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }
        .cd-field { display: grid; gap: 7px; color: #bcb7aa; font-size: 12px; }
        .cd-field input, .cd-field textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 12px 13px;
          border: 1px solid rgba(198,164,90,.22);
          border-radius: 10px;
          outline: none;
          color: #f4f0e5;
          background: #10100f;
          font: inherit;
          font-size: 14px;
        }
        .cd-field input:focus, .cd-field textarea:focus { border-color: #c6a45a; }
        .cd-field-wide { grid-column: 1 / -1; }
        .cd-form-actions { display: flex; gap: 10px; }
        .cd-account-summary {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 20px 0 26px;
          padding: 14px;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 13px;
        }
        .cd-account-summary strong { display: block; margin-bottom: 4px; }
        .cd-account-summary > div > span { color: #979287; font-size: 13px; }
        .cd-account-summary .cd-avatar {
          display: grid;
          flex: 0 0 42px;
          width: 42px;
          height: 42px;
          place-items: center;
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          text-align: center;
          line-height: 1;
          font-size: 16px;
        }
        .cd-settings-block {
          display: grid;
          gap: 12px;
          padding: 22px 0;
          border-top: 1px solid rgba(255,255,255,.08);
        }
        .cd-settings-block h3 { margin: 0; font-size: 16px; }
        .cd-settings-block p { margin: 0; }
        .cd-settings-block .cd-button { justify-self: start; }
        .cd-password-panel {
          width: 100%;
          padding: 20px;
          border: 1px solid rgba(198,164,90,.2);
          border-radius: 14px;
          background: rgba(255,255,255,.015);
          box-sizing: border-box;
        }
        .cd-password-panel .cd-section-heading { margin-bottom: 18px; }
        .cd-password-panel .cd-form { margin-top: 0; }
        .cd-danger-zone { grid-template-columns: 1fr auto; align-items: center; }
        .cd-order-summary {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .cd-order-summary > div {
          display: grid;
          gap: 8px;
          padding: 16px;
          border: 1px solid rgba(198,164,90,.2);
          border-radius: 12px;
          background: rgba(198,164,90,.06);
        }
        .cd-order-summary span {
          color: #99958a;
          font-size: 12px;
        }
        .cd-order-summary strong {
          color: #e6ca82;
          font-size: 23px;
        }
        /* Customer Order History filters */
        .cd-order-filters {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 6px;
        }
        .cd-order-filters input,
        .cd-order-filters select {
          min-height: 44px;
          padding: 10px 14px;
          border: 1px solid rgba(198,164,90,.3);
          border-radius: 10px;
          outline: none;
          background: #151512;
          color: #eee;
          font: inherit;
        }
        .cd-order-filters input {
          flex: 1;
          min-width: 200px;
        }
        .cd-order-filters select {
          min-width: 180px;
          cursor: pointer;
        }
        .cd-order-filters input:focus,
        .cd-order-filters select:focus {
          border-color: #c6a45a;
          box-shadow: 0 0 0 2px rgba(198,164,90,.12);
        }
        @media (max-width: 900px) {
          .cd-page { padding: 96px 16px 36px; }
          .cd-layout { grid-template-columns: 1fr; gap: 16px; }
          .cd-sidebar { min-height: 0; padding: 14px; }
          .cd-nav {
            display: flex;
            gap: 7px;
            margin-top: 13px;
            overflow-x: auto;
            padding-bottom: 4px;
          }
          .cd-nav-item { flex: 0 0 auto; width: auto; white-space: nowrap; }
          .cd-logout { margin-top: 8px; }
        }
        @media (max-width: 600px) {
          .cd-page { padding-right: 12px; padding-left: 12px; }
          .cd-order-summary {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .cd-order-filters {
            flex-direction: column;
            align-items: stretch;
          }
          .cd-order-filters input,
          .cd-order-filters select {
            width: 100%;
            box-sizing: border-box;
          }
          .cd-topbar, .cd-welcome, .cd-section-heading {
            align-items: flex-start;
            flex-direction: column;
          }
          .cd-welcome { padding: 21px; }
          .cd-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .cd-stat { display: flex; align-items: center; justify-content: space-between; }
          .cd-stat strong { margin-top: 0; font-size: 22px; }
          .cd-profile-grid, .cd-form-grid { grid-template-columns: 1fr; }
          .cd-field-wide { grid-column: auto; }
          .cd-order-heading, .cd-order-footer { align-items: flex-start; flex-direction: column; }
          .cd-order-actions { width: 100%; justify-content: flex-start; flex-wrap: wrap; }
          .cd-order-actions .cd-button { flex: 1 1 auto; }
          .cd-danger-zone { grid-template-columns: 1fr; }
          .cd-panel { padding: 18px; }
          .cd-empty { min-height: 210px; gap: 12px; padding: 30px 16px; }
          .cd-empty p { max-width: 32ch; }
        }
      `}</style>
    </div>
  );
}

function StatCard({ label, value, loading }) {
  return (
    <div className="cd-stat">
      <span>{label}</span>
      <strong>{loading ? "—" : value}</strong>
    </div>
  );
}

function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  required = false,
  minLength,
  maxLength,
}) {
  return (
    <label className="cd-field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
      />
    </label>
  );
}

function ProfileValue({ label, value }) {
  return (
    <div className="cd-profile-value">
      <span>{label}</span>
      <strong>{value || "Not provided"}</strong>
    </div>
  );
}
