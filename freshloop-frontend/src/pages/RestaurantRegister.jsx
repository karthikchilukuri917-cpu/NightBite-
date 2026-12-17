import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { setRestaurantSession } from "../utils/session";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function RestaurantRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    owner_name: "",
    restaurant_name: "",
    place: "",
    city: "",
    email: "",
    password: "",
    fssai_number: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${API_URL}/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.detail || "Registration failed.");
        return;
      }

      /*
       * Registration succeeded.
       *
       * Backend automatically created a JWT for the new
       * restaurant, so save it exactly like a normal login.
       */
      const restaurantUser = {
        role: "restaurant",
        email: data.email,
        restaurant_name: data.restaurant_name,
      };

      setRestaurantSession(data.access_token, restaurantUser);

      localStorage.setItem(
        "restaurant_name",
        data.restaurant_name
      );

      // Directly enter the restaurant dashboard
      navigate("/restaurant/dashboard", {
        replace: true,
      });

    } catch (error) {
      console.error("Registration error:", error);
      alert("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>NIGHTBITE</div>

        <h1 style={styles.title}>
          Restaurant Registration
        </h1>

        <p style={styles.subtitle}>
          Join NightBite and start managing your restaurant.
        </p>

        <form
          onSubmit={handleSubmit}
          style={styles.form}
        >
          <div style={styles.field}>
            <label style={styles.label}>
              Owner Name
            </label>

            <input
              type="text"
              name="owner_name"
              value={form.owner_name}
              onChange={handleChange}
              placeholder="Enter owner name"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Restaurant Name
            </label>

            <input
              type="text"
              name="restaurant_name"
              value={form.restaurant_name}
              onChange={handleChange}
              placeholder="Enter restaurant name"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Place
            </label>

            <input
              type="text"
              name="place"
              value={form.place}
              onChange={handleChange}
              placeholder="Enter area / locality"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              City
            </label>

            <input
              type="text"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="Enter city"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Email
            </label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter email address"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Password
            </label>

            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Create a password (minimum 6 characters)"
              minLength={6}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              FSSAI Number
            </label>

            <input
              type="text"
              name="fssai_number"
              value={form.fssai_number}
              onChange={handleChange}
              placeholder="Enter FSSAI number"
              required
              style={styles.input}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.button,
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading
              ? "Creating Account..."
              : "Create Restaurant Account"}
          </button>
        </form>

        <div style={styles.loginText}>
          Already have a restaurant account?
        </div>

        <button
          type="button"
          onClick={() =>
            navigate("/restaurant/login")
          }
          style={styles.loginButton}
        >
          Sign In
        </button>
      </div>
    </div>
  );
}


const styles = {
  page: {
    minHeight: "100vh",
    background: "#080808",
    color: "#F2F2F2",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "40px 20px",
    boxSizing: "border-box",
  },

  card: {
    width: "100%",
    maxWidth: "520px",
    background: "#111111",
    border: "1px solid #2a2a2a",
    borderRadius: "18px",
    padding: "40px",
    boxSizing: "border-box",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.45)",
  },

  logo: {
    textAlign: "center",
    color: "#C9A96E",
    fontSize: "14px",
    fontWeight: "700",
    letterSpacing: "4px",
    marginBottom: "22px",
  },

  title: {
    margin: 0,
    textAlign: "center",
    fontSize: "30px",
    fontWeight: "600",
    color: "#F2F2F2",
  },

  subtitle: {
    textAlign: "center",
    color: "#8E8E8E",
    fontSize: "14px",
    marginTop: "10px",
    marginBottom: "30px",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  label: {
    fontSize: "13px",
    fontWeight: "500",
    color: "#C8C8C8",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    background: "#080808",
    color: "#F2F2F2",
    border: "1px solid #333333",
    borderRadius: "10px",
    padding: "13px 14px",
    fontSize: "14px",
    outline: "none",
  },

  button: {
    marginTop: "8px",
    width: "100%",
    border: "none",
    borderRadius: "10px",
    padding: "14px",
    background: "#C9A96E",
    color: "#080808",
    fontSize: "14px",
    fontWeight: "700",
    cursor: "pointer",
  },

  loginText: {
    textAlign: "center",
    marginTop: "25px",
    color: "#8E8E8E",
    fontSize: "13px",
  },

  loginButton: {
    display: "block",
    margin: "10px auto 0",
    background: "transparent",
    border: "none",
    color: "#C9A96E",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
};