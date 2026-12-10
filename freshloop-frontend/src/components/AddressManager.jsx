import { useCallback, useEffect, useState } from "react";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const EMPTY_ADDRESS = {
  label: "Home",
  recipient_name: "",
  mobile: "",
  house_number: "",
  street: "",
  landmark: "",
  area: "",
  city: "",
  state: "",
  postal_code: "",
  latitude: "",
  longitude: "",
  is_default: false,
};

const ADDRESS_FIELDS = [
  ["label", "Address label", "Home", "text"],
  ["recipient_name", "Recipient name", "Full name", "text"],
  ["mobile", "Mobile number", "+91 98765 43210", "tel"],
  ["house_number", "House / flat number", "House or flat number", "text"],
  ["street", "Street", "Street name", "text"],
  ["landmark", "Landmark (optional)", "Nearby landmark", "text"],
  ["area", "Area", "Area or locality", "text"],
  ["city", "City", "City", "text"],
  ["state", "State", "State", "text"],
  ["postal_code", "Postal code", "Postal code", "text"],
  ["latitude", "Latitude (optional)", "", "number"],
  ["longitude", "Longitude (optional)", "", "number"],
];

function getToken() {
  return (localStorage.getItem("token") || "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

async function readResponse(response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

function addressSummary(address) {
  return [
    address.house_number,
    address.street,
    address.landmark,
    address.area,
    address.city,
    address.state,
    address.postal_code,
  ]
    .filter(Boolean)
    .join(", ");
}

export default function AddressManager({ open, onClose }) {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAddresses = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setError("Your session is missing. Please sign in again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/customer/addresses`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load saved addresses.");
      }

      if (!Array.isArray(data)) {
        throw new Error("The server returned an invalid address list.");
      }

      setAddresses(data);
    } catch (requestError) {
      setError(requestError.message || "Unable to load saved addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setNotice("");
      loadAddresses();
    }
  }, [open, loadAddresses]);

  const resetForm = () => {
    setForm({ ...EMPTY_ADDRESS });
    setEditingAddressId(null);
  };

  const editAddress = (address) => {
    setForm({
      ...EMPTY_ADDRESS,
      ...address,
      latitude: address.latitude ?? "",
      longitude: address.longitude ?? "",
    });
    setEditingAddressId(address.id);
    setError("");
    setNotice("");
  };

  const submitAddress = async (event) => {
    event.preventDefault();
    if (saving) return;

    const token = getToken();
    if (!token) {
      setError("Your session is missing. Please sign in again.");
      return;
    }

    const payload = {
      ...form,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
    };
    const isEditing = editingAddressId !== null;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        isEditing
          ? `${API_URL}/customer/addresses/${editingAddressId}`
          : `${API_URL}/customer/addresses`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save this address.");
      }

      resetForm();
      setNotice(isEditing ? "Address updated." : "Address saved.");
      await loadAddresses();
    } catch (requestError) {
      setError(requestError.message || "Unable to save this address.");
    } finally {
      setSaving(false);
    }
  };

  const makeDefault = async (addressId) => {
    const token = getToken();
    if (!token) {
      setError("Your session is missing. Please sign in again.");
      return;
    }

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/customer/addresses/${addressId}/default`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to set the default address.");
      }

      setNotice("Default address updated.");
      await loadAddresses();
    } catch (requestError) {
      setError(requestError.message || "Unable to set the default address.");
    }
  };

  const deleteAddress = async (addressId) => {
    if (!window.confirm("Delete this saved address?")) return;

    const token = getToken();
    if (!token) {
      setError("Your session is missing. Please sign in again.");
      return;
    }

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/customer/addresses/${addressId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete this address.");
      }

      if (editingAddressId === addressId) resetForm();
      setNotice("Address deleted.");
      await loadAddresses();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete this address.");
    }
  };

  if (!open) return null;

  return (
    <div
      style={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="address-manager-title"
        aria-modal="true"
        role="dialog"
        style={styles.dialog}
      >
        <div style={styles.header}>
          <div>
            <h2 id="address-manager-title" style={styles.title}>
              My Addresses
            </h2>
            <p style={styles.subtitle}>Manage your saved delivery addresses</p>
          </div>
          <button
            type="button"
            style={styles.closeButton}
            onClick={onClose}
            aria-label="Close address manager"
          >
            ×
          </button>
        </div>

        <div style={styles.content}>
          <section style={styles.savedSection}>
            <h3 style={styles.sectionTitle}>Saved addresses</h3>
            {loading ? (
              <p style={styles.muted}>Loading addresses...</p>
            ) : addresses.length === 0 ? (
              <p style={styles.muted}>No saved addresses yet.</p>
            ) : (
              <div style={styles.addressList}>
                {addresses.map((address) => (
                  <article key={address.id} style={styles.addressCard}>
                    <div style={styles.addressHeading}>
                      <strong style={styles.addressLabel}>{address.label}</strong>
                      {address.is_default && (
                        <span style={styles.defaultBadge}>DEFAULT</span>
                      )}
                    </div>
                    <div style={styles.recipient}>
                      {address.recipient_name} · {address.mobile}
                    </div>
                    <p style={styles.addressText}>{addressSummary(address)}</p>
                    <div style={styles.actions}>
                      {!address.is_default && (
                        <button
                          type="button"
                          style={styles.textButton}
                          onClick={() => makeDefault(address.id)}
                        >
                          Make default
                        </button>
                      )}
                      <button
                        type="button"
                        style={styles.textButton}
                        onClick={() => editAddress(address)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        style={styles.deleteButton}
                        onClick={() => deleteAddress(address.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <form onSubmit={submitAddress} style={styles.form}>
            <h3 style={styles.sectionTitle}>
              {editingAddressId === null ? "Add an address" : "Edit address"}
            </h3>

            <div style={styles.fields}>
              {ADDRESS_FIELDS.map(([key, label, placeholder, type]) => (
                <label key={key} style={styles.fieldLabel}>
                  <span>{label}</span>
                  <input
                    style={styles.input}
                    type={type}
                    step={type === "number" ? "any" : undefined}
                    required={
                      !["landmark", "latitude", "longitude"].includes(key)
                    }
                    minLength={
                      key === "mobile" ? 7 : key === "postal_code" ? 3 : undefined
                    }
                    maxLength={
                      key === "label" ? 50 :
                      key === "recipient_name" ? 150 :
                      key === "mobile" ? 30 :
                      key === "house_number" ? 150 :
                      key === "street" || key === "landmark" ? 255 :
                      key === "area" ? 150 :
                      key === "city" || key === "state" ? 100 :
                      key === "postal_code" ? 15 :
                      undefined
                    }
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [key]: event.target.value,
                      }))
                    }
                  />
                </label>
              ))}
            </div>

            <label style={styles.defaultOption}>
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    is_default: event.target.checked,
                  }))
                }
              />
              Set as default address
            </label>

            <div style={styles.formActions}>
              <button
                type="submit"
                style={styles.primaryButton}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingAddressId === null
                    ? "Save address"
                    : "Update address"}
              </button>
              {editingAddressId !== null && (
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          {notice && <p style={styles.notice}>{notice}</p>}
          {error && <p style={styles.error}>{error}</p>}
        </div>
      </section>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1100,
    display: "grid",
    placeItems: "center",
    padding: 16,
    background: "rgba(0,0,0,0.78)",
  },
  dialog: {
    width: "min(760px, 100%)",
    maxHeight: "calc(100vh - 32px)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    border: "1px solid rgba(216,187,119,0.3)",
    borderRadius: 16,
    background: "#111",
    color: "#f5f2ea",
    boxShadow: "0 24px 70px rgba(0,0,0,0.8)",
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
    padding: "18px 20px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },
  title: {
    margin: 0,
    color: "#d8bb77",
    fontSize: 18,
  },
  subtitle: {
    margin: "5px 0 0",
    color: "#99958d",
    fontSize: 12,
  },
  closeButton: {
    border: "none",
    background: "transparent",
    color: "#c4c0b8",
    fontSize: 24,
    lineHeight: 1,
    cursor: "pointer",
  },
  content: {
    overflowY: "auto",
    padding: 20,
  },
  savedSection: {
    marginBottom: 22,
  },
  sectionTitle: {
    margin: "0 0 12px",
    color: "#d8bb77",
    fontSize: 14,
  },
  muted: {
    color: "#99958d",
    fontSize: 13,
  },
  addressList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))",
    gap: 10,
  },
  addressCard: {
    minWidth: 0,
    padding: 13,
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 10,
    background: "rgba(255,255,255,0.025)",
  },
  addressHeading: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  addressLabel: {
    color: "#f5f2ea",
    fontSize: 13,
  },
  defaultBadge: {
    color: "#d8bb77",
    fontSize: 9,
    fontWeight: 800,
    letterSpacing: "0.08em",
  },
  recipient: {
    marginTop: 7,
    color: "#c4c0b8",
    fontSize: 12,
  },
  addressText: {
    margin: "7px 0 12px",
    color: "#99958d",
    fontSize: 12,
    lineHeight: 1.5,
    overflowWrap: "anywhere",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
  },
  textButton: {
    padding: 0,
    border: "none",
    background: "transparent",
    color: "#d8bb77",
    fontSize: 11,
    fontWeight: 600,
    cursor: "pointer",
  },
  deleteButton: {
    padding: 0,
    border: "none",
    background: "transparent",
    color: "#fca5a5",
    fontSize: 11,
    fontWeight: 600,
    cursor: "pointer",
  },
  form: {
    paddingTop: 16,
    borderTop: "1px solid rgba(255,255,255,0.08)",
  },
  fields: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))",
    gap: 12,
  },
  fieldLabel: {
    display: "flex",
    flexDirection: "column",
    gap: 5,
    color: "#c4c0b8",
    fontSize: 11,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 10px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 7,
    outline: "none",
    background: "#191919",
    color: "#f5f2ea",
    fontSize: 12,
  },
  defaultOption: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginTop: 13,
    color: "#c4c0b8",
    fontSize: 12,
  },
  formActions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
  primaryButton: {
    padding: "10px 14px",
    border: "none",
    borderRadius: 8,
    background: "linear-gradient(135deg, #d8bb77, #b38b3c)",
    color: "#0b0a08",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    padding: "10px 14px",
    border: "1px solid rgba(216,187,119,0.3)",
    borderRadius: 8,
    background: "transparent",
    color: "#d8bb77",
    fontSize: 12,
    cursor: "pointer",
  },
  notice: {
    margin: "14px 0 0",
    color: "#6ee7b7",
    fontSize: 12,
  },
  error: {
    margin: "14px 0 0",
    color: "#fca5a5",
    fontSize: 12,
  },
};
