import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CustomerType() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);

  const handleContinue = () => {
    if (selected === "student") {
      navigate("/register/student");
    } else if (selected === "employee") {
      navigate("/register/employee");
    }
  };

  return (
    <div style={page}>
      <div style={backgroundGlow} />

      <main style={card}>
        <div style={accentLine} />

        <p style={eyebrow}>NIGHTBITE FOR YOU</p>

        <h1 style={title}>
          Choose Customer <span style={goldText}>Type</span>
        </h1>

        <p style={subtitle}>
          Pick the one that fits you best and unlock your NightBite experience.
        </p>

        <div style={options}>
          {/* STUDENT */}
          <button
            type="button"
            style={{
              ...option,
              ...(selected === "student" ? selectedOption : {}),
            }}
            onClick={() => setSelected("student")}
          >
            {selected === "student" && <span style={tick}>✓</span>}

            <svg
              viewBox="0 0 120 120"
              style={illustration}
              aria-hidden="true"
            >
              <ellipse
                cx="60"
                cy="108"
                rx="34"
                ry="5"
                fill="#D4AF37"
                opacity=".12"
              />

              {/* Books */}
              <rect
                x="22"
                y="84"
                width="76"
                height="14"
                rx="3"
                fill="#2A2418"
              />

              <rect
                x="22"
                y="84"
                width="76"
                height="4"
                rx="2"
                fill="#D4AF37"
              />

              <rect
                x="28"
                y="70"
                width="64"
                height="14"
                rx="3"
                fill="#181818"
              />

              <rect
                x="28"
                y="70"
                width="64"
                height="4"
                rx="2"
                fill="#B8932E"
              />

              {/* Graduation Cap */}
              <path
                d="M60 14L16 34l44 20 44-20z"
                fill="#171717"
                stroke="#D4AF37"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              <path
                d="M34 46v14c0 6 12 12 26 12s26-6 26-12V46L60 56z"
                fill="#242424"
                stroke="#D4AF37"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Tassel */}
              <path
                d="M104 34v22"
                stroke="#E5C45A"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <circle
                cx="104"
                cy="60"
                r="4.5"
                fill="#E5C45A"
              />

              <circle
                cx="60"
                cy="34"
                r="3"
                fill="#D4AF37"
              />
            </svg>

            <span style={label}>Student</span>

            <span style={hint}>
              Register using your valid student details
            </span>
          </button>

          {/* EMPLOYEE */}
          <button
            type="button"
            style={{
              ...option,
              ...(selected === "employee" ? selectedOption : {}),
            }}
            onClick={() => setSelected("employee")}
          >
            {selected === "employee" && <span style={tick}>✓</span>}

            <svg
              viewBox="0 0 120 120"
              style={illustration}
              aria-hidden="true"
            >
              <ellipse
                cx="60"
                cy="108"
                rx="34"
                ry="5"
                fill="#D4AF37"
                opacity=".12"
              />

              {/* ID Badge */}
              <path
                d="M82 14l-10 26M98 14l-10 26"
                stroke="#B8932E"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <rect
                x="76"
                y="38"
                width="26"
                height="34"
                rx="4"
                fill="#1B1B1B"
                stroke="#D4AF37"
                strokeWidth="2"
              />

              <circle
                cx="89"
                cy="50"
                r="5"
                fill="#D4AF37"
              />

              <rect
                x="82"
                y="60"
                width="14"
                height="3"
                rx="1.5"
                fill="#B8932E"
              />

              {/* Briefcase Handle */}
              <path
                d="M38 48V38a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v10"
                fill="none"
                stroke="#E5C45A"
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* Briefcase */}
              <rect
                x="14"
                y="46"
                width="76"
                height="52"
                rx="9"
                fill="#242424"
                stroke="#D4AF37"
                strokeWidth="2.5"
              />

              <path
                d="M14 68h76"
                stroke="#D4AF37"
                strokeWidth="2.5"
                opacity=".7"
              />

              <rect
                x="46"
                y="62"
                width="12"
                height="14"
                rx="3"
                fill="#E5C45A"
              />

              <rect
                x="20"
                y="52"
                width="64"
                height="5"
                rx="2.5"
                fill="#3A3324"
              />
            </svg>

            <span style={label}>Employee</span>

            <span style={hint}>
              Register using your work and employee details
            </span>
          </button>
        </div>

        <button
          type="button"
          disabled={!selected}
          onClick={handleContinue}
          style={{
            ...continueButton,
            ...(selected ? activeButton : disabledButton),
          }}
        >
          {selected
            ? `Continue as ${
                selected === "student" ? "Student" : "Employee"
              }`
            : "Select a customer type"}
        </button>
      </main>
    </div>
  );
}


/* =========================================================
   STYLES
========================================================= */

const page = {
  width: "100%",
  minHeight: "100vh",

  display: "flex",
  alignItems: "center",
  justifyContent: "center",

  /* top padding = navbar height (~62px) + breathing room */
  padding: "86px 20px 24px",

  boxSizing: "border-box",
  position: "relative",
  overflow: "hidden",

  background:
    "radial-gradient(circle at 50% 10%, #211807 0%, #0A0907 45%, #030303 100%)",

  color: "#FFFFFF",

  fontFamily:
    '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
};


const backgroundGlow = {
  position: "absolute",

  width: "700px",
  height: "700px",

  top: "-400px",
  left: "50%",

  transform: "translateX(-50%)",

  borderRadius: "50%",

  background:
    "radial-gradient(circle, rgba(212,175,55,0.12), transparent 68%)",

  pointerEvents: "none",
};


const card = {
  position: "relative",
  zIndex: 1,

  width: "min(680px, 100%)",

  padding: "28px 32px",

  boxSizing: "border-box",

  textAlign: "center",

  borderRadius: "26px",

  background:
    "linear-gradient(145deg, rgba(255,255,255,0.07), rgba(255,255,255,0.025))",

  border: "1px solid rgba(212,175,55,0.32)",

  boxShadow:
    "0 30px 90px rgba(0,0,0,0.65), 0 0 50px rgba(212,175,55,0.08)",

  backdropFilter: "blur(18px)",
};


const accentLine = {
  width: "45px",
  height: "3px",
  margin: "0 auto 16px",
  borderRadius: "10px",

  background:
    "linear-gradient(90deg, #A87B19, #E5C45A, #A87B19)",
};


const eyebrow = {
  margin: "0 0 8px",
  color: "#D4AF37",
  fontSize: "10px",
  fontWeight: "800",
  letterSpacing: "2.5px",
};


const title = {
  margin: "0 0 8px",
  fontSize: "clamp(30px, 5vw, 40px)",
  fontWeight: "750",
  letterSpacing: "-1px",
  lineHeight: 1.15,
};


const goldText = {
  color: "#D4AF37",
};


const subtitle = {
  margin: "0 auto 22px",
  maxWidth: "460px",
  color: "#989187",
  fontSize: "14px",
  lineHeight: 1.6,
};


const options = {
  display: "grid",

  gridTemplateColumns:
    "repeat(2, minmax(0, 1fr))",

  gap: "16px",
  width: "100%",
};


const option = {
  position: "relative",

  minHeight: "220px",

  padding: "16px",

  display: "flex",
  flexDirection: "column",
  alignItems: "center",

  gap: "8px",

  background:
    "rgba(0,0,0,0.28)",

  color: "#FFFFFF",

  border:
    "1.5px solid rgba(212,175,55,0.35)",

  borderRadius: "18px",

  cursor: "pointer",

  fontFamily: "inherit",

  transition:
    "all 0.25s ease",

  boxSizing: "border-box",
};


const selectedOption = {
  background:
    "rgba(212,175,55,0.10)",

  border:
    "1.5px solid #D4AF37",

  boxShadow:
    "0 0 28px rgba(212,175,55,0.16)",
};


const illustration = {
  width: "90px",
  height: "90px",

  marginBottom: "2px",
};


const label = {
  fontSize: "18px",
  fontWeight: "700",
};


const hint = {
  color: "#938B80",
  fontSize: "12px",
  lineHeight: 1.45,
};


const tick = {
  position: "absolute",

  top: "10px",
  right: "10px",

  width: "24px",
  height: "24px",

  display: "flex",
  alignItems: "center",
  justifyContent: "center",

  borderRadius: "50%",

  background: "#D4AF37",

  color: "#16120A",

  fontSize: "15px",
  fontWeight: "900",

  boxShadow:
    "0 0 15px rgba(212,175,55,0.5)",
};


const continueButton = {
  width: "100%",

  marginTop: "20px",

  padding: "14px",

  border: "none",

  borderRadius: "14px",

  fontFamily: "inherit",

  fontSize: "15px",

  fontWeight: "750",

  transition:
    "all 0.25s ease",
};


const activeButton = {
  background:
    "linear-gradient(135deg, #B8932E, #E5C45A, #B8932E)",

  color: "#17130A",

  cursor: "pointer",

  boxShadow:
    "0 10px 28px rgba(212,175,55,0.20)",
};


const disabledButton = {
  background:
    "rgba(212,175,55,0.12)",

  color: "rgba(255,255,255,0.35)",

  cursor: "not-allowed",

  opacity: 0.7,
};