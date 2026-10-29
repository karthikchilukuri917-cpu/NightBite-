import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function PaymentPage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState([]);
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadCartAndCalculate();
  }, []);

  /* ================= CHECKOUT ================= */

  const loadCartAndCalculate = async () => {
    try {
      setLoading(true);
      setError("");

      const storedCart = JSON.parse(
        localStorage.getItem("cart") || "[]"
      );

      if (!storedCart.length) {
        setError("Your cart is empty.");
        setLoading(false);
        return;
      }

      setCart(storedCart);

      const response = await fetch(
        `${API_URL}/checkout/calculate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: storedCart.map((item) => ({
              surplus_id: Number(item.surplus_id),
              quantity: Number(item.quantity),
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to calculate checkout"
        );
      }

      setBill(data);
    } catch (err) {
      console.error(
        "Checkout calculation error:",
        err
      );

      setError(
        err.message ||
          "Unable to calculate checkout."
      );
    } finally {
      setLoading(false);
    }
  };

  /* ================= CREATE DATABASE ORDER ================= */

  const createDatabaseOrder = async ({
    paymentMethod,
    razorpayOrderId = null,
    razorpayPaymentId = null,
    razorpaySignature = null,
  }) => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error(
        "You are not logged in. Please login again."
      );
    }

    const response = await fetch(
      `${API_URL}/orders`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            surplus_id: Number(item.surplus_id),
            quantity: Number(item.quantity),
          })),

          payment_method: paymentMethod,

          razorpay_order_id:
            razorpayOrderId,

          razorpay_payment_id:
            razorpayPaymentId,

          razorpay_signature:
            razorpaySignature,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail ||
          "Unable to create your order."
      );
    }

    return data;
  };

  /* ================= COD ================= */

  const placeCodOrder = async () => {
    try {
      setPaymentLoading(true);
      if (!cart.length) {
        throw new Error("Your cart is empty.");
      }
      setError("");

      const orderResponse =
        await createDatabaseOrder({
          paymentMethod: "COD",
        });

      const order = orderResponse.order;

      if (!order) {
        throw new Error(
          "Order was created but the server returned no order details."
        );
      }

      localStorage.setItem(
        "latestOrder",
        JSON.stringify({
          ...order,
          payment_method: "COD",
        })
      );

      localStorage.removeItem("cart");

      navigate("/tracking");
    } catch (err) {
      console.error(
        "COD order error:",
        err
      );

      setError(
        err.message ||
          "Unable to place COD order."
      );

      setPaymentLoading(false);
    }
  };

  /* ================= RAZORPAY SCRIPT ================= */

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script =
        document.createElement("script");

      script.src =
        "https://checkout.razorpay.com/v1/checkout.js";

      script.onload = () => resolve(true);

      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });
  };

  /* ================= CREATE RAZORPAY ORDER ================= */

  const createBackendPaymentOrder =
    async () => {
      const response = await fetch(
        `${API_URL}/payment/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              surplus_id: Number(
                item.surplus_id
              ),
              quantity: Number(
                item.quantity
              ),
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Unable to create payment order"
        );
      }

      return data;
    };

  /* ================= VERIFY REAL PAYMENT ================= */

  const verifyPayment = async ({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  }) => {
    const response = await fetch(
      `${API_URL}/payment/verify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail ||
          "Payment verification failed"
      );
    }

    return data;
  };

  /* ================= TEST PAYMENT ================= */

  const simulateSuccessfulPayment =
    async () => {
      try {
        setPaymentLoading(true);
        if (!cart.length) {
          throw new Error("Your cart is empty.");
        }
        setError("");

        const token =
          localStorage.getItem("token");

        if (!token) {
          throw new Error(
            "You are not logged in. Please login again."
          );
        }

        /*
         * This endpoint is DEVELOPMENT ONLY.
         *
         * It creates a real PAID database order
         * without charging real money.
         */
        const response = await fetch(
          `${API_URL}/payment/test-success`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              items: cart.map((item) => ({
                surplus_id: Number(
                  item.surplus_id
                ),
                quantity: Number(
                  item.quantity
                ),
              })),
            }),
          }
        );

        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail ||
              "Test payment failed"
          );
        }

        /*
         * Save temporary order information
         * for the tracking page.
         */
        const order =
          data.orders?.[0];

        if (!order) {
          throw new Error(
            "Test payment succeeded but the server returned no order details."
          );
        }

        localStorage.setItem(
          "latestOrder",
          JSON.stringify({
            ...order,
            payment_method:
              "RAZORPAY",
            test_payment: true,
          })
        );

        /*
         * The order has now been created
         * in the database and stock has
         * already been decreased.
         */
        localStorage.removeItem(
          "cart"
        );

        navigate("/tracking");
      } catch (err) {
        console.error(
          "Test payment error:",
          err
        );

        setError(
          err.message ||
            "Unable to simulate payment."
        );

        setPaymentLoading(false);
      }
    };

  /* ================= REAL RAZORPAY ================= */

  const handleOnlinePayment = async () => {
    try {
      setPaymentLoading(true);
      if (!cart.length) {
        throw new Error("Your cart is empty.");
      }
      setError("");

      const razorpayLoaded =
        await loadRazorpay();

      if (!razorpayLoaded) {
        throw new Error(
          "Unable to load Razorpay. Please try again."
        );
      }

      /*
       * Backend calculates the authoritative amount.
       */
      const backendOrder =
        await createBackendPaymentOrder();

      const options = {
        key: backendOrder.key,

        amount: backendOrder.amount,

        currency: backendOrder.currency,

        name: "NightBite",

        description:
          "Fresh food surplus order",

        order_id:
          backendOrder.order_id,

        handler: async function (
          response
        ) {
          try {
            setPaymentLoading(true);
            setError("");

            /*
             * STEP 1:
             * Verify Razorpay signature.
             */
            const verification =
              await verifyPayment(
                response
              );

            if (
              !verification.verified
            ) {
              throw new Error(
                "Payment could not be verified."
              );
            }

            /*
             * STEP 2:
             * Create database order.
             *
             * The signature is also sent
             * to /orders, where the backend
             * independently verifies it.
             */
            const orderResponse =
              await createDatabaseOrder({
                paymentMethod:
                  "RAZORPAY",

                razorpayOrderId:
                  response.razorpay_order_id,

                razorpayPaymentId:
                  response.razorpay_payment_id,

                razorpaySignature:
                  response.razorpay_signature,
              });

            const order =
              orderResponse.order;

            if (!order) {
              throw new Error(
                "Payment was verified but the server returned no order details."
              );
            }

            localStorage.setItem(
              "latestOrder",
              JSON.stringify({
                ...order,

                payment_method:
                  "RAZORPAY",

                razorpay_order_id:
                  response.razorpay_order_id,

                razorpay_payment_id:
                  response.razorpay_payment_id,
              })
            );

            localStorage.removeItem(
              "cart"
            );

            navigate("/tracking");
          } catch (err) {
            console.error(
              "Payment/order error:",
              err
            );

            setError(
              err.message ||
                "Payment was successful but order creation failed. Please contact support."
            );

            setPaymentLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            setPaymentLoading(false);
          },
        },

        theme: {
          color: "#00ff88",
        },
      };

      const razorpay =
        new window.Razorpay(
          options
        );

      razorpay.on(
        "payment.failed",
        function (response) {
          console.error(
            "Razorpay payment failed:",
            response.error
          );

          setError(
            response.error?.description ||
              "Payment failed. Please try again."
          );

          setPaymentLoading(false);
        }
      );

      razorpay.open();
    } catch (err) {
      console.error(
        "Payment error:",
        err
      );

      setError(
        err.message ||
          "Unable to start payment."
      );

      setPaymentLoading(false);
    }
  };

  /* ================= UI ================= */

  if (loading) {
    return (
      <div className="payment-page">
        <h2>
          Calculating your order...
        </h2>
      </div>
    );
  }

  if (error && !bill) {
    return (
      <div className="payment-page">
        <h2>
          Checkout Error
        </h2>

        <p>{error}</p>

        <button
          onClick={() =>
            navigate("/restaurants")
          }
        >
          Back to Restaurants
        </button>
      </div>
    );
  }

  if (!bill) {
    return null;
  }

  return (
    <div className="payment-page">
      <h1>Payment</h1>

      {error && (
        <div className="payment-error">
          {error}
        </div>
      )}

      <div className="order-summary">
        <h2>
          Order Summary
        </h2>

        {bill.items.map(
          (item) => (
            <div
              key={
                item.surplus_id
              }
              className="order-item"
            >
              <div>
                <strong>
                  {item.item}
                </strong>

                <p>
                  ₹
                  {
                    item.unit_price
                  }{" "}
                  ×{" "}
                  {
                    item.quantity
                  }
                </p>
              </div>

              <strong>
                ₹
                {
                  item.subtotal
                }
              </strong>
            </div>
          )
        )}

        <hr />

        <div className="bill-row">
          <span>
            Subtotal
          </span>

          <span>
            ₹{bill.subtotal}
          </span>
        </div>

        <div className="bill-row">
          <span>
            Tax
          </span>

          <span>
            ₹{bill.tax}
          </span>
        </div>

        <div className="bill-row">
          <span>
            Delivery Fee
          </span>

          <span>
            ₹
            {
              bill.delivery_fee
            }
          </span>
        </div>

        <div className="bill-row">
          <span>
            Night Fee
          </span>

          <span>
            ₹
            {
              bill.night_fee
            }
          </span>
        </div>

        <hr />

        <div className="bill-row total-row">
          <strong>
            Total
          </strong>

          <strong>
            ₹{bill.total}
          </strong>
        </div>
      </div>

      <div className="payment-actions">

        {/* ================= COD ================= */}

        <button
          onClick={
            placeCodOrder
          }
          disabled={
            paymentLoading
          }
        >
          {paymentLoading
            ? "Processing..."
            : "Cash on Delivery"}
        </button>

        {/* ================= REAL RAZORPAY ================= */}

        <button
          onClick={
            handleOnlinePayment
          }
          disabled={
            paymentLoading
          }
        >
          {paymentLoading
            ? "Processing..."
            : `Pay ₹${bill.total}`}
        </button>

        {/* ================= DEVELOPMENT ONLY ================= */}

        <button
          onClick={
            simulateSuccessfulPayment
          }
          disabled={
            paymentLoading
          }
          style={{
            marginTop: "12px",
            border:
              "1px dashed #00ff88",
            background:
              "rgba(0, 255, 136, 0.08)",
            color: "#00ff88",
          }}
        >
          {paymentLoading
            ? "Processing..."
            : "🧪 Simulate Successful Payment"}
        </button>

      </div>
    </div>
  );
}

export default PaymentPage;