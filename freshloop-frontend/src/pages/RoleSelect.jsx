import { useNavigate } from "react-router-dom";

export default function EntryPage() {
  const navigate = useNavigate();

  return (
    <div style={page}>
      <div style={backgroundGlow} />

      <main style={card}>
        <div style={topAccent} />

        <p style={eyebrow}>WELCOME TO NIGHTBITE</p>

        <h1 style={title}>
          How would you like
          <br />
          to <span style={goldText}>continue?</span>
        </h1>

        <p style={subtitle}>
          Choose your role to access the right NightBite experience.
        </p>

        <div style={roles}>
          {/* RESTAURANT OWNER */}
          <button
            type="button"
            style={roleCard}
            onClick={() => navigate("/restaurant/register")}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-6px)";
              e.currentTarget.style.borderColor = "#D4AF37";
              e.currentTarget.style.boxShadow =
                "0 18px 45px rgba(212,175,55,0.16)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.borderColor =
                "rgba(212,175,55,0.28)";
              e.currentTarget.style.boxShadow =
                "0 12px 35px rgba(0,0,0,0.35)";
            }}
          >
            <div style={iconCircle}>🏪</div>

            <h3 style={roleTitle}>
              Restaurant Owner
            </h3>

            <p style={desc}>
              Manage your restaurant,
              food inventory, and exclusive deals.
            </p>

            <div style={roleAction}>
              Continue as Owner →
            </div>
          </button>

          {/* CUSTOMER */}
          <button
            type="button"
            style={roleCard}
            onClick={() => navigate("/customer/type")}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-6px)";
              e.currentTarget.style.borderColor = "#D4AF37";
              e.currentTarget.style.boxShadow =
                "0 18px 45px rgba(212,175,55,0.16)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.borderColor =
                "rgba(212,175,55,0.28)";
              e.currentTarget.style.boxShadow =
                "0 12px 35px rgba(0,0,0,0.35)";
            }}
          >
            <div style={iconCircle}>👤</div>

            <h3 style={roleTitle}>
              Customer
            </h3>

            <p style={desc}>
              Discover nearby restaurants,
              great meals, and exclusive savings.
            </p>

            <div style={roleAction}>
              Continue as Customer →
            </div>
          </button>
        </div>
      </main>
    </div>
  );
}

/* =========================================================
   STYLES
========================================================= */

const page = {
  width: "100%",
  minHeight: "100dvh",
  position: "relative",
  overflow: "hidden",

  display: "flex",
  alignItems: "center",
  justifyContent: "center",

  padding: "30px 20px",
  boxSizing: "border-box",

  background:
    "radial-gradient(circle at 50% 10%, #211807 0%, #0A0907 42%, #030303 100%)",

  color: "#F5F1E8",

  fontFamily:
    "Inter, Arial, sans-serif",
};

const backgroundGlow = {
  position: "absolute",

  width: "700px",
  height: "700px",

  borderRadius: "50%",

  background:
    "radial-gradient(circle, rgba(212,175,55,0.10), transparent 68%)",

  top: "-350px",
  left: "50%",

  transform: "translateX(-50%)",

  pointerEvents: "none",
};

const card = {
  position: "relative",
  zIndex: 1,

  width: "min(760px, 100%)",

  padding: "48px",

  borderRadius: "28px",

  background:
    "linear-gradient(145deg, rgba(255,255,255,0.065), rgba(255,255,255,0.018))",

  backdropFilter: "blur(18px)",

  border:
    "1px solid rgba(212,175,55,0.25)",

  boxShadow:
    "0 30px 90px rgba(0,0,0,0.65), 0 0 70px rgba(212,175,55,0.06)",

  textAlign: "center",

  boxSizing: "border-box",
};

const topAccent = {
  width: "45px",
  height: "3px",

  margin: "0 auto 22px",

  borderRadius: "10px",

  background:
    "linear-gradient(90deg, #A87B19, #E5C45A, #A87B19)",
};

const eyebrow = {
  margin: "0 0 12px",

  color: "#D4AF37",

  fontSize: "10px",

  fontWeight: "800",

  letterSpacing: "2.5px",
};

const title = {
  margin: "0",

  fontSize: "clamp(32px, 5vw, 48px)",

  lineHeight: 1.08,

  letterSpacing: "-1.5px",

  fontWeight: "800",
};

const goldText = {
  color: "#D4AF37",
};

const subtitle = {
  maxWidth: "480px",

  margin: "18px auto 36px",

  color: "#989187",

  fontSize: "15px",

  lineHeight: 1.6,
};

const roles = {
  display: "grid",

  gridTemplateColumns:
    "repeat(2, minmax(0, 1fr))",

  gap: "20px",

  width: "100%",
};

const roleCard = {
  minHeight: "290px",

  padding: "30px 24px",

  borderRadius: "20px",

  display: "flex",

  flexDirection: "column",

  alignItems: "center",

  justifyContent: "flex-start",

  background:
    "rgba(0,0,0,0.32)",

  border:
    "1px solid rgba(212,175,55,0.28)",

  color: "#F5F1E8",

  cursor: "pointer",

  transition:
    "transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease",

  boxShadow:
    "0 12px 35px rgba(0,0,0,0.35)",

  fontFamily: "inherit",

  boxSizing: "border-box",
};

const iconCircle = {
  width: "68px",
  height: "68px",

  borderRadius: "50%",

  display: "flex",

  alignItems: "center",

  justifyContent: "center",

  marginBottom: "20px",

  fontSize: "30px",

  background:
    "rgba(212,175,55,0.09)",

  border:
    "1px solid rgba(212,175,55,0.25)",
};

const roleTitle = {
  margin: "0 0 10px",

  fontSize: "20px",

  fontWeight: "750",

  letterSpacing: "-0.4px",
};

const desc = {
  margin: "0",

  minHeight: "66px",

  color: "#918A80",

  fontSize: "14px",

  lineHeight: 1.6,
};

const roleAction = {
  marginTop: "auto",

  paddingTop: "20px",

  color: "#D4AF37",

  fontSize: "13px",

  fontWeight: "700",
};