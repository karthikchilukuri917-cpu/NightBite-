import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function MobileLogin() {
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const sendOtp = () => {
    const cleanedMobile = mobile.replace(/\D/g, "");

    if (cleanedMobile.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setError("");

    localStorage.setItem("mobile", cleanedMobile);

    navigate("/otp");
  };

  const styles = {
    page: {
      minHeight: "100vh",
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "25px 20px",
      boxSizing: "border-box",
      background:
        "radial-gradient(circle at top, #29200d 0%, #111 40%, #080808 100%)",
      fontFamily: "Arial, sans-serif",
      color: "#fff",
    },

    card: {
      width: "100%",
      maxWidth: "420px",
      padding: "40px 35px",
      boxSizing: "border-box",
      background: "linear-gradient(145deg, #191919, #101010)",
      border: "1px solid rgba(212,175,55,0.35)",
      borderRadius: "24px",
      boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
    },

    logo: {
      textAlign: "center",
      color: "#D4AF37",
      fontSize: "14px",
      fontWeight: "bold",
      letterSpacing: "4px",
      marginBottom: "35px",
    },

    icon: {
      width: "75px",
      height: "75px",
      borderRadius: "50%",
      margin: "0 auto 22px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(145deg, #e5c45b, #a77b16)",
      fontSize: "32px",
      boxShadow: "0 0 30px rgba(212,175,55,0.2)",
    },

    title: {
      textAlign: "center",
      fontSize: "27px",
      margin: "0 0 10px",
    },

    subtitle: {
      textAlign: "center",
      color: "#999",
      fontSize: "14px",
      lineHeight: "1.6",
      marginBottom: "30px",
    },

    label: {
      display: "block",
      color: "#D4AF37",
      fontSize: "13px",
      fontWeight: "bold",
      marginBottom: "10px",
    },

    inputWrapper: {
      display: "flex",
      alignItems: "center",
      background: "#202020",
      border: "1px solid #444",
      borderRadius: "12px",
      padding: "0 15px",
      marginBottom: "12px",
    },

    countryCode: {
      color: "#D4AF37",
      fontWeight: "bold",
      paddingRight: "12px",
      borderRight: "1px solid #555",
      fontSize: "15px",
    },

    input: {
      flex: 1,
      minWidth: 0,
      padding: "16px 12px",
      background: "transparent",
      border: "none",
      outline: "none",
      color: "#fff",
      fontSize: "16px",
      letterSpacing: "1px",
    },

    error: {
      color: "#ff6b6b",
      fontSize: "13px",
      margin: "8px 0 15px",
    },

    button: {
      width: "100%",
      padding: "16px",
      marginTop: "15px",
      background: "linear-gradient(135deg, #e5c45b, #b58a25)",
      color: "#111",
      border: "none",
      borderRadius: "12px",
      fontSize: "15px",
      fontWeight: "bold",
      cursor: "pointer",
    },

    footer: {
      textAlign: "center",
      color: "#777",
      fontSize: "12px",
      marginTop: "25px",
      lineHeight: "1.6",
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>NIGHTBITE</div>

        <div style={styles.icon}>📱</div>

        <h1 style={styles.title}>Mobile Login</h1>

        <p style={styles.subtitle}>
          Enter your mobile number to continue.
          We'll guide you through OTP verification.
        </p>

        <label style={styles.label}>MOBILE NUMBER</label>

        <div style={styles.inputWrapper}>
          <span style={styles.countryCode}>+91</span>

          <input
            type="tel"
            inputMode="numeric"
            placeholder="Enter 10-digit number"
            value={mobile}
            maxLength={10}
            style={styles.input}
            onChange={(e) => {
              setMobile(e.target.value.replace(/\D/g, ""));
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendOtp();
            }}
          />
        </div>

        {error && <p style={styles.error}>{error}</p>}

        <button
          style={styles.button}
          onClick={sendOtp}
          onMouseOver={(e) => {
            e.currentTarget.style.filter = "brightness(1.12)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.filter = "brightness(1)";
          }}
        >
          Continue →
        </button>

        <p style={styles.footer}>
          Your mobile number will be used for account verification.
          <br />
          Welcome to NightBite!
        </p>
      </div>
    </div>
  );
}