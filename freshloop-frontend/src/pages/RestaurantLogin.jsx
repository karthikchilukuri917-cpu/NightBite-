import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function RestaurantLogin() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.detail || "Invalid credentials");
        return;
      }

      /* SAVE TOKEN */
      localStorage.setItem("token", data.access_token);

      /* SAVE RESTAURANT SESSION USER */
      const userData = {
        role: "restaurant",
        type: null,
        name: data.restaurant_name || "Restaurant",
        email: form.email,
      };

      localStorage.setItem("user", JSON.stringify(userData));

      /* REDIRECT */
      navigate("/restaurant/dashboard");
    } catch (error) {
      console.error(error);
      alert("Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={page}>
      {/* Background glow */}
      <div style={goldGlow}></div>
      <div style={silverGlow}></div>

      <div style={glassCard}>
        {/* BRAND */}
        <div style={brand}>
          <div style={brandIcon}>☾</div>

          <div>
            <div style={brandName}>NIGHTBITE</div>
            <div style={brandSubtitle}>RESTAURANT PORTAL</div>
          </div>
        </div>

        {/* TITLE */}
        <div style={headingSection}>
          <h1 style={title}>Welcome back.</h1>

          <p style={subtitle}>
            Sign in to manage your restaurant and tonight's
            offerings.
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={handleLogin} style={formStyle}>
          <div style={field}>
            <label style={label}>EMAIL ADDRESS</label>

            <input
              style={input}
              placeholder="Enter your email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div style={field}>
            <div style={passwordHeader}>
              <label style={label}>PASSWORD</label>

              <span style={forgotPassword}>
                Forgot password?
              </span>
            </div>

            <input
              style={input}
              placeholder="Enter your password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            style={{
              ...button,
              opacity: loading ? 0.65 : 1,
              cursor: loading ? "not-allowed" : "pointer",
            }}
            disabled={loading}
          >
            <span>
              {loading ? "SIGNING IN..." : "SIGN IN"}
            </span>

            {!loading && <span style={buttonArrow}>→</span>}
          </button>
        </form>

        {/* CREATE ACCOUNT */}
        <div style={registerSection}>
          <span style={registerText}>
            New to NightBite?
          </span>

          <button
            type="button"
            style={registerButton}
            onClick={() => navigate("/restaurant/register")}
          >
            Create Restaurant Account
          </button>
        </div>

        {/* FOOTER */}
        <div style={footer}>
          <span style={footerLine}></span>

          <span style={footerText}>
            GOOD FOOD. BETTER NIGHTS.
          </span>

          <span style={footerLine}></span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   PAGE
========================================================= */

const page = {
  minHeight: "100dvh",
  width: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  position: "relative",
  overflow: "hidden",
  background:
    "radial-gradient(circle at 50% 20%, rgba(201,169,110,0.08), transparent 32%), #080808",
  color: "#F2F2F2",
  padding: "20px",
  boxSizing: "border-box",
};

/* =========================================================
   BACKGROUND GLOWS
========================================================= */

const goldGlow = {
  position: "absolute",
  width: 420,
  height: 420,
  borderRadius: "50%",
  background: "rgba(201,169,110,0.055)",
  filter: "blur(100px)",
  top: -150,
  right: -100,
  pointerEvents: "none",
};

const silverGlow = {
  position: "absolute",
  width: 350,
  height: 350,
  borderRadius: "50%",
  background: "rgba(200,200,200,0.025)",
  filter: "blur(110px)",
  bottom: -150,
  left: -100,
  pointerEvents: "none",
};

/* =========================================================
   CARD
========================================================= */

const glassCard = {
  width: "100%",
  maxWidth: "480px",
  maxHeight: "calc(100dvh - 40px)",
  overflowY: "auto",
  padding: "38px 38px 30px",
  boxSizing: "border-box",
  borderRadius: 22,
  background:
    "linear-gradient(145deg, rgba(24,24,24,0.96), rgba(12,12,12,0.97))",
  border: "1px solid rgba(201,169,110,0.24)",
  boxShadow:
    "0 30px 100px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.035)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  position: "relative",
  zIndex: 2,
};

/* =========================================================
   BRAND
========================================================= */

const brand = {
  display: "flex",
  alignItems: "center",
  gap: 11,
  marginBottom: 38,
};

const brandIcon = {
  width: 38,
  height: 38,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "50%",
  border: "1px solid rgba(201,169,110,0.4)",
  color: "#C9A96E",
  fontSize: 23,
  background: "rgba(201,169,110,0.06)",
};

const brandName = {
  fontSize: 17,
  fontWeight: 850,
  letterSpacing: "0.08em",
  color: "#F2F2F2",
};

const brandSubtitle = {
  marginTop: 3,
  fontSize: 8,
  fontWeight: 700,
  letterSpacing: "0.18em",
  color: "#8E8E8E",
};

/* =========================================================
   HEADING
========================================================= */

const headingSection = {
  marginBottom: 30,
};

const title = {
  margin: 0,
  fontSize: 38,
  lineHeight: 1,
  letterSpacing: "-0.045em",
  fontWeight: 800,
  color: "#F2F2F2",
};

const subtitle = {
  margin: "13px 0 0",
  maxWidth: 350,
  color: "#8E8E8E",
  fontSize: 13,
  lineHeight: 1.6,
};

/* =========================================================
   FORM
========================================================= */

const formStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 20,
};

const field = {
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

const passwordHeader = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
};

const label = {
  fontSize: 9,
  fontWeight: 800,
  letterSpacing: "0.15em",
  color: "#8E8E8E",
};

const forgotPassword = {
  fontSize: 10,
  color: "#C9A96E",
  cursor: "pointer",
};

const input = {
  width: "100%",
  boxSizing: "border-box",
  padding: "14px 15px",
  borderRadius: 11,
  border: "1px solid rgba(200,200,200,0.13)",
  outline: "none",
  background: "rgba(255,255,255,0.045)",
  color: "#F2F2F2",
  fontSize: 13,
  transition: "all 0.2s ease",
};

const button = {
  marginTop: 5,
  width: "100%",
  padding: "14px 17px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  borderRadius: 11,
  border: "1px solid rgba(224,192,128,0.7)",
  background:
    "linear-gradient(135deg, #C9A96E, #E0C080)",
  color: "#080808",
  fontSize: 12,
  fontWeight: 900,
  letterSpacing: "0.08em",
  boxShadow:
    "0 10px 30px rgba(201,169,110,0.12)",
  transition: "all 0.2s ease",
};

const buttonArrow = {
  fontSize: 18,
  fontWeight: 400,
};

/* =========================================================
   REGISTER
========================================================= */

const registerSection = {
  marginTop: 25,
  paddingTop: 22,
  borderTop: "1px solid rgba(255,255,255,0.07)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 10,
};

const registerText = {
  color: "#777777",
  fontSize: 11,
};

const registerButton = {
  border: "none",
  background: "transparent",
  color: "#C9A96E",
  fontSize: 12,
  fontWeight: 800,
  cursor: "pointer",
  padding: 0,
};

/* =========================================================
   FOOTER
========================================================= */

const footer = {
  marginTop: 30,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
};

const footerLine = {
  width: 30,
  height: 1,
  background: "rgba(255,255,255,0.08)",
};

const footerText = {
  color: "#555555",
  fontSize: 7,
  fontWeight: 800,
  letterSpacing: "0.16em",
};

/* =========================================================
   RESPONSIVE
========================================================= */

if (typeof document !== "undefined") {
  const styleId = "nightbite-restaurant-login-responsive";

  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");

    style.id = styleId;

    style.innerHTML = `
      @media (max-width: 520px) {
        .nightbite-restaurant-login-card {
          padding: 30px 24px 25px !important;
        }
      }
    `;

    document.head.appendChild(style);
  }
}