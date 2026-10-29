import React, { useEffect, useState } from "react";

export default function TrackingPage() {
  /* ===== DELIVERY STAGES ===== */

  const steps = [
    "Order Placed",
    "Preparing Food",
    "Out for Delivery",
    "Delivered",
  ];

  const [currentStep, setCurrentStep] = useState(1);

  /* ===== LOAD ORDER ===== */

  const [order, setOrder] = useState(null);

  useEffect(() => {
    try {
      const storedOrder = JSON.parse(
        localStorage.getItem("latestOrder") || "null"
      );

      setOrder(storedOrder);
    } catch (error) {
      console.error(
        "Unable to load latest order:",
        error
      );

      setOrder(null);
    }
  }, []);

  /* ===== SIMULATED LIVE TRACKING ===== */

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < steps.length) {
          return prev + 1;
        }

        clearInterval(interval);
        return prev;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  /* ===== NO ORDER ===== */

  if (!order) {
    return (
      <div style={page}>
        <div style={card}>
          <h1 style={title}>
            🚚 Track Your Order
          </h1>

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
   * NEW ORDER ARCHITECTURE
   *
   * One Order contains multiple OrderItems.
   *
   * Normal latestOrder:
   *
   * {
   *   id,
   *   subtotal,
   *   tax,
   *   delivery_fee,
   *   night_fee,
   *   total_price,
   *   payment_method,
   *   status,
   *   items: [...]
   * }
   *
   * We also support older localStorage formats.
   */

  let currentOrder = order;

  /* Old array format */
  if (Array.isArray(order)) {
    currentOrder = order[0] || null;
  }

  /* Old { orders: [...] } format */
  else if (
    Array.isArray(order.orders)
  ) {
    currentOrder =
      order.orders[0] || null;
  }

  /* API wrapper format */
  else if (order.order) {
    currentOrder = order.order;
  }

  if (!currentOrder) {
    return (
      <div style={page}>
        <div style={card}>
          <h1 style={title}>
            🚚 Track Your Order
          </h1>

          <p style={emptyText}>
            Order details unavailable.
          </p>

          <p style={emptySubText}>
            Please open My Orders and select
            an order to track.
          </p>
        </div>
      </div>
    );
  }

  /* ===== ORDER ITEMS ===== */

  const items = Array.isArray(
    currentOrder.items
  )
    ? currentOrder.items
    : [];

  /* ===== PAYMENT ===== */

  const paymentMethod =
    currentOrder.payment_method ||
    "COD";

  const isCod =
    paymentMethod === "COD";

  const paymentLabel = isCod
    ? "Cash on Delivery"
    : "Online Payment";

  /* ===== ORDER TOTALS ===== */

  /*
   * These values come from the backend
   * Order itself.
   *
   * DO NOT calculate these again from
   * individual OrderItems.
   */

  const subtotal = Number(
    currentOrder.subtotal ?? 0
  );

  const tax = Number(
    currentOrder.tax ?? 0
  );

  const deliveryFee = Number(
    currentOrder.delivery_fee ?? 0
  );

  const nightFee = Number(
    currentOrder.night_fee ?? 0
  );

  const total = Number(
    currentOrder.total_price ?? 0
  );

  /* ===== ITEM COUNT ===== */

  const totalQuantity =
    items.reduce(
      (sum, item) =>
        sum +
        Number(item.quantity || 0),
      0
    );

  /* ===== ORDER STATUS ===== */

  const status =
    currentOrder.status ||
    "PLACED";

  return (
    <div style={page}>
      <div style={card}>

        {/* ===== TITLE ===== */}

        <h1 style={title}>
          🚚 Track Your Order
        </h1>

        <p style={eta}>
          Arriving in ~25 mins
        </p>

        {/* ===== ORDER ID ===== */}

        {currentOrder.id && (
          <p style={orderId}>
            Order #{currentOrder.id}
          </p>
        )}

        {/* ===== STATUS ===== */}

        <div style={statusContainer}>
          <span
            style={{
              ...statusBadge,
              background:
                getStatusBackground(
                  status
                ),
              color:
                getStatusColor(
                  status
                ),
            }}
          >
            {formatStatus(status)}
          </span>
        </div>

        {/* ===== PROGRESS BAR ===== */}

        <div
          style={progressWrapper}
        >
          <div
            style={{
              ...progressFill,
              width: `${
                (currentStep /
                  steps.length) *
                100
              }%`,
            }}
          />
        </div>

        {/* ===== STEPS ===== */}

        <div style={stepsWrap}>
          {steps.map(
            (step, index) => {
              const active =
                index + 1 <=
                currentStep;

              return (
                <div
                  key={step}
                  style={stepItem}
                >
                  <div
                    style={{
                      ...circle,
                      background:
                        active
                          ? "#00ff88"
                          : "#2a2a2a",
                    }}
                  >
                    {active
                      ? "✓"
                      : index + 1}
                  </div>

                  <p
                    style={{
                      ...stepText,
                      color:
                        active
                          ? "#00ff88"
                          : "#aaa",
                    }}
                  >
                    {step}
                  </p>
                </div>
              );
            }
          )}
        </div>

        {/* ===== ORDER SUMMARY ===== */}

        <div style={summary}>
          <h2>
            🧾 Order Summary
          </h2>

          {/* ===== ITEMS ===== */}

          {items.length > 0 ? (
            <div style={itemsList}>
              {items.map(
                (item, index) => {
                  const quantity =
                    Number(
                      item.quantity ||
                        0
                    );

                  const unitPrice =
                    Number(
                      item.unit_price ||
                        0
                    );

                  const itemSubtotal =
                    Number(
                      item.subtotal ??
                        unitPrice *
                          quantity
                    );

                  return (
                    <div
                      key={
                        item.id ||
                        `${currentOrder.id}-${item.surplus_id}-${index}`
                      }
                      style={itemRow}
                    >
                      <div
                        style={
                          itemInfo
                        }
                      >
                        <strong>
                          Surplus Item #
                          {
                            item.surplus_id
                          }
                        </strong>

                        <p
                          style={
                            quantityText
                          }
                        >
                          ₹
                          {unitPrice.toFixed(
                            2
                          )}{" "}
                          ×{" "}
                          {quantity}
                        </p>
                      </div>

                      <strong>
                        ₹
                        {itemSubtotal.toFixed(
                          2
                        )}
                      </strong>
                    </div>
                  );
                }
              )}
            </div>
          ) : (
            <p
              style={
                emptySubText
              }
            >
              Order item details
              unavailable.
            </p>
          )}

          <hr
            style={{
              opacity: 0.3,
              margin: "18px 0",
            }}
          />

          {/* ===== ITEM COUNT ===== */}

          <div style={billRow}>
            <span>
              Items
            </span>

            <span>
              {items.length}{" "}
              {items.length === 1
                ? "item"
                : "items"}{" "}
              ·{" "}
              {totalQuantity}{" "}
              {totalQuantity === 1
                ? "quantity"
                : "quantities"}
            </span>
          </div>

          {/* ===== SUBTOTAL ===== */}

          <div style={billRow}>
            <span>
              Subtotal
            </span>

            <span>
              ₹
              {subtotal.toFixed(
                2
              )}
            </span>
          </div>

          {/* ===== TAX ===== */}

          <div style={billRow}>
            <span>
              Tax
            </span>

            <span>
              ₹
              {tax.toFixed(2)}
            </span>
          </div>

          {/* ===== DELIVERY ===== */}

          <div style={billRow}>
            <span>
              Delivery Fee
            </span>

            <span>
              ₹
              {deliveryFee.toFixed(
                2
              )}
            </span>
          </div>

          {/* ===== NIGHT FEE ===== */}

          <div style={billRow}>
            <span>
              Night Fee
            </span>

            <span>
              ₹
              {nightFee.toFixed(
                2
              )}
            </span>
          </div>

          <hr
            style={{
              opacity: 0.3,
              margin: "18px 0",
            }}
          />

          {/* ===== PAYMENT METHOD ===== */}

          <div
            style={paymentRow}
          >
            <span>
              Payment
            </span>

            <strong>
              {isCod
                ? "💵 Cash on Delivery"
                : "💳 Online Payment"}
            </strong>
          </div>

          {/* ===== TOTAL ===== */}

          <div
            style={{
              ...totalRow,
              marginTop: 14,
            }}
          >
            <strong>
              Total
            </strong>

            <strong>
              {isCod
                ? `₹${total.toFixed(
                    2
                  )} on Delivery`
                : `₹${total.toFixed(
                    2
                  )}`}
            </strong>
          </div>
        </div>

        {/* ===== VIEW MY ORDERS ===== */}

        <button
          style={ordersButton}
          onClick={() => {
            window.location.href =
              "/orders";
          }}
        >
          📦 View My Orders
        </button>

        {/* ===== HELP ===== */}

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
    .replace(
      /\b\w/g,
      (char) =>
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

function getStatusBackground(
  status
) {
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
  paddingTop: 120,
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background:
    "radial-gradient(circle at center, #04130f 0%, #010201 70%)",
  color: "white",
};

const card = {
  width: 520,
  maxWidth: "90%",
  padding: 40,
  borderRadius: 22,
  background:
    "rgba(0,0,0,0.9)",
  backdropFilter:
    "blur(16px)",
  boxShadow:
    "0 0 45px rgba(0,255,136,0.35), 0 25px 80px rgba(0,0,0,0.9)",
  border:
    "1px solid rgba(0,255,136,0.35)",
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
  color: "#00ff88",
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
  background:
    "linear-gradient(90deg,#00ff88,#00cc66)",
  transition:
    "width 0.5s",
};

const stepsWrap = {
  display: "flex",
  justifyContent:
    "space-between",
  marginBottom: 30,
};

const stepItem = {
  textAlign: "center",
  width: "25%",
};

const circle = {
  width: 40,
  height: 40,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  margin:
    "0 auto 8px",
  fontWeight: "bold",
  color: "black",
};

const stepText = {
  fontSize: 13,
};

const summary = {
  background: "#121212",
  padding: 20,
  borderRadius: 14,
  marginTop: 10,
};

const itemsList = {
  display: "flex",
  flexDirection: "column",
  gap: 14,
};

const itemRow = {
  display: "flex",
  justifyContent:
    "space-between",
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
  justifyContent:
    "space-between",
  alignItems: "center",
  gap: 15,
  marginBottom: 10,
  fontSize: 14,
  color: "#aaa",
};

const paymentRow = {
  display: "flex",
  justifyContent:
    "space-between",
  alignItems: "center",
  marginBottom: 10,
};

const totalRow = {
  display: "flex",
  justifyContent:
    "space-between",
  alignItems: "center",
  fontSize: 18,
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

const ordersButton = {
  width: "100%",
  marginTop: 20,
  padding: 12,
  border:
    "1px solid rgba(0,255,136,0.35)",
  borderRadius: 10,
  background:
    "rgba(0,255,136,0.08)",
  color: "#00ff88",
  fontWeight: "bold",
  cursor: "pointer",
};

const help = {
  textAlign: "center",
  marginTop: 20,
  opacity: 0.7,
  cursor: "pointer",
};