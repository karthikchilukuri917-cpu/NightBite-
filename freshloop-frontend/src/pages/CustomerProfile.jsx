import { useNavigate } from "react-router-dom";

export default function CustomerProfile() {
  const navigate = useNavigate();

  // SAFE USER LOAD
  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    navigate("/login");
  };

  const styles = {
    page: {
      minHeight: "100vh",
      width: "100%",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "30px 20px",
      boxSizing: "border-box",
      background:
        "radial-gradient(circle at top, #29200d 0%, #111 40%, #080808 100%)",
      color: "#fff",
      fontFamily: "Arial, sans-serif",
    },

    card: {
      width: "100%",
      maxWidth: "460px",
      padding: "38px",
      boxSizing: "border-box",
      borderRadius: "24px",
      background: "linear-gradient(145deg, #191919, #101010)",
      border: "1px solid rgba(212, 175, 55, 0.35)",
      boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
    },

    logo: {
      textAlign: "center",
      color: "#D4AF37",
      fontSize: "14px",
      fontWeight: "bold",
      letterSpacing: "4px",
      marginBottom: "28px",
    },

    avatar: {
      width: "90px",
      height: "90px",
      borderRadius: "50%",
      margin: "0 auto 18px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(145deg, #e5c45b, #a77b16)",
      color: "#111",
      fontSize: "38px",
      fontWeight: "bold",
      boxShadow: "0 0 30px rgba(212,175,55,0.2)",
    },

    title: {
      textAlign: "center",
      fontSize: "28px",
      margin: "0 0 8px",
      color: "#fff",
    },

    subtitle: {
      textAlign: "center",
      color: "#999",
      fontSize: "14px",
      marginBottom: "32px",
    },

    info: {
      display: "flex",
      flexDirection: "column",
      gap: "14px",
      marginBottom: "30px",
    },

    row: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "15px",
      padding: "17px",
      borderRadius: "12px",
      background: "#202020",
      border: "1px solid #333",
    },

    label: {
      color: "#999",
      fontSize: "14px",
    },

    value: {
      color: "#D4AF37",
      fontSize: "14px",
      fontWeight: "bold",
      textAlign: "right",
      overflowWrap: "anywhere",
    },

    logoutBtn: {
      width: "100%",
      padding: "15px",
      background: "linear-gradient(135deg, #e5c45b, #b58a25)",
      color: "#111",
      border: "none",
      borderRadius: "12px",
      fontSize: "15px",
      fontWeight: "bold",
      cursor: "pointer",
      transition: "0.3s",
    },

    backBtn: {
      width: "100%",
      marginTop: "13px",
      padding: "13px",
      background: "transparent",
      color: "#D4AF37",
      border: "1px solid rgba(212,175,55,0.4)",
      borderRadius: "12px",
      fontSize: "14px",
      cursor: "pointer",
    },
  };

  const displayName = user.name || "Guest";

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>NIGHTBITE</div>

        <div style={styles.avatar}>
          {displayName.charAt(0).toUpperCase()}
        </div>

        <h1 style={styles.title}>My Profile</h1>

        <p style={styles.subtitle}>
          Manage your account information
        </p>

        <div style={styles.info}>
          <Row label="Full Name" value={displayName} styles={styles} />

          <Row
            label="Email Address"
            value={user.email || "-"}
            styles={styles}
          />

          <Row
            label="Mobile Number"
            value={user.mobile || user.phone || "-"}
            styles={styles}
          />

          <Row
            label="Account Type"
            value={user.role || "Customer"}
            styles={styles}
          />
        </div>

        <button
          style={styles.logoutBtn}
          onClick={logout}
          onMouseOver={(e) => {
            e.currentTarget.style.filter = "brightness(1.12)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.filter = "brightness(1)";
          }}
        >
          Logout
        </button>

        <button
          style={styles.backBtn}
          onClick={() => navigate("/restaurants")}
        >
          Back to Restaurants
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, styles }) {
  return (
    <div style={styles.row}>
      <span style={styles.label}>{label}</span>
      <span style={styles.value}>{value}</span>
    </div>
  );
}