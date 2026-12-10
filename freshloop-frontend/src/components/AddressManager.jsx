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

const FIELDS = [
  ["label", "Address Label", "Home"],
  ["recipient_name", "Recipient Name", "Full name"],
  ["mobile", "Mobile Number", "+91 98765 43210"],
  ["house_number", "House / Flat Number", "House number"],
  ["street", "Street", "Street name"],
  ["landmark", "Landmark", "Nearby landmark"],
  ["area", "Area", "Area or locality"],
  ["city", "City", "City"],
  ["state", "State", "State"],
  ["postal_code", "Postal Code", "Postal code"],
];

function getToken() {
  return (localStorage.getItem("token") || "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { detail: text || "Unexpected server response." };
  }
}

function getFullAddress(address) {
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

export default function AddressManager() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_ADDRESS });
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);

  const loadAddresses = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("Please sign in again to manage your addresses.");
      setLoading(false);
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
        throw new Error(data.detail || "Unable to load addresses.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid address data received from server.");
      }

      setAddresses(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const resetForm = () => {
    setForm({ ...EMPTY_ADDRESS });
    setEditingId(null);
    setShowForm(false);
  };

  const startEditing = (address) => {
    setForm({
      ...EMPTY_ADDRESS,
      ...address,
      latitude: address.latitude ?? "",
      longitude: address.longitude ?? "",
    });

    setEditingId(address.id);
    setShowForm(true);
    setError("");
    setNotice("");
  };

  const saveAddress = async (event) => {
    event.preventDefault();

    if (saving) return;

    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    const payload = {
      ...form,
      latitude:
        form.latitude === "" ? null : Number(form.latitude),
      longitude:
        form.longitude === "" ? null : Number(form.longitude),
    };

    const editing = editingId !== null;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        editing
          ? `${API_URL}/customer/addresses/${editingId}`
          : `${API_URL}/customer/addresses`,
        {
          method: editing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save address.");
      }

      resetForm();

      setNotice(
        editing
          ? "Address updated successfully."
          : "Address added successfully."
      );

      await loadAddresses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setDefaultAddress = async (id) => {
    const token = getToken();

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/customer/addresses/${id}/default`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update default address.");
      }

      setNotice("Default address updated.");
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteAddress = async (id) => {
    if (!window.confirm("Are you sure you want to delete this address?")) {
      return;
    }

    const token = getToken();

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/customer/addresses/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete address.");
      }

      if (editingId === id) resetForm();

      setNotice("Address deleted.");
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="nb-address-section">
      <div className="nb-address-heading">
        <div>
          <h3>MY ADDRESSES</h3>
          <p>Manage your saved delivery locations</p>
        </div>

        {!showForm && (
          <button
            type="button"
            className="nb-address-add"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            + Add New
          </button>
        )}
      </div>

      {loading ? (
        <p className="nb-address-muted">Loading saved addresses...</p>
      ) : addresses.length === 0 && !showForm ? (
        <div className="nb-address-empty">
          <p>No saved addresses yet.</p>
          <span>Add an address for faster checkout.</span>
        </div>
      ) : (
        <div className="nb-address-list">
          {addresses.map((address) => (
            <article className="nb-address-card" key={address.id}>
              <div className="nb-address-card-top">
                <strong>{address.label || "Address"}</strong>

                {address.is_default && (
                  <span className="nb-address-default">
                    DEFAULT
                  </span>
                )}
              </div>

              <div className="nb-address-recipient">
                {address.recipient_name} · {address.mobile}
              </div>

              <p className="nb-address-full">
                {getFullAddress(address)}
              </p>

              <div className="nb-address-actions">
                {!address.is_default && (
                  <button
                    type="button"
                    onClick={() => setDefaultAddress(address.id)}
                  >
                    Set as Default
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => startEditing(address)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="nb-address-delete"
                  onClick={() => deleteAddress(address.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <form className="nb-address-form" onSubmit={saveAddress}>
          <h4>
            {editingId !== null ? "EDIT ADDRESS" : "ADD NEW ADDRESS"}
          </h4>

          <div className="nb-address-fields">
            {FIELDS.map(([key, label, placeholder]) => (
              <label key={key}>
                <span>{label}</span>

                <input
                  type={key === "mobile" ? "tel" : "text"}
                  placeholder={placeholder}
                  required={key !== "landmark"}
                  maxLength={
                    key === "mobile" ? 30 :
                    key === "postal_code" ? 15 :
                    key === "label" ? 50 :
                    undefined
                  }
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

          <label className="nb-address-checkbox">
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

          <div className="nb-address-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Update Address"
                  : "Save Address"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {notice && <p className="nb-address-success">{notice}</p>}
      {error && <p className="nb-address-error">{error}</p>}

      <style>{`
        .nb-address-section {
          width: 100%;
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px solid rgba(216,187,119,0.22);
          box-sizing: border-box;
        }

        .nb-address-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }

        .nb-address-heading h3 {
          margin: 0;
          color: #d8bb77;
          font-size: 14px;
          letter-spacing: 2px;
        }

        .nb-address-heading p {
          margin: 5px 0 0;
          color: #99958d;
          font-size: 11px;
        }

        .nb-address-add,
        .nb-address-form-actions button:first-child {
          border: 1px solid rgba(216,187,119,0.5);
          border-radius: 7px;
          background: rgba(216,187,119,0.12);
          color: #d8bb77;
          padding: 9px 12px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .nb-address-list {
          display: grid;
          grid-template-columns: 1fr;
          gap: 10px;
        }

        .nb-address-card {
          padding: 13px;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 10px;
          background: rgba(255,255,255,0.025);
          min-width: 0;
        }

        .nb-address-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .nb-address-card-top strong {
          color: #f5f2ea;
          font-size: 13px;
        }

        .nb-address-default {
          color: #d8bb77;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .nb-address-recipient {
          margin-top: 7px;
          color: #c4c0b8;
          font-size: 11px;
        }

        .nb-address-full {
          margin: 7px 0 12px;
          color: #99958d;
          font-size: 11px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .nb-address-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
        }

        .nb-address-actions button {
          padding: 0;
          border: 0;
          background: transparent;
          color: #d8bb77;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }

        .nb-address-actions .nb-address-delete {
          color: #fca5a5;
        }

        .nb-address-form {
          margin-top: 16px;
          padding: 15px;
          border: 1px solid rgba(216,187,119,0.2);
          border-radius: 10px;
          background: rgba(255,255,255,0.02);
        }

        .nb-address-form h4 {
          margin: 0 0 13px;
          color: #d8bb77;
          font-size: 12px;
          letter-spacing: 1px;
        }

        .nb-address-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 11px;
        }

        .nb-address-fields label {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
          color: #c4c0b8;
          font-size: 10px;
        }

        .nb-address-fields input {
          width: 100%;
          box-sizing: border-box;
          padding: 9px;
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 6px;
          outline: none;
          background: #191919;
          color: #f5f2ea;
          font-size: 11px;
        }

        .nb-address-fields input:focus {
          border-color: #d8bb77;
        }

        .nb-address-checkbox {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 13px;
          color: #c4c0b8;
          font-size: 11px;
        }

        .nb-address-checkbox input {
          accent-color: #d8bb77;
        }

        .nb-address-form-actions {
          display: flex;
          gap: 10px;
          margin-top: 14px;
        }

        .nb-address-form-actions button:last-child {
          border: 1px solid rgba(255,255,255,0.15);
          border-radius: 7px;
          background: transparent;
          color: #c4c0b8;
          padding: 9px 12px;
          font-size: 11px;
          cursor: pointer;
        }

        .nb-address-form-actions button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .nb-address-empty,
        .nb-address-muted {
          padding: 14px;
          border: 1px dashed rgba(216,187,119,0.2);
          border-radius: 9px;
          color: #99958d;
          font-size: 12px;
        }

        .nb-address-empty p {
          margin: 0 0 5px;
          color: #e5e2dc;
        }

        .nb-address-empty span {
          font-size: 11px;
        }

        .nb-address-success {
          color: #6ee7b7;
          font-size: 11px;
        }

        .nb-address-error {
          color: #fca5a5;
          font-size: 11px;
        }

        @media (max-width: 480px) {
          .nb-address-fields {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </section>
  );
}