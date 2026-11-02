import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

export default function RegisterEmployee() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    employee_id: "",
    company_name: "",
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

    setLoading(true);

    try {
      const res = await fetch(
        `${API_URL}/customer/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            user_type: "employee",
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(
          data.detail ||
            "Registration failed ❌"
        );
        return;
      }

      alert("Employee registered successfully ✅");

      localStorage.setItem("name", form.name);
      localStorage.setItem("userType", "employee");

      navigate("/login");
    } catch (error) {
      console.error(
        "Employee registration error:",
        error
      );

      alert(
        "Server error — check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={page}>
      <div style={backgroundGlow} />

      <div style={layout}>
        {/* LEFT SIDE */}
        <section style={heroPanel}>
          <div>
            <div style={heroBadge}>
              EMPLOYEE ACCESS
            </div>

            <h1 style={heroTitle}>
              Smarter meals.
              <br />
              <span style={goldText}>
                Better nights.
              </span>
            </h1>

            <p style={heroDescription}>
              Discover affordable meals,
              exclusive offers, and nearby
              restaurants made for your schedule.
            </p>

            <div style={featureList}>
              <Feature
                number="01"
                text="Exclusive employee-friendly deals"
              />

              <Feature
                number="02"
                text="Discover restaurants near you"
              />

              <Feature
                number="03"
                text="Save money while reducing food waste"
              />
            </div>
          </div>

          <div style={heroFooter}>
            <span style={heroLine} />
            NIGHTBITE FOR EMPLOYEES
          </div>
        </section>

        {/* RIGHT SIDE */}
        <section style={formPanel}>
          <div style={formContent}>
            {/* FIXED HEADER */}
            <div style={formHeader}>
              <p style={eyebrow}>
                CREATE YOUR ACCOUNT
              </p>

              <h2 style={formTitle}>
                Employee Registration
              </h2>

              <p style={formDescription}>
                Join NightBite and discover
                smarter late-night meals.
              </p>
            </div>

            {/* ONLY THIS AREA SCROLLS */}
            <div
              className="nightbite-form-scroll"
              style={formScrollArea}
            >
              <form
                onSubmit={handleSubmit}
                style={formStyle}
              >
                <Input
                  label="FULL NAME"
                  placeholder="Enter your full name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                />

                <Input
                  label="EMAIL ADDRESS"
                  placeholder="Enter your email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                />

                <Input
                  label="PASSWORD"
                  placeholder="Create a password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                />

                <Input
                  label="EMPLOYEE ID"
                  placeholder="Enter your employee ID"
                  name="employee_id"
                  type="text"
                  value={form.employee_id}
                  onChange={handleChange}
                />

                <Input
                  label="COMPANY NAME"
                  placeholder="Enter your company name"
                  name="company_name"
                  type="text"
                  value={form.company_name}
                  onChange={handleChange}
                />

                <button
                  type="submit"
                  style={{
                    ...button,
                    opacity: loading ? 0.7 : 1,
                    cursor: loading
                      ? "not-allowed"
                      : "pointer",
                  }}
                  disabled={loading}
                >
                  {loading
                    ? "Creating your account..."
                    : "Create Account"}

                  {!loading && (
                    <span style={arrow}>
                      →
                    </span>
                  )}
                </button>
              </form>

              <div style={loginSection}>
                <span>
                  Already have an account?
                </span>

                <button
                  type="button"
                  style={loginButton}
                  onClick={() =>
                    navigate("/login")
                  }
                >
                  Log in →
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Feature({ number, text }) {
  return (
    <div style={featureItem}>
      <span style={featureNumber}>
        {number}
      </span>

      <span style={featureText}>
        {text}
      </span>
    </div>
  );
}

function Input({
  label,
  placeholder,
  name,
  type = "text",
  value,
  onChange,
}) {
  return (
    <div style={inputGroup}>
      <label style={labelStyle}>
        {label}
      </label>

      <div style={inputWrap}>
        <input
          style={input}
          placeholder={placeholder}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          required
        />
      </div>
    </div>
  );
}

/* =========================
   PAGE
========================= */

const page = {
  width: "100%",
  height: "100dvh",
  minHeight: 0,
  overflow: "hidden",
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxSizing: "border-box",
  background:
    "radial-gradient(circle at 20% 20%, #211807 0%, #090806 38%, #030303 100%)",
  color: "#F5F1E8",
  fontFamily:
    "Inter, Arial, sans-serif",
};

const backgroundGlow = {
  position: "absolute",
  width: "600px",
  height: "600px",
  borderRadius: "50%",
  background:
    "radial-gradient(circle, rgba(212,175,55,0.10), transparent 70%)",
  top: "-200px",
  right: "-150px",
  pointerEvents: "none",
};

/* =========================
   MAIN LAYOUT
========================= */

const layout = {
  position: "relative",
  zIndex: 1,
  width: "100%",
  maxWidth: "1280px",
  height: "calc(100dvh - 72px)",
  marginTop: "72px",
  padding: "30px 52px",
  boxSizing: "border-box",
  display: "grid",
  gridTemplateColumns:
    "minmax(320px, 1fr) minmax(420px, 520px)",
  gap: "80px",
  overflow: "hidden",
};

/* =========================
   LEFT SIDE
========================= */

const heroPanel = {
  minHeight: 0,
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "20px 0",
  boxSizing: "border-box",
  overflow: "hidden",
};

const heroBadge = {
  display: "inline-block",
  marginBottom: "24px",
  padding: "8px 12px",
  borderRadius: "999px",
  border:
    "1px solid rgba(212,175,55,0.35)",
  background:
    "rgba(212,175,55,0.07)",
  color: "#D4AF37",
  fontSize: "10px",
  fontWeight: "800",
  letterSpacing: "2px",
};

const heroTitle = {
  margin: 0,
  fontSize: "clamp(42px, 5vw, 72px)",
  lineHeight: 1.02,
  letterSpacing: "-3px",
  fontWeight: "800",
};

const goldText = {
  color: "#D4AF37",
  textShadow:
    "0 0 35px rgba(212,175,55,0.15)",
};

const heroDescription = {
  maxWidth: "460px",
  marginTop: "28px",
  color: "#AAA398",
  fontSize: "16px",
  lineHeight: 1.7,
};

const featureList = {
  marginTop: "42px",
  display: "flex",
  flexDirection: "column",
  gap: "20px",
};

const featureItem = {
  display: "flex",
  alignItems: "center",
  gap: "18px",
};

const featureNumber = {
  color: "#D4AF37",
  fontSize: "11px",
  fontWeight: "800",
  letterSpacing: "1px",
};

const featureText = {
  color: "#D1CBC1",
  fontSize: "14px",
};

const heroFooter = {
  display: "flex",
  alignItems: "center",
  gap: "14px",
  flexShrink: 0,
  color: "#777066",
  fontSize: "10px",
  fontWeight: "800",
  letterSpacing: "2px",
};

const heroLine = {
  width: "42px",
  height: "1px",
  background: "#D4AF37",
};

/* =========================
   FORM PANEL
========================= */

const formPanel = {
  width: "100%",
  height: "100%",
  minHeight: 0,
  paddingTop: "0px",
  display: "flex",
  alignItems: "stretch",
  justifyContent: "center",
  overflow: "hidden",
};

const formContent = {
  width: "100%",
  height: "100%",
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  borderRadius: "28px",
  overflow: "hidden",
  boxSizing: "border-box",
  background:
    "linear-gradient(145deg, rgba(255,255,255,0.065), rgba(255,255,255,0.018))",
  border:
    "1px solid rgba(212,175,55,0.18)",
  boxShadow:
    "0 30px 90px rgba(0,0,0,0.55)",
  backdropFilter: "blur(18px)",
};

const formHeader = {
  flexShrink: 0,
  padding: "32px 42px 24px",
  borderBottom:
    "1px solid rgba(255,255,255,0.07)",
  boxSizing: "border-box",
};

const eyebrow = {
  margin: "0 0 10px",
  color: "#D4AF37",
  fontSize: "10px",
  fontWeight: "800",
  letterSpacing: "2px",
};

const formTitle = {
  margin: 0,
  color: "#F5F1E8",
  fontSize: "30px",
  fontWeight: "750",
  letterSpacing: "-1px",
};

const formDescription = {
  margin: "10px 0 0",
  color: "#948D83",
  fontSize: "14px",
  lineHeight: 1.5,
};

/* =========================
   INVISIBLE SCROLL AREA
========================= */

const formScrollArea = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overflowX: "hidden",
  padding: "26px 42px 30px",
  boxSizing: "border-box",

  /* Firefox */
  scrollbarWidth: "none",

  /* Old Edge */
  msOverflowStyle: "none",
};

const formStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "17px",
};

const inputGroup = {
  display: "flex",
  flexDirection: "column",
  gap: "8px",
};

const labelStyle = {
  color: "#9D9589",
  fontSize: "10px",
  fontWeight: "800",
  letterSpacing: "1.5px",
};

const inputWrap = {
  borderRadius: "12px",
  border:
    "1px solid rgba(255,255,255,0.10)",
  background:
    "rgba(0,0,0,0.20)",
  transition: "0.2s",
};

const input = {
  width: "100%",
  padding: "14px 16px",
  border: "none",
  outline: "none",
  borderRadius: "12px",
  background: "transparent",
  color: "#F5F1E8",
  fontSize: "14px",
  boxSizing: "border-box",
};

const button = {
  width: "100%",
  marginTop: "8px",
  padding: "15px 18px",
  borderRadius: "12px",
  border: "none",
  background:
    "linear-gradient(135deg, #E5C45A, #B88A20)",
  color: "#16120A",
  fontWeight: "800",
  fontSize: "15px",
  cursor: "pointer",
  boxShadow:
    "0 10px 30px rgba(212,175,55,0.18)",
};

const arrow = {
  marginLeft: "10px",
  fontSize: "18px",
};

const loginSection = {
  marginTop: "22px",
  paddingTop: "20px",
  borderTop:
    "1px solid rgba(255,255,255,0.06)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  color: "#8F887E",
  fontSize: "13px",
};

const loginButton = {
  border: "none",
  background: "transparent",
  color: "#D4AF37",
  fontWeight: "700",
  cursor: "pointer",
  fontSize: "13px",
};

/* =========================
   RESPONSIVE
========================= */

/*
For mobile/tablet responsiveness, it is better
to move these into a CSS file with media queries.
The desktop layout above is designed to match
the Student Registration layout.
*/