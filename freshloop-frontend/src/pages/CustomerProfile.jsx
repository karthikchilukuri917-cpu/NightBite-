import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getCustomerToken,
  getCustomerUser,
  clearCustomerSession,
} from "../utils/session";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function CustomerProfile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    mobile: "",
    address: "",
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    address: "",
  });

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const token = getCustomerToken();

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load profile.");
      }

      setProfile(data);
      setForm({
        name: data.name || "",
        email: data.email || "",
        mobile: data.mobile || "",
        address: data.address || "",
      });

      localStorage.setItem(
        "customer_user",
        JSON.stringify({
          ...(getCustomerUser() || {}),
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          role: "customer",
        })
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleCancel = () => {
    setForm({
      name: profile.name || "",
      email: profile.email || "",
      mobile: profile.mobile || "",
      address: profile.address || "",
    });
    setEditing(false);
    setError("");
  };

  const handleSave = async () => {
    const token = getCustomerToken();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/customer/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update profile.");
      }

      setProfile(data);
      setForm({
        name: data.name || "",
        email: data.email || "",
        mobile: data.mobile || "",
        address: data.address || "",
      });

      localStorage.setItem(
        "customer_user",
        JSON.stringify({
          ...(getCustomerUser() || {}),
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          role: "customer",
        })
      );

      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearCustomerSession();
    localStorage.removeItem("name");
    localStorage.removeItem("userType");
    localStorage.removeItem("cart");

    navigate("/login", { replace: true });
  };

  if (loading) {
    return <div style={styles.message}>Loading your profile...</div>;
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brand}>☾ NIGHTBITE</div>

        <div style={styles.avatar}>
          {(profile.name || "C").charAt(0).toUpperCase()}
        </div>

        <h1 style={styles.title}>My Profile</h1>
        <p style={styles.subtitle}>Your NightBite account information</p>

        {error && <div style={styles.error}>{error}</div>}
        {success && <div style={styles.success}>{success}</div>}

        <div style={styles.fields}>
          <ProfileField
            label="Full Name"
            name="name"
            value={form.name}
            editing={editing}
            onChange={handleChange}
          />

          <ProfileField
            label="Email Address"
            name="email"
            value={form.email}
            editing={editing}
            onChange={handleChange}
            type="email"
          />

          <ProfileField
            label="Mobile Number"
            name="mobile"
            value={form.mobile}
            editing={editing}
            onChange={handleChange}
          />

          <ProfileField
            label="Delivery Address"
            name="address"
            value={form.address}
            editing={editing}
            onChange={handleChange}
            multiline
          />
        </div>

        {!editing ? (
          <button
            style={styles.primaryButton}
            onClick={() => {
              setEditing(true);
              setSuccess("");
            }}
          >
            Edit Profile
          </button>
        ) : (
          <div style={styles.actions}>
            <button
              style={styles.primaryButton}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              style={styles.secondaryButton}
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        )}

        <button
          style={styles.secondaryButton}
          onClick={() => navigate("/restaurants")}
        >
          Back to Restaurants
        </button>

        <button
          style={styles.logoutButton}
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </div>
  );
}

function ProfileField({
  label,
  name,
  value,
  editing,
  onChange,
  type = "text",
  multiline = false,
}) {
  const commonStyle = {
    ...styles.input,
    opacity: editing ? 1 : 0.75,
    cursor: editing ? "text" : "default",
  };

  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>

      {multiline ? (
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          readOnly={!editing}
          style={{ ...commonStyle, minHeight: 85, resize: "vertical" }}
          placeholder={editing ? "Enter your delivery address" : "Not provided"}
        />
      ) : (
        <input
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          readOnly={!editing}
          style={commonStyle}
          placeholder={editing ? `Enter ${label.toLowerCase()}` : "Not provided"}
        />
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "100px 20px 40px",
    boxSizing: "border-box",
    background: "radial-gradient(circle at top, #29200d, #111 45%, #080808)",
    color: "#fff",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 480,
    padding: 35,
    boxSizing: "border-box",
    borderRadius: 22,
    background: "linear-gradient(145deg, #191919, #101010)",
    border: "1px solid rgba(212,175,55,0.35)",
    boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
  },
  brand: {
    textAlign: "center",
    color: "#D4AF37",
    fontSize: 17,
    fontWeight: 900,
    letterSpacing: 4,
    marginBottom: 25,
  },
  avatar: {
    width: 75,
    height: 75,
    borderRadius: "50%",
    margin: "0 auto 15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(145deg, #e5c45b, #a77b16)",
    color: "#111",
    fontSize: 32,
    fontWeight: "bold",
  },
  title: {
    textAlign: "center",
    fontSize: 27,
    margin: "0 0 8px",
  },
  subtitle: {
    textAlign: "center",
    color: "#999",
    fontSize: 13,
    marginBottom: 28,
  },
  fields: {
    display: "flex",
    flexDirection: "column",
    gap: 17,
    marginBottom: 25,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  label: {
    color: "#D4AF37",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 14,
    borderRadius: 10,
    border: "1px solid #393939",
    background: "#202020",
    color: "#fff",
    outline: "none",
    fontSize: 14,
    fontFamily: "Arial, sans-serif",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  primaryButton: {
    width: "100%",
    padding: 14,
    border: "none",
    borderRadius: 10,
    background: "linear-gradient(135deg, #e5c45b, #b58a25)",
    color: "#111",
    fontWeight: "bold",
    cursor: "pointer",
    marginBottom: 10,
  },
  secondaryButton: {
    width: "100%",
    padding: 13,
    marginTop: 10,
    borderRadius: 10,
    border: "1px solid rgba(212,175,55,0.4)",
    background: "transparent",
    color: "#D4AF37",
    cursor: "pointer",
  },
  logoutButton: {
    width: "100%",
    padding: 13,
    marginTop: 10,
    borderRadius: 10,
    border: "1px solid rgba(255,80,80,0.3)",
    background: "rgba(255,60,60,0.07)",
    color: "#ff8585",
    cursor: "pointer",
  },
  error: {
    padding: 12,
    marginBottom: 15,
    borderRadius: 9,
    background: "rgba(255,70,70,0.08)",
    color: "#ff7777",
    fontSize: 13,
  },
  success: {
    padding: 12,
    marginBottom: 15,
    borderRadius: 9,
    background: "rgba(80,200,120,0.08)",
    color: "#79d99a",
    fontSize: 13,
  },
  message: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#080808",
    color: "#D4AF37",
    fontFamily: "Arial, sans-serif",
  },
};