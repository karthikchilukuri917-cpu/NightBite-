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

      localStorage.setItem(
        "token",
        data.access_token
      );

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
      <style>{`
        * {
          box-sizing: border-box;
        }

        .student-input::placeholder {
          color: #6f6a63;
        }

        .student-input:focus {
          border-color: rgba(212, 175, 55, 0.7) !important;
          box-shadow: 0 0 0 4px rgba(212, 175, 55, 0.08);
        }

        @media (max-width: 900px) {
          .student-layout {
            grid-template-columns: 1fr !important;
          }

          .student-hero {
            display: none !important;
          }

          .student-page-main {
            padding: 20px !important;
          }

          .student-form-card {
            max-width: 620px !important;
          }
        }

        @media (max-width: 560px) {
          .student-header {
            padding: 0 20px !important;
          }

          .student-page-main {
            padding: 14px !important;
          }

          .student-form-header {
            padding: 28px 24px 22px !important;
          }

          .form-scroll-area {
            padding: 20px 24px 28px !important;
          }

          .student-two-column {
            grid-template-columns: 1fr !important;
          }

          .student-brand-text {
            font-size: 16px !important;
          }
        }
      `}</style>

      <div style={goldGlowOne} />
      <div style={goldGlowTwo} />

      <header
        style={header}
        className="student-header"
      >
        <button
          style={brandButton}
          onClick={() => navigate("/")}
          type="button"
        >
          <span style={moon}>☾</span>

          <span
            style={brandText}
            className="student-brand-text"
          >
            NIGHTBITE
          </span>
        </button>

        <button
          style={backButton}
          onClick={() => navigate(-1)}
          type="button"
        >
          <span>←</span>
          Back
        </button>
      </header>

      <main
        style={scrollArea}
        className="student-page-main"
      >
        <div
          style={layout}
          className="student-layout"
        >
          <section
            style={heroPanel}
            className="student-hero"
          >
            <div>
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
                and exclusive offers created
                for students.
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
            </div>

            <div style={heroFooter}>
              <span style={heroLine} />
              NIGHTBITE FOR STUDENTS
            </div>
          </section>

          <section style={formPanel}>
            <div style={formContent} className="student-form-card">
              <div
                style={formHeader}
                className="student-form-header"
              >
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

              <div
                style={formScrollArea}
                className="form-scroll-area"
              >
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

                  <div
                    style={twoColumnInputs}
                    className="student-two-column"
                  >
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
                    style={loginButton}
                    onClick={() =>
                      navigate("/login")
                    }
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
        className="student-input"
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

const page = {
  height: "100dvh",
  width: "100%",
  overflow: "hidden",
  position: "relative",
  display: "flex",
  flexDirection: "column",
  background:
    "radial-gradient(circle at 18% 15%, #17130a 0%, #0b0b0b 35%, #050505 80%)",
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
    "1px solid rgba(212, 175, 55, 0.12)",
  background: "rgba(5, 5, 5, 0.78)",
  backdropFilter: "blur(18px)",
  position: "relative",
  zIndex: 10,
};

const brandButton = {
  border: "none",
  background: "transparent",
  padding: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  color: "#F5F1E8",
  cursor: "pointer",
};

const moon = {
  color: "#D4AF37",
  fontSize: "30px",
  lineHeight: 1,
};

const brandText = {
  fontSize: "20px",
  fontWeight: "800",
  letterSpacing: "1.5px",
};

const backButton = {
  border:
    "1px solid rgba(212, 175, 55, 0.25)",
  background: "rgba(212, 175, 55, 0.04)",
  color: "#D4AF37",
  padding: "10px 18px",
  borderRadius: "999px",
  fontSize: "14px",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  cursor: "pointer",
};

const scrollArea = {
  flex: 1,
  minHeight: 0,
  overflow: "hidden",
  position: "relative",
  zIndex: 2,
  padding: "28px 48px",
};

const layout = {
  width: "100%",
  maxWidth: "1240px",
  height: "100%",
  margin: "0 auto",
  display: "grid",
  gridTemplateColumns:
    "minmax(340px, 1fr) minmax(420px, 1fr)",
  gap: "70px",
  overflow: "hidden",
  boxSizing: "border-box",
};

const heroPanel = {
  minHeight: 0,
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "18px 20px 18px 10px",
  boxSizing: "border-box",
  overflow: "hidden",
};

const heroBadge = {
  display: "inline-flex",
  alignItems: "center",
  padding: "7px 12px",
  border:
    "1px solid rgba(212, 175, 55, 0.32)",
  borderRadius: "999px",
  color: "#D4AF37",
  background: "rgba(212, 175, 55, 0.06)",
  fontSize: "11px",
  fontWeight: "700",
  letterSpacing: "1.5px",
  marginBottom: "24px",
};

const heroTitle = {
  margin: 0,
  fontSize: "clamp(48px, 5vw, 76px)",
  lineHeight: 1.02,
  letterSpacing: "-2.5px",
  fontWeight: "750",
};

const goldText = {
  color: "#D4AF37",
};

const heroDescription = {
  maxWidth: "460px",
  margin: "24px 0 36px",
  color: "#AAA59B",
  fontSize: "16px",
  lineHeight: 1.7,
};

const featureList = {
  display: "flex",
  flexDirection: "column",
  gap: "16px",
};

const feature = {
  display: "flex",
  alignItems: "center",
  gap: "16px",
};

const featureNumber = {
  width: "34px",
  height: "34px",
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "50%",
  border:
    "1px solid rgba(212, 175, 55, 0.32)",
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
  flexShrink: 0,
  marginTop: "20px",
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
  minHeight: 0,
  display: "flex",
  justifyContent: "center",
  alignItems: "stretch",
  overflow: "hidden",
};

const formContent = {
  width: "100%",
  height: "100%",
  maxWidth: "540px",
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
  borderRadius: "24px",
  background:
    "linear-gradient(145deg, rgba(255,255,255,0.055), rgba(255,255,255,0.018))",
  border: "1px solid rgba(255,255,255,0.09)",
  boxShadow:
    "0 30px 80px rgba(0,0,0,0.45)",
  backdropFilter: "blur(18px)",
  overflow: "hidden",
};

const formHeader = {
  flexShrink: 0,
  padding: "34px 42px 26px",
  borderBottom:
    "1px solid rgba(255,255,255,0.07)",
  boxSizing: "border-box",
};

const formScrollArea = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overflowX: "hidden",
  padding: "26px 42px 32px",
  boxSizing: "border-box",
  scrollbarWidth: "none",
  msOverflowStyle: "none",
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
  color: "#F5F1E8",
  fontSize: "32px",
  lineHeight: 1.15,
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
  gap: "16px",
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
  height: "50px",
  padding: "0 16px",
  borderRadius: "12px",
  border:
    "1px solid rgba(255,255,255,0.13)",
  background: "rgba(255,255,255,0.035)",
  color: "#F5F1E8",
  outline: "none",
  fontSize: "14px",
  transition:
    "border-color 0.2s ease, box-shadow 0.2s ease",
};

const submitButton = {
  width: "100%",
  minHeight: "54px",
  marginTop: "4px",
  border: "none",
  borderRadius: "12px",
  background:
    "linear-gradient(135deg, #F1D47A 0%, #D4AF37 48%, #A87E1F 100%)",
  color: "#16120A",
  fontSize: "15px",
  fontWeight: "800",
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
  marginTop: "22px",
  paddingTop: "20px",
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
  width: "440px",
  height: "440px",
  borderRadius: "50%",
  top: "-240px",
  left: "-180px",
  background:
    "radial-gradient(circle, rgba(212,175,55,0.10), transparent 70%)",
  pointerEvents: "none",
};

const goldGlowTwo = {
  position: "absolute",
  width: "520px",
  height: "520px",
  borderRadius: "50%",
  right: "-250px",
  bottom: "-280px",
  background:
    "radial-gradient(circle, rgba(212,175,55,0.08), transparent 70%)",
  pointerEvents: "none",
};