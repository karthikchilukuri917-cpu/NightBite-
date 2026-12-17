import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCustomerToken } from "../utils/session";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

export default function MyOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    const token = getCustomerToken();

    if (!token) {
      setError(
        "You are not logged in. Please login first."
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/orders/my`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please login again."
          );
        }

        throw new Error(
          data.detail ||
            "Unable to load your orders."
        );
      }

      /*
       * Backend currently returns an array.
       *
       * This also safely handles an object containing
       * an orders array if the backend response changes.
       */
      const orderList = Array.isArray(data)
        ? data
        : Array.isArray(data.orders)
        ? data.orders
        : [];

      setOrders(orderList);
    } catch (err) {
      console.error(
        "My Orders error:",
        err
      );

      setError(
        err.message ||
          "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  };

  /* ================= LOADING ================= */

  if (loading) {
    return (
      <div style={page}>
        <div style={container}>
          <h1 style={title}>
            📦 My Orders
          </h1>

          <p style={message}>
            Loading your orders...
          </p>
        </div>
      </div>
    );
  }

  /* ================= ERROR ================= */

  if (error) {
    return (
      <div style={page}>
        <div style={container}>
          <h1 style={title}>
            📦 My Orders
          </h1>

          <div style={errorBox}>
            {error}
          </div>

          <button
            style={primaryButton}
            onClick={() =>
              navigate("/login")
            }
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  /* ================= EMPTY ================= */

  if (orders.length === 0) {
    return (
      <div style={page}>
        <div style={container}>
          <h1 style={title}>
            📦 My Orders
          </h1>

          <div style={emptyCard}>
            <div style={emptyIcon}>
              🛍️
            </div>

            <h2>
              No orders yet
            </h2>

            <p style={muted}>
              Your completed orders will
              appear here.
            </p>

            <button
              style={primaryButton}
              onClick={() =>
                navigate("/restaurants")
              }
            >
              Browse NightBite
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================= ORDERS ================= */

  return (
    <div style={page}>
      <div style={container}>
        <div style={header}>
          <div>
            <h1 style={title}>
              📦 My Orders
            </h1>

            <p style={subtitle}>
              Your NightBite order history
            </p>
          </div>

          <button
            style={refreshButton}
            onClick={loadOrders}
          >
            ↻ Refresh
          </button>
        </div>

        <div style={ordersList}>
          {orders.map((order) => {
            const paymentMethod =
              order.payment_method || "COD";

            const status =
              order.status || "PLACED";

            const items = Array.isArray(order.items)
              ? order.items
              : [];

            const subtotal = Number(
              order.subtotal ?? 0
            );

            const tax = Number(order.tax ?? 0);
            const deliveryFee = Number(
              order.delivery_fee ?? 0
            );
            const nightFee = Number(
              order.night_fee ?? 0
            );
            const total = Number(
              order.total_price ?? 0
            );

            const totalQuantity = items.reduce(
              (sum, item) =>
                sum + Number(item.quantity || 0),
              0
            );

            const trackOrder = () => {
              /*
               * TrackingPage uses latestOrder.
               * Store the complete selected Order,
               * including all OrderItems, before navigating.
               */
              localStorage.setItem(
                "latestOrder",
                JSON.stringify(order)
              );

              navigate("/tracking");
            };

            return (
              <div
                key={order.id}
                style={card}
              >
                {/* ===== HEADER ===== */}

                <div style={cardHeader}>
                  <div>
                    <h2 style={orderTitle}>
                      Order #{order.id}
                    </h2>

                    {order.created_at && (
                      <p style={date}>
                        {new Date(
                          order.created_at
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <span
                    style={{
                      ...statusBadge,
                      background:
                        getStatusBackground(status),
                      color:
                        getStatusColor(status),
                    }}
                  >
                    {formatStatus(status)}
                  </span>
                </div>

                <div style={divider} />

                {/* ===== ORDER ITEMS ===== */}

                <div style={section}>
                  <div style={itemsHeader}>
                    <h3 style={sectionTitle}>
                      🍽️ Order Items
                    </h3>

                    <span style={itemCount}>
                      {items.length}{" "}
                      {items.length === 1
                        ? "item"
                        : "items"}{" "}
                      · {totalQuantity}{" "}
                      {totalQuantity === 1
                        ? "quantity"
                        : "quantities"}
                    </span>
                  </div>

                  {items.length > 0 ? (
                    <div style={itemsList}>
                      {items.map((item, index) => {
                        const quantity = Number(
                          item.quantity || 0
                        );

                        const unitPrice = Number(
                          item.unit_price || 0
                        );

                        const itemSubtotal = Number(
                          item.subtotal ??
                            unitPrice * quantity
                        );

                        return (
                          <div
                            key={
                              item.id ||
                              `${order.id}-${index}`
                            }
                            style={itemCard}
                          >
                            <div
                              style={
                                itemMain
                              }
                            >
                              <strong
                                style={
                                  itemName
                                }
                              >
                                Surplus Item #
                                {
                                  item.surplus_id
                                }
                              </strong>

                              <span
                                style={
                                  itemMeta
                                }
                              >
                                Order Item #
                                {item.id}
                              </span>
                            </div>

                            <div
                              style={
                                itemPricing
                              }
                            >
                              <span>
                                ₹
                                {unitPrice.toFixed(
                                  2
                                )}{" "}
                                × {quantity}
                              </span>

                              <strong>
                                ₹
                                {itemSubtotal.toFixed(
                                  2
                                )}
                              </strong>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={noItems}>
                      No item details were returned
                      for this order.
                    </div>
                  )}
                </div>

                <div style={divider} />

                {/* ===== BILL ===== */}

                <div style={section}>
                  <h3 style={sectionTitle}>
                    🧾 Bill
                  </h3>

                  <div style={row}>
                    <span>Subtotal</span>

                    <span>
                      ₹{subtotal.toFixed(2)}
                    </span>
                  </div>

                  <div style={row}>
                    <span>Tax</span>

                    <span>
                      ₹{tax.toFixed(2)}
                    </span>
                  </div>

                  <div style={row}>
                    <span>Delivery Fee</span>

                    <span>
                      ₹{deliveryFee.toFixed(2)}
                    </span>
                  </div>

                  <div style={row}>
                    <span>Night Fee</span>

                    <span>
                      ₹{nightFee.toFixed(2)}
                    </span>
                  </div>

                  <div
                    style={{
                      ...row,
                      ...totalRow,
                    }}
                  >
                    <strong>Total</strong>

                    <strong>
                      ₹{total.toFixed(2)}
                    </strong>
                  </div>
                </div>

                <div style={divider} />

                {/* ===== PAYMENT ===== */}

                <div style={paymentRow}>
                  <span>Payment Method</span>

                  <strong>
                    {paymentMethod === "COD"
                      ? "💵 Cash on Delivery"
                      : "💳 Online Payment"}
                  </strong>
                </div>

                {/* ===== TRACK BUTTON ===== */}

                {status !== "DELIVERED" &&
                  status !== "CANCELLED" && (
                    <button
                      style={trackButton}
                      onClick={trackOrder}
                    >
                      🚚 Track Order
                    </button>
                  )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


/* =========================================================
   HELPERS
========================================================= */

function formatStatus(status) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

function getStatusColor(status) {
  switch (status) {
    case "DELIVERED":
      return "#00ff88";

    case "CANCELLED":
      return "#ff5555";

    case "OUT_FOR_DELIVERY":
      return "#00d9ff";

    case "PREPARING":
      return "#ffd166";

    case "ACCEPTED":
      return "#00d9ff";

    default:
      return "#00ff88";
  }
}

function getStatusBackground(status) {
  switch (status) {
    case "DELIVERED":
      return "rgba(0,255,136,0.12)";

    case "CANCELLED":
      return "rgba(255,85,85,0.12)";

    case "OUT_FOR_DELIVERY":
      return "rgba(0,217,255,0.12)";

    case "PREPARING":
      return "rgba(255,209,102,0.12)";

    case "ACCEPTED":
      return "rgba(0,217,255,0.12)";

    default:
      return "rgba(0,255,136,0.12)";
  }
}


/* =========================================================
   STYLES
========================================================= */

const page = {
  minHeight: "100vh",
  paddingTop: 100,
  paddingBottom: 50,
  background:
    "radial-gradient(circle at top, #04130f 0%, #010201 65%)",
  color: "white",
};

const container = {
  width: "900px",
  maxWidth: "92%",
  margin: "0 auto",
};

const header = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 30,
};

const title = {
  margin: 0,
  fontSize: 32,
};

const subtitle = {
  marginTop: 8,
  opacity: 0.6,
};

const message = {
  textAlign: "center",
  marginTop: 60,
  opacity: 0.7,
};

const errorBox = {
  marginTop: 30,
  padding: 18,
  borderRadius: 12,
  background: "rgba(255,85,85,0.12)",
  border: "1px solid rgba(255,85,85,0.4)",
  color: "#ff7777",
};

const emptyCard = {
  marginTop: 40,
  padding: 50,
  borderRadius: 20,
  background: "#111",
  border: "1px solid #222",
  textAlign: "center",
};

const emptyIcon = {
  fontSize: 45,
  marginBottom: 10,
};

const muted = {
  opacity: 0.6,
  marginBottom: 25,
};

const ordersList = {
  display: "flex",
  flexDirection: "column",
  gap: 20,
};

const card = {
  background: "rgba(10,10,10,0.95)",
  border: "1px solid rgba(0,255,136,0.2)",
  borderRadius: 18,
  padding: 25,
  boxShadow:
    "0 10px 35px rgba(0,0,0,0.35)",
};

const cardHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 20,
};

const orderTitle = {
  margin: 0,
  fontSize: 20,
};

const date = {
  marginTop: 6,
  marginBottom: 0,
  fontSize: 12,
  opacity: 0.5,
};

const statusBadge = {
  padding: "7px 12px",
  borderRadius: 20,
  fontSize: 12,
  fontWeight: "bold",
  whiteSpace: "nowrap",
};

const divider = {
  height: 1,
  background: "#252525",
  margin: "20px 0",
};

const section = {
  display: "flex",
  flexDirection: "column",
  gap: 10,
};

const sectionTitle = {
  margin: "0 0 8px",
  fontSize: 15,
};

const row = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 20,
  fontSize: 14,
  color: "#aaa",
};

const totalRow = {
  marginTop: 8,
  paddingTop: 12,
  borderTop: "1px solid #333",
  color: "white",
  fontSize: 18,
};

const itemsHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 15,
};

const itemCount = {
  fontSize: 12,
  color: "#777",
};

const itemsList = {
  display: "flex",
  flexDirection: "column",
  gap: 10,
};

const itemCard = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 20,
  padding: 14,
  borderRadius: 12,
  background: "rgba(255,255,255,0.025)",
  border: "1px solid #222",
};

const itemMain = {
  display: "flex",
  flexDirection: "column",
  gap: 5,
  minWidth: 0,
};

const itemName = {
  fontSize: 14,
  color: "white",
};

const itemMeta = {
  fontSize: 11,
  color: "#666",
};

const itemPricing = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-end",
  gap: 5,
  whiteSpace: "nowrap",
  color: "#aaa",
  fontSize: 13,
};

const noItems = {
  padding: 15,
  borderRadius: 10,
  background: "rgba(255,85,85,0.08)",
  border: "1px solid rgba(255,85,85,0.2)",
  color: "#999",
  fontSize: 13,
};

const paymentRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 20,
  fontSize: 14,
};

const primaryButton = {
  marginTop: 25,
  padding: "11px 20px",
  border: "none",
  borderRadius: 10,
  background: "#00ff88",
  color: "#000",
  fontWeight: "bold",
  cursor: "pointer",
};

const refreshButton = {
  padding: "9px 15px",
  border: "1px solid #333",
  borderRadius: 10,
  background: "#111",
  color: "#00ff88",
  fontWeight: "bold",
  cursor: "pointer",
};

const trackButton = {
  width: "100%",
  marginTop: 22,
  padding: 12,
  border: "1px solid rgba(0,255,136,0.4)",
  borderRadius: 10,
  background: "rgba(0,255,136,0.08)",
  color: "#00ff88",
  fontWeight: "bold",
  cursor: "pointer",
};