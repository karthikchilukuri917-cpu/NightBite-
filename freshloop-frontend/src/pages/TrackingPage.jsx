import React, { useEffect, useState } from "react";
import { getCustomerToken } from "../utils/session";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const POLLING_INTERVAL = 10000;

const STEPS = [
  "Order Placed",
  "Order Accepted",
  "Preparing Food",
  "Out for Delivery",
  "Delivered",
];

const STATUS_STEP = {
  PLACED: 1,
  PAID: 1,
  ACCEPTED: 2,
  PREPARING: 3,
  OUT_FOR_DELIVERY: 4,
  DELIVERED: 5,
};

function normalizeOrder(storedOrder) {
  if (!storedOrder) return null;

  if (Array.isArray(storedOrder)) {
    return storedOrder[0] || null;
  }

  if (Array.isArray(storedOrder.orders)) {
    return storedOrder.orders[0] || null;
  }

  if (storedOrder.order) {
    return storedOrder.order;
  }

  return storedOrder;
}

export default function TrackingPage() {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshError, setRefreshError] = useState("");

  /*
   * LOAD ORDER FROM LOCAL STORAGE
   */

  useEffect(() => {
    try {
      const storedOrder = JSON.parse(
        localStorage.getItem("latestOrder") || "null"
      );

      setOrder(normalizeOrder(storedOrder));
    } catch (error) {
      console.error("Unable to load latest order:", error);
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, []);

  /*
   * FETCH ACTUAL ORDER STATUS FROM BACKEND
   */

  useEffect(() => {
    const orderId = order?.id;
    const token = getCustomerToken();

    if (!orderId || !token) return;

    let isMounted = true;
    let intervalId;

    const fetchOrder = async () => {
      try {
        const response = await fetch(
          `${API_URL}/orders/${orderId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please sign in again."
          );
        }

        if (response.status === 404) {
          throw new Error("Order not found.");
        }

        if (!response.ok) {
          throw new Error("Unable to refresh order details.");
        }

        const data = await response.json();

        if (!isMounted) return;

        const updatedOrder = normalizeOrder(data);

        if (!updatedOrder) {
          throw new Error("Invalid order data received.");
        }

        setOrder(updatedOrder);
        setRefreshError("");

        localStorage.setItem(
          "latestOrder",
          JSON.stringify(updatedOrder)
        );
      } catch (error) {
        if (!isMounted) return;

        console.error("Order tracking error:", error);
        setRefreshError(error.message);
      }
    };

    // Fetch immediately.
    fetchOrder();

    const currentStatus = String(
      order.status || "PLACED"
    ).toUpperCase();

    // No need to keep polling completed or cancelled orders.
    if (
      currentStatus !== "DELIVERED" &&
      currentStatus !== "CANCELLED"
    ) {
      intervalId = setInterval(
        fetchOrder,
        POLLING_INTERVAL
      );
    }

    return () => {
      isMounted = false;

      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [order?.id, order?.status]);

  /*
   * LOADING STATE
   */

  if (loading) {
    return (
      <div style={page}>
        <div className="tracking-card" style={card}>
          <h1 style={title}>Track Your Order</h1>
          <p style={emptyText}>Loading order details...</p>
        </div>
      </div>
    );
  }

  /*
   * NO ORDER
   */

  if (!order) {
    return (
      <div style={page}>
        <div className="tracking-card" style={card}>
          <h1 style={title}>Track Your Order</h1>

          <p style={emptyText}>
            No recent order found.
          </p>

          <p style={emptySubText}>
            Place an order first to track it here.
          </p>
        </div>
      </div>
    );
  }

  /*
   * ORDER DATA
   */

  const currentOrder = order;

  const items = Array.isArray(currentOrder.items)
    ? currentOrder.items
    : [];

  const status = String(
    currentOrder.status || "PLACED"
  ).toUpperCase();

  const isCancelled = status === "CANCELLED";
  const isDelivered = status === "DELIVERED";

  const currentStep = STATUS_STEP[status] || 0;

  /*
   * PAYMENT
   */

  const paymentMethod = String(
    currentOrder.payment_method || "COD"
  ).toUpperCase();

  const isCod = paymentMethod === "COD";

  /*
   * ORDER TOTALS
   */

  const subtotal = Number(currentOrder.subtotal ?? 0);
  const tax = Number(currentOrder.tax ?? 0);
  const deliveryFee = Number(currentOrder.delivery_fee ?? 0);
  const nightFee = Number(currentOrder.night_fee ?? 0);
  const total = Number(currentOrder.total_price ?? 0);

  /*
   * ITEM COUNT
   */

  const totalQuantity = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  /*
   * RENDER
   */

  return (
    <div style={page}>
      <div className="tracking-card" style={card}>

        {/* TITLE */}

        <h1 style={title}>
          Track Your Order
        </h1>

        <p style={eta}>
          {isDelivered
            ? "Your order has been delivered."
            : isCancelled
              ? "This order has been cancelled."
              : "Your order status updates automatically."}
        </p>

        {/* ORDER ID */}

        <p style={orderId}>
          Order #{currentOrder.id}
        </p>

        {/* STATUS BADGE */}

        <div style={statusContainer}>
          <span
            style={{
              ...statusBadge,
              background: getStatusBackground(status),
              color: getStatusColor(status),
            }}
          >
            {formatStatus(status)}
          </span>
        </div>

        {/* REFRESH ERROR */}

        {refreshError && (
          <p role="alert" style={errorText}>
            {refreshError}
          </p>
        )}

        {/* CANCELLED MESSAGE */}

        {isCancelled && (
          <div style={cancelledBox}>
            <strong>Order Cancelled</strong>
            <p>
              This order will not proceed to delivery.
            </p>
          </div>
        )}

        {/* DELIVERY PROGRESS */}

        {!isCancelled && (
          <>
            <div style={progressWrapper}>
              <div
                style={{
                  ...progressFill,
                  width: `${
                    (currentStep / STEPS.length) * 100
                  }%`,
                }}
              />
            </div>

            {/* DELIVERY STEPS */}

            <div style={stepsWrap}>
              {STEPS.map((step, index) => {
                const stepNumber = index + 1;
                const active = stepNumber <= currentStep;

                return (
                  <div key={step} style={stepItem}>
                    <div
                      style={{
                        ...circle,
                        background: active
                          ? "#c6a45a"
                          : "#2a2a2a",
                      }}
                    >
                      {active ? "✓" : stepNumber}
                    </div>

                    <p
                      style={{
                        ...stepText,
                        color: active
                          ? "#c6a45a"
                          : "#aaa",
                      }}
                    >
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ORDER SUMMARY */}

        <div style={summary}>
          <h2>Order Summary</h2>

          {/* FOOD ITEMS */}

          {items.length > 0 ? (
            <div style={itemsList}>
              {items.map((item, index) => {
                const quantity = Number(item.quantity || 0);
                const unitPrice = Number(item.unit_price || 0);

                const itemSubtotal = Number(
                  item.subtotal ?? unitPrice * quantity
                );

                const itemName =
                  item.item_name ||
                  item.item ||
                  item.surplus?.item ||
                  `Surplus Item #${item.surplus_id}`;

                return (
                  <div
                    key={
                      item.id ||
                      `${currentOrder.id}-${item.surplus_id}-${index}`
                    }
                    style={itemRow}
                  >
                    <div style={itemInfo}>
                      <strong>{itemName}</strong>

                      <p style={quantityText}>
                        ₹{unitPrice.toFixed(2)} × {quantity}
                      </p>
                    </div>

                    <strong>
                      ₹{itemSubtotal.toFixed(2)}
                    </strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={emptySubText}>
              Order item details unavailable.
            </p>
          )}

          <hr style={divider} />

          {/* ITEM COUNT */}

          <div style={billRow}>
            <span>Items</span>

            <span>
              {items.length} {items.length === 1 ? "item" : "items"}
              {" · "}
              {totalQuantity}{" "}
              {totalQuantity === 1 ? "quantity" : "quantities"}
            </span>
          </div>

          {/* SUBTOTAL */}

          <div style={billRow}>
            <span>Subtotal</span>
            <span>₹{subtotal.toFixed(2)}</span>
          </div>

          {/* TAX */}

          <div style={billRow}>
            <span>Tax</span>
            <span>₹{tax.toFixed(2)}</span>
          </div>

          {/* DELIVERY */}

          <div style={billRow}>
            <span>Delivery Fee</span>
            <span>₹{deliveryFee.toFixed(2)}</span>
          </div>

          {/* NIGHT FEE */}

          <div style={billRow}>
            <span>Night Fee</span>
            <span>₹{nightFee.toFixed(2)}</span>
          </div>

          <hr style={divider} />

          {/* PAYMENT METHOD */}

          <div style={paymentRow}>
            <span>Payment</span>

            <strong>
              {isCod
                ? "Cash on Delivery"
                : "Online Payment"}
            </strong>
          </div>

          {/* TOTAL */}

          <div style={totalRow}>
            <strong>Total</strong>

            <strong>
              {isCod
                ? `₹${total.toFixed(2)} on Delivery`
                : `₹${total.toFixed(2)}`}
            </strong>
          </div>
        </div>

        {/* DELIVERY ADDRESS */}

        <div style={deliveryAddressCard}>
          <h2>Delivery Address</h2>

          {currentOrder.delivery_address ? (
            <>
              <p style={addressRecipient}>
                {currentOrder.delivery_recipient_name}
              </p>

              <p style={addressDetails}>
                {currentOrder.delivery_address}
              </p>

              <div style={addressContact}>
                <span>Mobile</span>
                <strong>
                  {currentOrder.delivery_mobile}
                </strong>
              </div>

              <div style={addressContact}>
                <span>PIN Code</span>
                <strong>
                  {currentOrder.delivery_postal_code}
                </strong>
              </div>
            </>
          ) : (
            <p style={emptySubText}>
              Delivery address information is unavailable.
            </p>
          )}
        </div>

        {/* VIEW ORDERS */}

        <button
          type="button"
          style={ordersButton}
          onClick={() => {
            window.location.href = "/orders";
          }}
        >
          View My Orders
        </button>

        <p style={help}>
          Need Help?
        </p>

      </div>
    </div>
  );
}

/* =========================================================
   HELPERS
========================================================= */

function formatStatus(status) {
  return String(status)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatusColor(status) {
  switch (status) {
    case "DELIVERED":
      return "#c6a45a";

    case "CANCELLED":
      return "#ff5555";

    case "OUT_FOR_DELIVERY":
      return "#5bb8d5";

    case "PREPARING":
      return "#e4bd70";

    case "ACCEPTED":
      return "#c6a45a";

    default:
      return "#c6a45a";
  }
}

function getStatusBackground(status) {
  switch (status) {
    case "DELIVERED":
      return "rgba(198,164,90,0.15)";

    case "CANCELLED":
      return "rgba(255,85,85,0.12)";

    case "OUT_FOR_DELIVERY":
      return "rgba(91,184,213,0.12)";

    case "PREPARING":
      return "rgba(228,189,112,0.12)";

    case "ACCEPTED":
      return "rgba(198,164,90,0.15)";

    default:
      return "rgba(198,164,90,0.12)";
  }
}

/* =========================================================
   STYLES
========================================================= */

const page = {
  height: "100dvh",
  minHeight: "100dvh",
  boxSizing: "border-box",
  padding: "88px 16px 20px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  background:
    "radial-gradient(circle at center, #17140d 0%, #010101 70%)",
  color: "white",
};

const card = {
  width: 520,
  maxWidth: "100%",
  maxHeight: "100%",
  boxSizing: "border-box",
  padding: 40,
  borderRadius: 22,
  overflowY: "auto",
  overscrollBehavior: "contain",
  background: "rgba(0,0,0,0.92)",
  backdropFilter: "blur(16px)",
  boxShadow:
    "0 0 35px rgba(198,164,90,0.12), 0 25px 80px rgba(0,0,0,0.9)",
  border: "1px solid rgba(198,164,90,0.3)",
};

const title = {
  textAlign: "center",
  marginBottom: 10,
};

const eta = {
  textAlign: "center",
  opacity: 0.8,
  marginBottom: 8,
};

const orderId = {
  textAlign: "center",
  color: "#c6a45a",
  fontSize: 14,
  marginBottom: 12,
};

const statusContainer = {
  display: "flex",
  justifyContent: "center",
  marginBottom: 25,
};

const statusBadge = {
  padding: "7px 14px",
  borderRadius: 20,
  fontSize: 12,
  fontWeight: "bold",
};

const progressWrapper = {
  height: 8,
  background: "#2a2a2a",
  borderRadius: 20,
  overflow: "hidden",
  marginBottom: 30,
};

const progressFill = {
  height: "100%",
  background: "linear-gradient(90deg, #c6a45a, #e4bd70)",
  transition: "width 0.5s ease",
};

const stepsWrap = {
  display: "flex",
  justifyContent: "space-between",
  gap: 5,
  marginBottom: 30,
};

const stepItem = {
  textAlign: "center",
  width: "20%",
};

const circle = {
  width: 36,
  height: 36,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  margin: "0 auto 8px",
  fontWeight: "bold",
  color: "black",
};

const stepText = {
  fontSize: 11,
  lineHeight: 1.4,
};

const summary = {
  background: "#121212",
  padding: 20,
  borderRadius: 14,
  marginTop: 10,
};

const deliveryAddressCard = {
  background: "#121212",
  padding: 20,
  borderRadius: 14,
  marginTop: 18,
  border: "1px solid rgba(198,164,90,0.2)",
};

const addressRecipient = {
  color: "#f5f1e8",
  fontWeight: "bold",
  fontSize: 15,
  marginBottom: 8,
};

const addressDetails = {
  color: "#aaa",
  fontSize: 13,
  lineHeight: 1.7,
  overflowWrap: "anywhere",
};

const addressContact = {
  display: "flex",
  justifyContent: "space-between",
  gap: 12,
  marginTop: 12,
  fontSize: 13,
  color: "#aaa",
};

const itemsList = {
  display: "flex",
  flexDirection: "column",
  gap: 14,
};

const itemRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 15,
};

const itemInfo = {
  display: "flex",
  flexDirection: "column",
  gap: 3,
};

const quantityText = {
  margin: "5px 0 0",
  opacity: 0.65,
  fontSize: 13,
};

const billRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 15,
  marginBottom: 10,
  fontSize: 14,
  color: "#aaa",
};

const paymentRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 10,
};

const totalRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  fontSize: 18,
  marginTop: 14,
};

const divider = {
  opacity: 0.3,
  margin: "18px 0",
};

const emptyText = {
  textAlign: "center",
  fontSize: 18,
  marginTop: 40,
};

const emptySubText = {
  textAlign: "center",
  opacity: 0.6,
};

const errorText = {
  textAlign: "center",
  color: "#ff7777",
  fontSize: 13,
  marginBottom: 15,
};

const cancelledBox = {
  padding: 18,
  borderRadius: 12,
  background: "rgba(255,85,85,0.1)",
  border: "1px solid rgba(255,85,85,0.3)",
  color: "#ff7777",
  textAlign: "center",
  marginBottom: 25,
};

const ordersButton = {
  width: "100%",
  marginTop: 20,
  padding: 12,
  border: "1px solid rgba(198,164,90,0.4)",
  borderRadius: 10,
  background: "rgba(198,164,90,0.08)",
  color: "#c6a45a",
  fontWeight: "bold",
  cursor: "pointer",
};

const help = {
  textAlign: "center",
  marginTop: 20,
  opacity: 0.7,
  cursor: "pointer",
};