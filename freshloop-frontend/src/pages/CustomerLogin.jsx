import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

export default function CustomerLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Invalid email or password"
        );
      }

      if (!data.access_token) {
        throw new Error(
          "Login succeeded but no access token was returned."
        );
      }

      /*
       * Store the REAL backend JWT.
       *
       * POST /orders will use this token later.
       */
      localStorage.setItem(
        "token",
        data.access_token
      );

      /*
       * Keep the existing FreshLoop user object
       * for the Navbar/profile UI.
       */
      const existingName =
        localStorage.getItem("name") ||
        "Customer";

      const userData = {
        role: "customer",
        name: existingName,
        email: email.trim(),
      };

      localStorage.setItem(
        "user",
        JSON.stringify(userData)
      );

      /*
       * Authentication is now complete.
       *
       * No fake OTP step.
       */
      navigate("/restaurants");
    } catch (err) {
      console.error(
        "Customer login error:",
        err
      );

      setError(
        err.message ||
          "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={page}>
      <div style={bgPattern}></div>

      <div style={card}>
        <h1 style={title}>
          Login to{" "}
          <span style={brand}>
            FreshLoop
          </span>{" "}
          🌙
        </h1>

        {error && (
          <div style={errorBox}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          {/* EMAIL */}

          <div style={inputWrap}>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              style={input}
              autoComplete="email"
            />
          </div>

          {/* PASSWORD */}

          <div style={inputWrap}>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              style={input}
              autoComplete="current-password"
            />
          </div>

          {/* LOGIN */}

          <button
            type="submit"
            style={button}
            disabled={loading}
          >
            {loading
              ? "Logging in..."
              : "Login"}
          </button>
        </form>

        <p style={help}>
          Need Help?
        </p>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const page = {
  minHeight: "100dvh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
  boxSizing: "border-box",
  background:
    "radial-gradient(circle at center, #04130f 0%, #010201 70%)",
  position: "relative",
  overflow: "hidden",
  color: "white",
};

const bgPattern = {
  position: "absolute",
  inset: 0,
  backgroundImage:
    "linear-gradient(rgba(0,255,136,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,136,0.07) 1px, transparent 1px)",
  backgroundSize: "60px 60px",
  opacity: 0.25,
};

const card = {
  width: 420,
  padding: 40,
  borderRadius: 22,
  background: "rgba(0,0,0,0.85)",
  backdropFilter: "blur(16px)",
  boxShadow:
    "0 0 45px rgba(0,255,136,0.35), 0 25px 80px rgba(0,0,0,0.9)",
  border:
    "1px solid rgba(0,255,136,0.35)",
  textAlign: "center",
  position: "relative",
  zIndex: 1,
};

const title = {
  marginBottom: 25,
  fontWeight: 700,
};

const brand = {
  color: "#00ff88",
  textShadow: "0 0 12px #00ff88",
};

const inputWrap = {
  position: "relative",
  marginBottom: 16,
  borderRadius: 12,
  border:
    "2px solid #00ff88",
  boxShadow:
    "0 0 18px rgba(0,255,136,0.35)",
};

const input = {
  width: "100%",
  boxSizing: "border-box",
  padding: "16px",
  borderRadius: 12,
  border: "none",
  outline: "none",
  fontSize: 16,
  background:
    "rgba(255,255,255,0.9)",
  color: "black",
};

const button = {
  width: "100%",
  padding: "16px",
  borderRadius: 14,
  border: "none",
  fontSize: 17,
  fontWeight: "bold",
  cursor: "pointer",
  background:
    "linear-gradient(135deg,#00ff88,#00cc66)",
  color: "black",
  boxShadow:
    "0 0 25px rgba(0,255,136,0.8), inset 0 -3px 0 rgba(0,0,0,0.2)",
};

const errorBox = {
  marginBottom: 18,
  padding: 12,
  borderRadius: 10,
  background:
    "rgba(255,50,50,0.15)",
  border:
    "1px solid rgba(255,80,80,0.6)",
  color: "#ff8080",
  fontSize: 14,
};

const help = {
  marginTop: 18,
  opacity: 0.7,
  fontSize: 14,
};