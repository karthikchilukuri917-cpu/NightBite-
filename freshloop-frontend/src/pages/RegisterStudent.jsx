
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

export default function StudentRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    student_id: "",
    college_name: "",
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

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.student_id.trim() ||
      !form.college_name.trim()
    ) {
      alert("Please fill in all fields.");
      return;
    }

    setLoading(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      user_type: "student",
      student_id: form.student_id.trim(),
      college_name: form.college_name.trim(),
    };

    try {
      const res = await fetch(
        `${API_URL}/customer/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.detail || "Registration failed ❌");
        return;
      }

      if (!data.access_token) {
        alert(
          "Account was created, but login token was not received."
        );
        return;
      }

      localStorage.setItem("token", data.access_token);

      const user = {
        role: "customer",
        name: form.name.trim(),
        email: form.email.trim(),
        userType: "student",
        studentId: form.student_id.trim(),
        collegeName: form.college_name.trim(),
      };

      localStorage.setItem(
        "user",
        JSON.stringify(user)
      );

      localStorage.setItem(
        "name",
        form.name.trim()
      );

      localStorage.setItem(
        "userType",
        "student"
      );

      alert("Account created successfully 🎉");

      navigate("/restaurants");
    } catch (error) {
      console.error(
        "Student registration error:",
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
      {/* Background accents */}
      <div style={goldGlowOne} />
      <div style={goldGlowTwo} />

      {/* Fixed Header */}
      <header style={header}>
        <div
          style={brand}
          onClick={() => navigate("/")}
        >
          <span style={moon}>☾</span>
          <span>NIGHTBITE</span>
        </div>

        <button
          style={backButton}
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
      </header>

      {/* Only this area scrolls */}
      <main style={scrollArea}>
        <div style={layout}>

          {/* LEFT SIDE — BRAND EXPERIENCE */}
          <section style={heroPanel}>
            <div style={heroBadge}>
              STUDENT ACCESS
            </div>

            <h1 style={heroTitle}>
              Better nights.
              <br />
              <span style={goldText}>
                Better bites.
              </span>
            </h1>

            <p style={heroDescription}>
              Discover affordable late-night meals
              and exclusive offers made for students.
            </p>

            <div style={featureList}>
              <Feature
                number="01"
                text="Exclusive student-friendly deals"
              />
              <Feature
                number="02"
                text="Discover nearby restaurants"
              />
              <Feature
                number="03"
                text="Save good food from going to waste"
              />
            </div>

            <div style={heroFooter}>
              <span style={heroLine} />
              NIGHTBITE FOR STUDENTS
            </div>
          </section>

          {/* RIGHT SIDE — FORM */}
          <section style={formPanel}>
            <div style={formCard}>
              <div style={formHeader}>
                <p style={eyebrow}>
                  CREATE YOUR ACCOUNT
                </p>

                <h2 style={formTitle}>
                  Student Registration
                </h2>

                <p style={formDescription}>
                  Join NightBite and start discovering
                  smarter late-night meals.
                </p>
              </div>

              <div style={formScrollArea}>
                <form
                  onSubmit={handleSubmit}
                  style={formStyle}
                >
                  <Input
                    label="FULL NAME"
                    placeholder="Enter your full name"
                    name="name"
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

                  <div style={twoColumnInputs}>
                    <Input
                      label="STUDENT ID"
                      placeholder="Your student ID"
                      name="student_id"
                      value={form.student_id}
                      onChange={handleChange}
                    />

                    <Input
                      label="COLLEGE"
                      placeholder="College name"
                      name="college_name"
                      value={form.college_name}
                      onChange={handleChange}
                    />
                  </div>

                  <button
                    type="submit"
                    style={{
                      ...submitButton,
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
                      <span style={arrow}>→</span>
                    )}
                  </button>
                </form>

                <div style={loginSection}>
                  Already have an account?
                  <button
                    style={loginButton}
                    onClick={() => navigate("/login")}
                    type="button"
                  >
                    Log in →
                  </button>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>
    </div>
  );
}

function Feature({ number, text }) {
  return (
    <div style={feature}>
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
    <div style={field}>
      <label style={labelStyle}>
        {label}
      </label>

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
  );
}

/* =========================================
   NIGHTBITE — PREMIUM GOLD & BLACK STYLES
========================================= */

const page = {
  height: "100dvh",
  width: "100%",
  overflow: "hidden",
  position: "relative",
  display: "flex",
  flexDirection: "column",
  background:
    "radial-gradient(circle at 20% 20%, #17130a 0%, #0a0a0a 32%, #050505 75%)",
  color: "#F5F1E8",
  fontFamily:
    "Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
};

const header = {
  height: "72px",
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0 48px",
  borderBottom:
    "1px solid rgba(212, 175, 55, 0.13)",
  background: "rgba(5,5,5,0.75)",
  backdropFilter: "blur(16px)",
  position: "relative",
  zIndex: 5,
};

const brand = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  fontSize: "20px",
  fontWeight: "800",
  letterSpacing: "1.5px",
  color: "#F5F1E8",
  cursor: "pointer",
};

const moon = {
  color: "#D4AF37",
  fontSize: "30px",
  lineHeight: 1,
};

const backButton = {
  background: "transparent",
  border:
    "1px solid rgba(212, 175, 55, 0.28)",
  color: "#D4AF37",
  padding: "9px 18px",
  borderRadius: "999px",
  fontSize: "14px",
  cursor: "pointer",
};

const scrollArea = {
  flex: 1,
  minHeight: 0,
  overflow: "hidden",
  position: "relative",
  zIndex: 2,
  padding: "28px 48px",
  boxSizing: "border-box",
};

const layout = {
  width: "100%",
  maxWidth: "1240px",
  height: "100%",
  margin: "0 auto",
  display: "grid",
  gridTemplateColumns:
    "minmax(340px, 1fr) minmax(420px, 1fr)",
  alignItems: "center",
  gap: "70px",
  boxSizing: "border-box",
  overflow: "hidden",
};

const heroPanel = {
  padding: "30px 20px 30px 10px",
};

const heroBadge = {
  display: "inline-block",
  padding: "7px 12px",
  border:
    "1px solid rgba(212,175,55,0.35)",
  borderRadius: "999px",
  color: "#D4AF37",
  fontSize: "11px",
  fontWeight: "700",
  letterSpacing: "1.5px",
  marginBottom: "24px",
  background:
    "rgba(212,175,55,0.06)",
};

const heroTitle = {
  margin: 0,
  fontSize: "clamp(46px, 5vw, 76px)",
  lineHeight: 1.02,
  letterSpacing: "-2px",
  fontWeight: "750",
};

const goldText = {
  color: "#D4AF37",
};

const heroDescription = {
  maxWidth: "480px",
  margin: "24px 0 38px",
  color: "#AAA59B",
  fontSize: "17px",
  lineHeight: 1.7,
};

const featureList = {
  display: "flex",
  flexDirection: "column",
  gap: "18px",
};

const feature = {
  display: "flex",
  alignItems: "center",
  gap: "16px",
};

const featureNumber = {
  width: "34px",
  height: "34px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "50%",
  border:
    "1px solid rgba(212,175,55,0.35)",
  color: "#D4AF37",
  fontSize: "11px",
  fontWeight: "700",
};

const featureText = {
  color: "#C8C2B8",
  fontSize: "15px",
};

const heroFooter = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  marginTop: "42px",
  color: "#746D62",
  fontSize: "10px",
  fontWeight: "700",
  letterSpacing: "2px",
};

const heroLine = {
  width: "42px",
  height: "1px",
  background: "#D4AF37",
};

const formPanel = {
  width: "100%",
  height: "100%",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  overflow: "hidden",
};

const formCard = {
  width: "100%",
  maxWidth: "540px",
  height: "calc(100dvh - 130px)",
  maxHeight: "760px",
  display: "flex",
  flexDirection: "column",
  borderRadius: "24px",
  background:
    "linear-gradient(145deg, rgba(255,255,255,0.055), rgba(255,255,255,0.018))",
  border: "1px solid rgba(255,255,255,0.09)",
  boxShadow:
    "0 30px 80px rgba(0,0,0,0.45)",
  overflow: "hidden",
};

const formHeader = {
  padding: "42px 42px 0",
  marginBottom: "30px",
};

const formScrollArea = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overflowX: "hidden",
  padding: "0 42px 42px",
  scrollbarWidth: "thin",
  scrollbarColor: "#D4AF37 transparent",
};

const eyebrow = {
  margin: "0 0 10px",
  color: "#D4AF37",
  fontSize: "11px",
  fontWeight: "800",
  letterSpacing: "2px",
};

const formTitle = {
  margin: 0,
  fontSize: "32px",
  letterSpacing: "-0.8px",
};

const formDescription = {
  margin: "10px 0 0",
  color: "#918C84",
  fontSize: "14px",
  lineHeight: 1.6,
};

const formStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "18px",
};

const twoColumnInputs = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "14px",
};

const field = {
  width: "100%",
};

const labelStyle = {
  display: "block",
  marginBottom: "8px",
  color: "#A7A197",
  fontSize: "10px",
  fontWeight: "700",
  letterSpacing: "1.3px",
};

const input = {
  width: "100%",
  height: "52px",
  padding: "0 16px",
  boxSizing: "border-box",
  borderRadius: "12px",
  border:
    "1px solid rgba(255,255,255,0.13)",
  background: "rgba(255,255,255,0.035)",
  color: "#F5F1E8",
  outline: "none",
  fontSize: "14px",
};

const submitButton = {
  width: "100%",
  height: "54px",
  marginTop: "6px",
  border: "none",
  borderRadius: "12px",
  background:
    "linear-gradient(135deg, #F1D47A 0%, #D4AF37 48%, #A87E1F 100%)",
  color: "#16120A",
  fontSize: "15px",
  fontWeight: "800",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  boxShadow:
    "0 12px 30px rgba(212,175,55,0.16)",
};

const arrow = {
  fontSize: "20px",
  lineHeight: 1,
};

const loginSection = {
  marginTop: "24px",
  paddingTop: "22px",
  borderTop:
    "1px solid rgba(255,255,255,0.07)",
  textAlign: "center",
  color: "#8F8980",
  fontSize: "14px",
};

const loginButton = {
  marginLeft: "8px",
  padding: 0,
  border: "none",
  background: "transparent",
  color: "#D4AF37",
  fontSize: "14px",
  fontWeight: "700",
  cursor: "pointer",
};

const goldGlowOne = {
  position: "absolute",
  width: "420px",
  height: "420px",
  borderRadius: "50%",
  top: "-220px",
  left: "-150px",
  background:
    "radial-gradient(circle, rgba(212,175,55,0.10), transparent 70%)",
  pointerEvents: "none",
};

const goldGlowTwo = {
  position: "absolute",
  width: "500px",
  height: "500px",
  borderRadius: "50%",
  right: "-220px",
  bottom: "-250px",
  background:
    "radial-gradient(circle, rgba(212,175,55,0.08), transparent 70%)",
  pointerEvents: "none",
};
