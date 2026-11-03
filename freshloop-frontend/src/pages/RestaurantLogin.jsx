import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function RestaurantLogin() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const API_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.detail || "Invalid email or password.");
        return;
      }

      if (!data.access_token) {
        setError("Login failed. Authentication token was not received.");
        return;
      }

      // SAVE TOKEN
      localStorage.setItem("token", data.access_token);

      // SAVE RESTAURANT SESSION
      const userData = {
        role: "restaurant",
        type: null,
        name: data.restaurant_name || "Restaurant",
        email: form.email.trim(),
      };

      localStorage.setItem("user", JSON.stringify(userData));

      // REDIRECT
      navigate("/restaurant/dashboard");
    } catch (err) {
      console.error("Restaurant login error:", err);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* GLOBAL VIEWPORT + SCROLLBAR RULES */}
      <style>{`
        html,
        body,
        #root {
          width: 100%;
          height: 100%;
          margin: 0;
          overflow: hidden !important;
        }

        * {
          box-sizing: border-box;
        }

        .restaurant-login-page {
          width: 100%;
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .restaurant-login-card {
          max-height: 90vh;
          max-height: 90dvh;
          overflow-y: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
          overscroll-behavior: contain;
        }

        .restaurant-login-card::-webkit-scrollbar {
          display: none;
        }

        .restaurant-login-input:focus {
          border-color: rgba(201,169,110,0.8) !important;
          box-shadow: 0 0 0 3px rgba(201,169,110,0.08);
        }

        .restaurant-login-button:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }

        .restaurant-login-register:hover {
          color: #E0C080 !important;
        }

        @media (max-width: 520px) {
          .restaurant-login-card {
            padding: 28px 22px 24px !important;
            border-radius: 18px !important;
          }

          .restaurant-login-title {
            font-size: 30px !important;
          }
        }

        @media (max-height: 650px) {
          .restaurant-login-card {
            padding-top: 22px !important;
            padding-bottom: 20px !important;
          }

          .restaurant-login-brand {
            margin-bottom: 22px !important;
          }

          .restaurant-login-heading {
            margin-bottom: 20px !important;
          }

          .restaurant-login-footer {
            margin-top: 20px !important;
          }
        }
      `}</style>

      <div className="restaurant-login-page" style={styles.page}>
        <div style={styles.goldGlow}></div>
        <div style={styles.silverGlow}></div>

        <div className="restaurant-login-card" style={styles.card}>
          {/* BRAND */}
          <div className="restaurant-login-brand" style={styles.brand}>
            <div style={styles.brandIcon}>☾</div>

            <div>
              <div style={styles.brandName}>NIGHTBITE</div>
              <div style={styles.brandSubtitle}>
                RESTAURANT PORTAL
              </div>
            </div>
          </div>

          {/* HEADING */}
          <div
            className="restaurant-login-heading"
            style={styles.headingSection}
          >
            <h1
              className="restaurant-login-title"
              style={styles.heading}
            >
              Welcome back.
            </h1>

            <p style={styles.subtitle}>
              Sign in to manage your restaurant, update your offerings
              and manage your NightBite dashboard.
            </p>
          </div>

          {/* LOGIN FORM */}
          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>EMAIL ADDRESS</label>

              <input
                className="restaurant-login-input"
                style={styles.input}
                type="email"
                name="email"
                placeholder="Enter your restaurant email"
                value={form.email}
                onChange={handleChange}
                autoComplete="username"
                required
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>PASSWORD</label>

              <div style={styles.passwordWrapper}>
                <input
                  className="restaurant-login-input"
                  style={styles.passwordInput}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  style={styles.togglePassword}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {error && (
              <div style={styles.error}>
                {error}
              </div>
            )}

            <button
              className="restaurant-login-button"
              type="submit"
              style={{
                ...styles.button,
                opacity: loading ? 0.65 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
              disabled={loading}
            >
              <span>
                {loading ? "SIGNING IN..." : "SIGN IN"}
              </span>

              {!loading && (
                <span style={{ fontSize: "20px" }}>→</span>
              )}
            </button>
          </form>

          {/* REGISTER */}
          <div style={styles.registerSection}>
            <span style={styles.registerText}>
              New to NightBite?
            </span>

            <button
              className="restaurant-login-register"
              type="button"
              style={styles.registerButton}
              onClick={() => navigate("/restaurant/register")}
            >
              Create Restaurant Account →
            </button>
          </div>

          {/* FOOTER */}
          <div
            className="restaurant-login-footer"
            style={styles.footer}
          >
            GOOD FOOD. BETTER NIGHTS.
          </div>
        </div>
      </div>
    </>
  );
}

/* =========================================
   STYLES
========================================= */

const styles = {
  page: {
    position: "relative",
    background:
      "radial-gradient(circle at 50% 20%, rgba(201,169,110,0.09), transparent 35%), #080808",
    color: "#F2F2F2",
    fontFamily: "Arial, sans-serif",
    padding: "15px",
  },

  goldGlow: {
    position: "absolute",
    width: "400px",
    height: "400px",
    borderRadius: "50%",
    background: "rgba(201,169,110,0.07)",
    filter: "blur(110px)",
    top: "-160px",
    right: "-100px",
    pointerEvents: "none",
  },

  silverGlow: {
    position: "absolute",
    width: "350px",
    height: "350px",
    borderRadius: "50%",
    background: "rgba(200,200,200,0.025)",
    filter: "blur(110px)",
    bottom: "-150px",
    left: "-100px",
    pointerEvents: "none",
  },

  card: {
    width: "100%",
    maxWidth: "460px",
    padding: "38px",
    borderRadius: "23px",
    background:
      "linear-gradient(145deg, rgba(25,25,25,0.97), rgba(12,12,12,0.98))",
    border: "1px solid rgba(201,169,110,0.3)",
    boxShadow: "0 30px 100px rgba(0,0,0,0.7)",
    backdropFilter: "blur(20px)",
    position: "relative",
    zIndex: 2,
  },

  brand: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    marginBottom: "35px",
  },

  brandIcon: {
    width: "43px",
    height: "43px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    border: "1px solid rgba(201,169,110,0.5)",
    color: "#D4AF37",
    fontSize: "25px",
    background: "rgba(201,169,110,0.07)",
  },

  brandName: {
    fontSize: "19px",
    fontWeight: "900",
    letterSpacing: "3px",
    color: "#F2F2F2",
  },

  brandSubtitle: {
    marginTop: "5px",
    fontSize: "9px",
    fontWeight: "700",
    letterSpacing: "2px",
    color: "#C9A96E",
  },

  headingSection: {
    marginBottom: "30px",
  },

  heading: {
    margin: 0,
    fontSize: "34px",
    fontWeight: "800",
    letterSpacing: "-1px",
    color: "#F2F2F2",
  },

  subtitle: {
    margin: "12px 0 0",
    color: "#999",
    fontSize: "13px",
    lineHeight: "1.7",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "9px",
  },

  label: {
    fontSize: "10px",
    fontWeight: "800",
    letterSpacing: "1.5px",
    color: "#C9A96E",
  },

  input: {
    width: "100%",
    padding: "15px",
    borderRadius: "11px",
    border: "1px solid rgba(200,200,200,0.15)",
    outline: "none",
    background: "rgba(255,255,255,0.045)",
    color: "#F2F2F2",
    fontSize: "14px",
  },

  passwordWrapper: {
    position: "relative",
  },

  passwordInput: {
    width: "100%",
    padding: "15px 65px 15px 15px",
    borderRadius: "11px",
    border: "1px solid rgba(200,200,200,0.15)",
    outline: "none",
    background: "rgba(255,255,255,0.045)",
    color: "#F2F2F2",
    fontSize: "14px",
  },

  togglePassword: {
    position: "absolute",
    right: "14px",
    top: "50%",
    transform: "translateY(-50%)",
    border: "none",
    background: "transparent",
    color: "#C9A96E",
    fontSize: "11px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  error: {
    padding: "12px",
    borderRadius: "9px",
    background: "rgba(255,70,70,0.08)",
    border: "1px solid rgba(255,70,70,0.25)",
    color: "#ff7777",
    fontSize: "12px",
    lineHeight: "1.5",
  },

  button: {
    width: "100%",
    padding: "16px",
    marginTop: "5px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: "11px",
    border: "1px solid rgba(224,192,128,0.7)",
    background: "linear-gradient(135deg, #C9A96E, #E0C080)",
    color: "#080808",
    fontSize: "12px",
    fontWeight: "900",
    letterSpacing: "1.5px",
    boxShadow: "0 10px 30px rgba(201,169,110,0.12)",
    transition: "all 0.2s ease",
  },

  registerSection: {
    marginTop: "28px",
    paddingTop: "23px",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "12px",
  },

  registerText: {
    color: "#888",
    fontSize: "12px",
  },

  registerButton: {
    border: "none",
    background: "transparent",
    color: "#C9A96E",
    fontSize: "13px",
    fontWeight: "800",
    cursor: "pointer",
  },

  footer: {
    marginTop: "30px",
    textAlign: "center",
    color: "#555",
    fontSize: "8px",
    fontWeight: "800",
    letterSpacing: "2px",
  },
};