import { useNavigate } from "react-router-dom";

export default function EntryPage() {
  const navigate = useNavigate();

  return (
    <div style={page}>
      <div style={card}>
        <h1 style={title}>
          Welcome to NightBite 🌙
        </h1>

        <p style={subtitle}>
          How would you like to continue?
        </p>

        <div style={roles}>

          {/* Restaurant Owner */}
          <div
            style={roleCard}
            onClick={() => navigate("/restaurant/register")}
          >
            <div style={icon}>🏪</div>

            <h3 style={roleTitle}>
              Restaurant Owner
            </h3>

            <p style={desc}>
              Manage inventory & deals
            </p>
          </div>


          {/* Customer */}
          <div
            style={roleCard}
            onClick={() => navigate("/customer/type")}
          >
            <div style={icon}>👤</div>

            <h3 style={roleTitle}>
              Customer
            </h3>

            <p style={desc}>
              Discover food & savings
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}


/* =========================================================
   STYLES
========================================================= */

const page = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",

  background:
    "radial-gradient(circle at center, #18140b 0%, #080808 55%, #030303 100%)",

  color: "#f5f2ea",

  padding: 30,
};


const card = {
  padding: "60px 70px",

  borderRadius: 26,

  background: "rgba(255,255,255,0.045)",

  backdropFilter: "blur(18px)",

  border:
    "1px solid rgba(198,164,90,0.35)",

  boxShadow:
    "0 0 60px rgba(198,164,90,0.08), 0 25px 70px rgba(0,0,0,0.7)",

  textAlign: "center",
};


const title = {
  fontSize: "2.5rem",
  marginBottom: 10,

  letterSpacing: "-0.04em",
};


const subtitle = {
  color: "rgba(255,255,255,0.55)",
  marginBottom: 35,
};


const roles = {
  display: "flex",
  gap: 25,
  justifyContent: "center",
};


const roleCard = {
  width: 240,

  padding: "28px 20px",

  borderRadius: 18,

  background: "rgba(0,0,0,0.55)",

  border:
    "1px solid rgba(198,164,90,0.35)",

  cursor: "pointer",

  transition: "0.25s",

  boxShadow:
    "0 15px 40px rgba(0,0,0,0.4)",
};


const icon = {
  fontSize: 40,
  marginBottom: 12,
};


const roleTitle = {
  fontSize: "1.2rem",
  marginBottom: 7,
};


const desc = {
  color: "rgba(255,255,255,0.48)",
  fontSize: 14,
};