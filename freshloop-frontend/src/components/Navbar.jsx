import { useNavigate, useLocation } from "react-router-dom";
import SupportChat from "./SupportChat";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const isLandingPage = location.pathname === "/";
  const isRestaurantPage = location.pathname.startsWith("/restaurant");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("name");
    localStorage.removeItem("userType");

    localStorage.removeItem("latestOrder");
    localStorage.removeItem("order");
    localStorage.removeItem("cart");

    navigate("/");
    window.location.reload();
  };

  return (
    <div style={nav}>
      {/* LOGO */}
      <div style={logo} onClick={() => navigate("/")}>
        <span style={logoMoon}>☾</span>
        <span>NIGHTBITE</span>
      </div>

      {/* LANDING NAVBAR */}
      {isLandingPage ? (
        <div style={landingLinks}>
          <button
            style={navLink}
            onClick={() => navigate("/about")}
          >
            About NightBite
          </button>

          <button
            style={navLink}
            onClick={() => navigate("/restaurant")}
          >
            For Restaurants
          </button>

          <button
            style={signInButton}
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>
      ) : (
        <div style={right}>
          {user && (
            <button
              style={profileBtn}
              onClick={() => navigate("/profile")}
            >
              👤 {user.name}
            </button>
          )}

          {user && (
            <button
              style={logoutBtn}
              onClick={handleLogout}
            >
              Logout
            </button>
          )}

          {/* Customer support should not appear on restaurant pages */}
          {user?.role === "customer" && !isRestaurantPage && (
            <SupportChat />
          )}
        </div>
      )}
    </div>
  );
}

/* =========================
   NAVBAR
========================= */

const nav = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  height: 70,
  background: "rgba(5,5,5,0.92)",
  backdropFilter: "blur(18px)",
  WebkitBackdropFilter: "blur(18px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0 32px",
  zIndex: 999,
  borderBottom: "1px solid rgba(255,255,255,0.08)",
};

const logo = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  fontWeight: 800,
  fontSize: 20,
  letterSpacing: "0.02em",
  cursor: "pointer",
  userSelect: "none",
};

const logoMoon = {
  color: "#c6a45a",
  fontSize: 25,
};

const landingLinks = {
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const navLink = {
  border: "none",
  background: "transparent",
  color: "rgba(255,255,255,0.68)",
  padding: "10px 15px",
  borderRadius: 10,
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const signInButton = {
  marginLeft: 8,
  padding: "10px 19px",
  borderRadius: 10,
  border: "1px solid rgba(198,164,90,0.55)",
  background: "rgba(198,164,90,0.08)",
  color: "#d8bb77",
  fontSize: 13,
  fontWeight: 800,
  cursor: "pointer",
};

const right = {
  display: "flex",
  alignItems: "center",
  gap: 10,
};

const profileBtn = {
  padding: "8px 16px",
  background: "#c6a45a",
  color: "#080808",
  border: "none",
  borderRadius: 10,
  fontWeight: "bold",
  cursor: "pointer",
};

const logoutBtn = {
  padding: "8px 16px",
  background: "#171717",
  color: "#d8bb77",
  border: "1px solid rgba(198,164,90,0.45)",
  borderRadius: 10,
  fontWeight: "bold",
  cursor: "pointer",
};