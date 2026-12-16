import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CustomerLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const API_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      // 1. Authenticate customer
      const res = await fetch(`${API_URL}/customer/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Invalid email or password.");
      }

      if (!data.access_token) {
        throw new Error("Authentication token not received.");
      }

      // 2. Save authentication token
      localStorage.setItem("token", data.access_token);

      // 3. Save customer session
      const userData = {
        role: "customer",
        name: localStorage.getItem("name") || "Customer",
        email: email.trim(),
      };

      localStorage.setItem("user", JSON.stringify(userData));

      // 4. Synchronize pending location with authenticated customer
      const pendingAddress = localStorage.getItem(
        "nightbite_pending_address"
      );
      const pendingLocationRaw = localStorage.getItem(
        "nightbite_pending_location"
      );

      if (pendingAddress && pendingAddress.trim()) {
        try {
          let latitude = null;
          let longitude = null;

          // Retrieve GPS coordinates if available
          if (pendingLocationRaw) {
            try {
              const locationData = JSON.parse(pendingLocationRaw);
              latitude = locationData.latitude ?? null;
              longitude = locationData.longitude ?? null;
            } catch {
              console.warn("Invalid pending location data.");
            }
          }

          const locationResponse = await fetch(
            `${API_URL}/customer/location`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${data.access_token}`,
              },
              body: JSON.stringify({
                address: pendingAddress.trim(),
                latitude,
                longitude,
              }),
            }
          );

          const locationResult = await locationResponse.json();

          if (!locationResponse.ok) {
            throw new Error(
              locationResult.detail || "Location synchronization failed."
            );
          }

          // Update local display
          localStorage.setItem("address", locationResult.address);

          // Remove pending data only after successful backend save
          localStorage.removeItem("nightbite_pending_address");
          localStorage.removeItem("nightbite_pending_location");

          console.log("Customer location synchronized successfully.");
        } catch (locationError) {
          // Keep pending address so it can be retried later
          console.error(
            "Location synchronization failed:",
            locationError
          );
        }
      }

      // 5. Redirect
      navigate("/restaurants");
    } catch (err) {
      console.error("Customer login error:", err);
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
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

        .customer-login-page {
          width: 100%;
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .customer-login-card {
          max-height: 90vh;
          max-height: 90dvh;
          overflow-y: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
          overscroll-behavior: contain;
        }

        .customer-login-card::-webkit-scrollbar {
          display: none;
        }

        .customer-login-input:focus {
          border-color: rgba(212,175,55,0.8) !important;
          box-shadow: 0 0 0 3px rgba(212,175,55,0.08);
        }

        .customer-login-button:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }

        @media (max-width: 520px) {
          .customer-login-card {
            padding: 28px 22px !important;
            border-radius: 18px !important;
          }

          .customer-login-title {
            font-size: 30px !important;
          }
        }

        @media (max-height: 650px) {
          .customer-login-card {
            padding-top: 22px !important;
            padding-bottom: 22px !important;
          }

          .customer-login-brand {
            margin-bottom: 20px !important;
          }

          .customer-login-heading {
            margin-bottom: 20px !important;
          }
        }
      `}</style>

      <div className="customer-login-page" style={styles.page}>
        <div style={styles.glow}></div>

        <div className="customer-login-card" style={styles.card}>
          {/* BRAND */}
          <div className="customer-login-brand" style={styles.brand}>
            <div style={styles.logoIcon}>☾</div>

            <div>
              <div style={styles.brandName}>NIGHTBITE</div>
              <div style={styles.brandSubtitle}>FOOD. REDEFINED.</div>
            </div>
          </div>

          {/* HEADING */}
          <div
            className="customer-login-heading"
            style={styles.headingSection}
          >
            <h1
              className="customer-login-title"
              style={styles.title}
            >
              Welcome back.
            </h1>

            <p style={styles.subtitle}>
              Sign in to discover great food and exclusive deals
              near you.
            </p>
          </div>

          {/* FORM */}
          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>EMAIL ADDRESS</label>

              <input
                className="customer-login-input"
                style={styles.input}
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                autoComplete="username"
                required
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>PASSWORD</label>

              <div style={styles.passwordWrapper}>
                <input
                  className="customer-login-input"
                  style={styles.passwordInput}
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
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
              className="customer-login-button"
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
              Don't have an account?
            </span>

            <button
              type="button"
              style={styles.registerButton}
              onClick={() => navigate("/customer/type")}
            >
              Create Account →
            </button>
          </div>

          {/* FOOTER */}
          <div style={styles.footer}>
            GOOD FOOD. BETTER NIGHTS.
          </div>
        </div>
      </div>
    </>
  );
}

/* =========================================
   NIGHTBITE GOLD & BLACK STYLES
========================================= */

const styles = {
  page: {
    position: "relative",
    padding: "15px",
    background:
      "radial-gradient(circle at 50% 20%, rgba(212,175,55,0.09), transparent 35%), #080808",
    color: "#FFFFFF",
    fontFamily: "Arial, sans-serif",
  },

  glow: {
    position: "absolute",
    width: "400px",
    height: "400px",
    borderRadius: "50%",
    background: "rgba(212,175,55,0.07)",
    filter: "blur(110px)",
    top: "-160px",
    right: "-100px",
    pointerEvents: "none",
  },

  card: {
    position: "relative",
    zIndex: 2,
    width: "100%",
    maxWidth: "440px",
    padding: "38px",
    borderRadius: "23px",
    background:
      "linear-gradient(145deg, rgba(25,25,25,0.97), rgba(12,12,12,0.98))",
    border: "1px solid rgba(212,175,55,0.3)",
    boxShadow: "0 30px 100px rgba(0,0,0,0.7)",
    backdropFilter: "blur(20px)",
  },

  brand: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    marginBottom: "35px",
  },

  logoIcon: {
    width: "43px",
    height: "43px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    border: "1px solid rgba(212,175,55,0.5)",
    color: "#D4AF37",
    fontSize: "25px",
    background: "rgba(212,175,55,0.07)",
  },

  brandName: {
    fontSize: "19px",
    fontWeight: "900",
    letterSpacing: "3px",
    color: "#FFFFFF",
  },

  brandSubtitle: {
    marginTop: "5px",
    fontSize: "9px",
    fontWeight: "700",
    letterSpacing: "2px",
    color: "#D4AF37",
  },

  headingSection: {
    marginBottom: "30px",
  },

  title: {
    margin: 0,
    fontSize: "36px",
    fontWeight: "800",
    letterSpacing: "-1px",
    color: "#FFFFFF",
  },

  subtitle: {
    margin: "12px 0 0",
    color: "#999999",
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
    color: "#D4AF37",
  },

  input: {
    width: "100%",
    padding: "15px",
    borderRadius: "11px",
    border: "1px solid rgba(200,200,200,0.15)",
    outline: "none",
    background: "rgba(255,255,255,0.045)",
    color: "#FFFFFF",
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
    color: "#FFFFFF",
    fontSize: "14px",
  },

  togglePassword: {
    position: "absolute",
    right: "14px",
    top: "50%",
    transform: "translateY(-50%)",
    border: "none",
    background: "transparent",
    color: "#D4AF37",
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
    color: "#888888",
    fontSize: "12px",
  },

  registerButton: {
    border: "none",
    background: "transparent",
    color: "#D4AF37",
    fontSize: "13px",
    fontWeight: "800",
    cursor: "pointer",
  },

  footer: {
    marginTop: "30px",
    textAlign: "center",
    color: "#555555",
    fontSize: "8px",
    fontWeight: "800",
    letterSpacing: "2px",
  },
};