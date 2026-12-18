import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCustomerToken } from "../utils/session";

export default function Checkout() {
  const navigate = useNavigate();

  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [addressLoading, setAddressLoading] = useState(true);
  const [addressError, setAddressError] = useState("");

  const navigateToAddressManager = () => {
    navigate("/customer/dashboard", {
      state: { section: "addresses" },
    });
  };

  const loadAddresses = useCallback(async () => {
    try {
      setAddressLoading(true);
      setAddressError("");

      const token = getCustomerToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/customer/addresses`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load saved addresses."
        );
      }

      const addressList = Array.isArray(data)
        ? data
        : data.addresses || [];

      if (!Array.isArray(addressList)) {
        throw new Error("The server returned an invalid address list.");
      }

      setAddresses(addressList);

      const savedSelection = sessionStorage.getItem(
        "nightbite_selected_address_id"
      );

      const savedAddress = addressList.find(
        (address) =>
          String(address.id) === String(savedSelection)
      );

      const defaultAddress = addressList.find(
        (address) => address.is_default
      );

      const selectedAddress =
        savedAddress || defaultAddress || addressList[0];

      setSelectedAddressId(
        selectedAddress ? String(selectedAddress.id) : ""
      );
    } catch (error) {
      console.error("Address loading error:", error);
      setAddressError(error.message);
    } finally {
      setAddressLoading(false);
    }
  }, []);

  /*
   * ===== LOAD + NORMALIZE CART =====
   *
   * Older cart data used "qty".
   * FreshLoop now uses "quantity" everywhere.
   *
   * If both exist, "qty" represents the latest value
   * selected by the user on the Checkout screen.
   */
  useEffect(() => {
    try {
      const storedCart = JSON.parse(
        localStorage.getItem("cart") || "[]"
      );

      const normalizedCart = storedCart.map((item) => {
        const quantity =
          Number(item.qty ?? item.quantity ?? 1);

        return {
          ...item,
          quantity: Math.max(1, quantity),
        };
      });

      /*
       * Remove the old "qty" field completely.
       */
      const cleanedCart = normalizedCart.map(
        ({ qty, ...item }) => item
      );

      setCart(cleanedCart);

      localStorage.setItem(
        "cart",
        JSON.stringify(cleanedCart)
      );
    } catch (error) {
      console.error(
        "Unable to load cart:",
        error
      );

      setCart([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  /* ===== QUANTITY ===== */

  const changeQty = (index, delta) => {
    const updated = [...cart];

    const currentQuantity =
      Number(updated[index].quantity) || 1;

    const newQuantity = Math.max(
      1,
      currentQuantity + delta
    );

    updated[index] = {
      ...updated[index],
      quantity: newQuantity,
    };

    setCart(updated);

    localStorage.setItem(
      "cart",
      JSON.stringify(updated)
    );
  };

  /* ===== REMOVE ===== */

  const removeItem = (index) => {
    const updated = cart.filter(
      (_, i) => i !== index
    );

    setCart(updated);

    localStorage.setItem(
      "cart",
      JSON.stringify(updated)
    );
  };

  /* ===== BILL ===== */

  const subtotal = cart.reduce(
    (sum, item) => {
      const quantity =
        Number(item.quantity) || 1;

      const price =
        Number(item.discount_price) || 0;

      return sum + price * quantity;
    },
    0
  );

  const roundedSubtotal = Math.round(subtotal);

  const tax = Math.round(
    roundedSubtotal * 0.05
  );

  const delivery = 30;
  const nightFee = 15;

  const total =
    roundedSubtotal +
    tax +
    delivery +
    nightFee;

  /* ===== PLACE ORDER ===== */

  const placeOrder = () => {
    if (!cart.length) {
      return;
    }

    if (!selectedAddressId) {
      setAddressError("Please select a delivery address.");
      return;
    }

    localStorage.setItem(
      "cart",
      JSON.stringify(cart)
    );

    sessionStorage.setItem(
      "nightbite_selected_address_id",
      selectedAddressId
    );

    navigate("/payment", { replace: true });
  };

  if (loading) {
    return (
      <div style={page}>
        <div style={card}>
          <h2>Loading Checkout...</h2>
        </div>
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={bgPattern}></div>

      <div style={card}>
        {/* HEADER */}

        <div style={header}>
          <span>🧾</span>

          <h1 style={{ margin: 0 }}>
            Checkout
          </h1>
        </div>

        {/* EMPTY CART */}

        {cart.length === 0 ? (
          <div>
            <p>Your cart is empty.</p>

            <button
              style={orderBtn}
              onClick={() =>
                navigate("/restaurants")
              }
            >
              Go to Marketplace
            </button>
          </div>
        ) : (
          <>
            {/* DELIVERY ADDRESS */}

            <div style={addressSection}>
              <h2>Delivery Address</h2>

              {addressLoading ? (
                <p>Loading saved addresses...</p>
              ) : addressError ? (
                <div>
                  <p style={{ color: "#ff7777" }}>
                    {addressError}
                  </p>

                  <button
                    type="button"
                    style={addressBtn}
                    onClick={navigateToAddressManager}
                  >
                    Manage Addresses
                  </button>
                </div>
              ) : addresses.length === 0 ? (
                <div>
                  <p>No saved delivery addresses found.</p>

                  <button
                    type="button"
                    style={addressBtn}
                    onClick={navigateToAddressManager}
                  >
                    Add Delivery Address
                  </button>
                </div>
              ) : (
                <>
                  {addresses.map((address) => (
                    <label
                      key={address.id}
                      style={{
                        ...addressCard,
                        border:
                          String(selectedAddressId) === String(address.id)
                            ? "2px solid #d8bb77"
                            : "1px solid #555",
                      }}
                    >
                      <input
                        type="radio"
                        name="deliveryAddress"
                        value={address.id}
                        checked={
                          String(selectedAddressId) === String(address.id)
                        }
                        onChange={() => {
                          setSelectedAddressId(String(address.id));
                          setAddressError("");
                        }}
                      />

                      <div>
                        <strong>
                          {address.label}
                          {address.is_default ? " (Default)" : ""}
                        </strong>

                        <p>{address.recipient_name}</p>
                        <p>{address.mobile}</p>

                        <p>
                          {[
                            address.house_number,
                            address.street,
                            address.landmark,
                            address.area,
                            address.city,
                            address.state,
                            address.postal_code,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    </label>
                  ))}

                  <button
                    type="button"
                    style={addressBtn}
                    onClick={navigateToAddressManager}
                  >
                    Manage Addresses
                  </button>
                </>
              )}
            </div>

            {/* ITEMS */}

            {cart.map((item, index) => {
              const quantity =
                Number(item.quantity) || 1;

              const price =
                Number(item.discount_price) || 0;

              return (
                <div
                  key={
                    item.surplus_id ??
                    `${item.item}-${index}`
                  }
                  style={itemRow}
                >
                  <span style={itemName}>
                    {item.item}
                  </span>

                  {/* QUANTITY */}

                  <div style={qtyBox}>
                    <button
                      style={qtyBtn}
                      onClick={() =>
                        changeQty(index, -1)
                      }
                    >
                      −
                    </button>

                    <span>
                      {quantity}
                    </span>

                    <button
                      style={qtyBtn}
                      onClick={() =>
                        changeQty(index, 1)
                      }
                    >
                      +
                    </button>
                  </div>

                  {/* UNIT PRICE */}

                  <span>
                    ₹{price}
                  </span>

                  {/* REMOVE */}

                  <button
                    style={removeBtn}
                    onClick={() =>
                      removeItem(index)
                    }
                  >
                    ✕
                  </button>
                </div>
              );
            })}

            <hr style={divider} />

            {/* BILLING */}

            <div style={billRow}>
              <span>
                Billing Summary
              </span>

              <span>
                ₹{roundedSubtotal}
              </span>
            </div>

            <div style={billRow}>
              <span>Taxes</span>

              <span>
                ₹{tax}
              </span>
            </div>

            <div style={billRow}>
              <span>
                Delivery Fee
              </span>

              <span>
                ₹{delivery}
              </span>
            </div>

            <div style={billRow}>
              <span>
                Night Fee
              </span>

              <span>
                ₹{nightFee}
              </span>
            </div>

            <hr style={divider} />

            <h2 style={totalText}>
              Total: ₹{total}
            </h2>

            <p style={help}>
              Need Help?
            </p>

            {/* BUTTON */}

            <button
              style={orderBtn}
              onClick={placeOrder}
            >
              Place Order
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const page = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background:
    "radial-gradient(circle at center,#04130f 0%,#010201 70%)",
  color: "white",
  position: "relative",
  overflow: "hidden",
  paddingTop: 120,
};

/* Circuit background */

const bgPattern = {
  position: "absolute",
  inset: 0,
  backgroundImage:
    "linear-gradient(rgba(0,255,136,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,136,0.07) 1px, transparent 1px)",
  backgroundSize: "60px 60px",
  opacity: 0.25,
};

/* Card */

const card = {
  width: 500,
  padding: 30,
  borderRadius: 22,
  background: "rgba(0,0,0,0.85)",
  backdropFilter: "blur(16px)",
  border: "2px solid #00ff88",
  boxShadow:
    "0 0 45px rgba(0,255,136,0.6), 0 25px 80px rgba(0,0,0,0.9)",
  zIndex: 1,
};

/* Header */

const header = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  marginBottom: 20,
};

/* Item row */

const itemRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 10,
  background: "#0e0e0e",
  padding: 12,
  borderRadius: 12,
  marginBottom: 10,
};

const itemName = {
  flex: 1,
};

/* Quantity */

const qtyBox = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  background: "#1a1a1a",
  padding: "6px 10px",
  borderRadius: 10,
};

const qtyBtn = {
  background: "#333",
  border: "none",
  color: "white",
  padding: "2px 8px",
  borderRadius: 6,
  cursor: "pointer",
};

/* Remove */

const removeBtn = {
  background: "#ff2b2b",
  border: "none",
  color: "white",
  borderRadius: 8,
  padding: "4px 10px",
  cursor: "pointer",
};

/* Billing */

const billRow = {
  display: "flex",
  justifyContent: "space-between",
  margin: "6px 0",
};

const divider = {
  borderColor: "#00ff88",
  opacity: 0.3,
};

const totalText = {
  marginTop: 10,
};

/* Help */

const help = {
  opacity: 0.7,
  fontSize: 14,
  marginBottom: 10,
};

/* Button */

const orderBtn = {
  width: "100%",
  padding: 16,
  borderRadius: 14,
  border: "none",
  fontSize: 18,
  fontWeight: "bold",
  background:
    "linear-gradient(135deg,#00ff88,#00cc66)",
  color: "black",
  cursor: "pointer",
  boxShadow:
    "0 0 25px rgba(0,255,136,0.8)",
};

const addressSection = {
  marginBottom: 25,
  padding: 15,
  background: "#101010",
  borderRadius: 12,
};

const addressCard = {
  display: "flex",
  alignItems: "flex-start",
  gap: 12,
  padding: 14,
  marginBottom: 12,
  borderRadius: 10,
  background: "#191919",
  cursor: "pointer",
};

const addressBtn = {
  padding: "10px 16px",
  marginTop: 10,
  border: "1px solid #d8bb77",
  borderRadius: 8,
  background: "transparent",
  color: "#d8bb77",
  cursor: "pointer",
};