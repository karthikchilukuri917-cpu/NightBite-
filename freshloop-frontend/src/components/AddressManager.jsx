import { useCallback, useEffect, useState } from "react";
import { getCustomerToken } from "../utils/session";

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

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

function getToken() {
  return (getCustomerToken() || "")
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

const ADDRESS_FIELDS = [
  ["house_number", "House / flat / building", "e.g. H.No. 4-12, Flat 302", true],
  ["street", "Street / road", "Street name", true],
  ["landmark", "Landmark", "Nearby landmark (optional)", false],
  ["area", "Area / locality", "e.g. Sai Nagar", true],
  ["city", "City", "City", true],
  ["state", "State", "State", true],
  ["postal_code", "PIN code", "6-digit PIN code", true],
];

export default function AddressManager() {
  const [addresses, setAddresses] = useState([]);
  const [profileLocation, setProfileLocation] = useState("");
  const [form, setForm] = useState({ ...EMPTY_ADDRESS });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefillingLocation, setPrefillingLocation] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);

  const clearMessages = () => {
    setError("");
    setNotice("");
  };

  const updateField = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const loadAddresses = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please sign in again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [addressesResponse, profileResponse] = await Promise.all([
        fetch(`${API_URL}/customer/addresses`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),

        fetch(`${API_URL}/customer/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const [addressesData, profileData] = await Promise.all([
        readResponse(addressesResponse),
        readResponse(profileResponse),
      ]);

      if (!addressesResponse.ok) {
        throw new Error(
          addressesData.detail || "Unable to load saved addresses."
        );
      }

      if (!Array.isArray(addressesData)) {
        throw new Error("The server returned an invalid address list.");
      }

      setAddresses(addressesData);

      // This is the location saved from the landing page.
      if (profileResponse.ok) {
        setProfileLocation(profileData.address || "");
      } else {
        setProfileLocation("");
      }
    } catch (err) {
      setError(err.message || "Unable to load addresses.");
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
    clearMessages();
  };

  const openNewForm = () => {
    setForm({ ...EMPTY_ADDRESS });
    setEditingId(null);
    setShowForm(true);
    clearMessages();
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
    clearMessages();
  };

  // Load GPS coordinates saved in the authenticated customer profile.
  const useCurrentProfileLocation = async () => {
    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    setPrefillingLocation(true);
    clearMessages();

    try {
      const profileResponse = await fetch(`${API_URL}/customer/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const profile = await readResponse(profileResponse);

      if (!profileResponse.ok) {
        throw new Error(
          profile.detail || "Unable to retrieve your saved location."
        );
      }

      if (profile.latitude == null || profile.longitude == null) {
        throw new Error(
          "No GPS coordinates are saved. Set your delivery location on the home page first."
        );
      }

      const url = new URL(
        "https://nominatim.openstreetmap.org/reverse"
      );

      url.searchParams.set("lat", profile.latitude);
      url.searchParams.set("lon", profile.longitude);
      url.searchParams.set("format", "jsonv2");

      const geoResponse = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
        },
      });

      if (!geoResponse.ok) {
        throw new Error(
          "The address service could not resolve your location."
        );
      }

      const geoData = await geoResponse.json();
      const location = geoData.address || {};

      setForm((current) => ({
        ...current,

        recipient_name:
          profile.name || current.recipient_name,

        mobile:
          profile.mobile || current.mobile,

        house_number:
          location.house_number || current.house_number,

        street:
          location.road ||
          location.residential ||
          location.pedestrian ||
          current.street,

        landmark:
          location.amenity ||
          location.building ||
          current.landmark,

        area:
          location.suburb ||
          location.neighbourhood ||
          location.village ||
          location.hamlet ||
          current.area,

        city:
          location.city ||
          location.town ||
          location.municipality ||
          location.village ||
          current.city,

        state:
          location.state || current.state,

        postal_code:
          location.postcode || current.postal_code,

        latitude: profile.latitude,
        longitude: profile.longitude,
      }));

      setNotice(
        "Saved location loaded. Review the details and complete any missing fields."
      );
    } catch (err) {
      setError(err.message || "Unable to use your saved location.");
    } finally {
      setPrefillingLocation(false);
    }
  };

  // Save a new address or update an existing address.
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

      label: form.label.trim(),
      recipient_name: form.recipient_name.trim(),
      mobile: form.mobile.trim(),
      house_number: form.house_number.trim(),
      street: form.street.trim(),
      landmark: form.landmark.trim(),
      area: form.area.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postal_code: form.postal_code.trim(),

      latitude:
        form.latitude === "" ? null : Number(form.latitude),

      longitude:
        form.longitude === "" ? null : Number(form.longitude),
    };

    if (!/^\d{6}$/.test(payload.postal_code)) {
      setError("Enter a valid 6-digit Indian PIN code.");
      return;
    }

    if (!/^[0-9+\-\s()]{7,20}$/.test(payload.mobile)) {
      setError("Enter a valid mobile number.");
      return;
    }

    const editing = editingId !== null;

    setSaving(true);
    clearMessages();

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
        throw new Error(
          data.detail || "Unable to save this address."
        );
      }

      setForm({ ...EMPTY_ADDRESS });
      setEditingId(null);
      setShowForm(false);

      setNotice(
        editing
          ? "Delivery address updated."
          : "Delivery address saved."
      );

      await loadAddresses();
    } catch (err) {
      setError(err.message || "Unable to save this address.");
    } finally {
      setSaving(false);
    }
  };

  // Set an address as the default delivery address.
  const setDefaultAddress = async (id) => {
    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    clearMessages();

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
        throw new Error(
          data.detail || "Unable to update the default address."
        );
      }

      setNotice("Default delivery address updated.");

      await loadAddresses();
    } catch (err) {
      setError(
        err.message || "Unable to update the default address."
      );
    }
  };

  // Delete a saved address.
  const deleteAddress = async (id) => {
    if (
      !window.confirm(
        "Delete this saved delivery address? This cannot be undone."
      )
    ) {
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    clearMessages();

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
        throw new Error(
          data.detail || "Unable to delete this address."
        );
      }

      if (editingId === id) {
        setForm({ ...EMPTY_ADDRESS });
        setEditingId(null);
        setShowForm(false);
      }

      setNotice("Address deleted.");

      await loadAddresses();
    } catch (err) {
      setError(err.message || "Unable to delete this address.");
    }
  };

  return (
    <section className="nb-address-manager">
      <style>{`
        .nb-address-manager {
          --gold:#d8bb77;
          --gold-light:#f0d99b;
          --muted:#a7a39b;
          width:100%;
          margin-top:30px;
          padding-top:26px;
          border-top:1px solid rgba(216,187,119,.18);
          color:#f5f1e8;
          box-sizing:border-box;
        }

        .nb-address-manager * {
          box-sizing:border-box;
        }

        .nb-address-header {
          display:flex;
          justify-content:space-between;
          align-items:flex-end;
          gap:18px;
          margin-bottom:20px;
        }

        .nb-address-eyebrow {
          display:block;
          margin-bottom:7px;
          color:var(--gold);
          font-size:10px;
          font-weight:800;
          letter-spacing:2px;
          text-transform:uppercase;
        }

        .nb-address-title {
          margin:0;
          color:#faf8f2;
          font-size:clamp(19px,2vw,23px);
          font-weight:750;
          letter-spacing:-.4px;
        }

        .nb-address-subtitle {
          margin:7px 0 0;
          color:var(--muted);
          font-size:12px;
          line-height:1.6;
        }

        .nb-address-primary {
          display:inline-flex;
          align-items:center;
          justify-content:center;
          gap:9px;
          min-height:43px;
          padding:0 17px;
          border:1px solid #e5ca8c;
          border-radius:9px;
          background:linear-gradient(135deg,#ecd69e,#c6a45f);
          color:#17130a;
          font-size:12px;
          font-weight:800;
          cursor:pointer;
          box-shadow:0 7px 22px rgba(198,164,95,.12);
          transition:.18s ease;
        }

        .nb-address-primary:hover {
          transform:translateY(-1px);
          filter:brightness(1.05);
        }

        .nb-address-empty {
          display:flex;
          align-items:center;
          gap:16px;
          padding:22px;
          border:1px dashed rgba(216,187,119,.28);
          border-radius:13px;
          background:linear-gradient(
            120deg,
            rgba(216,187,119,.055),
            rgba(255,255,255,.015)
          );
        }

        .nb-address-empty-icon {
          display:grid;
          flex:0 0 46px;
          width:46px;
          height:46px;
          place-items:center;
          border:1px solid rgba(216,187,119,.2);
          border-radius:12px;
          background:rgba(216,187,119,.08);
          color:var(--gold);
          font-size:21px;
        }

        .nb-address-empty strong {
          display:block;
          margin-bottom:5px;
          font-size:13px;
        }

        .nb-address-empty p {
          margin:0;
          color:var(--muted);
          font-size:11px;
          line-height:1.5;
        }

        .nb-address-list {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:13px;
        }

        .nb-address-card {
          min-width:0;
          padding:17px;
          border:1px solid rgba(255,255,255,.09);
          border-radius:13px;
          background:linear-gradient(
            145deg,
            rgba(255,255,255,.045),
            rgba(255,255,255,.015)
          );
          transition:.18s ease;
        }

        .nb-address-card:hover {
          border-color:rgba(216,187,119,.35);
          transform:translateY(-1px);
        }

        .nb-address-card-top {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:10px;
          margin-bottom:12px;
        }

        .nb-address-card-label {
          display:flex;
          align-items:center;
          gap:9px;
          min-width:0;
          font-size:13px;
          font-weight:750;
        }

        .nb-address-card-symbol {
          display:grid;
          flex:0 0 31px;
          width:31px;
          height:31px;
          place-items:center;
          border-radius:9px;
          background:rgba(216,187,119,.1);
          color:var(--gold);
        }

        .nb-address-default {
          flex:0 0 auto;
          padding:5px 8px;
          border:1px solid rgba(216,187,119,.25);
          border-radius:20px;
          background:rgba(216,187,119,.08);
          color:var(--gold-light);
          font-size:8px;
          font-weight:850;
          letter-spacing:1px;
        }

        .nb-address-recipient {
          margin:0 0 7px;
          color:#e4dfd3;
          font-size:11px;
          font-weight:650;
        }

        .nb-address-full {
          margin:0;
          color:var(--muted);
          font-size:11px;
          line-height:1.65;
          overflow-wrap:anywhere;
        }

        .nb-address-card-actions {
          display:flex;
          flex-wrap:wrap;
          gap:15px;
          margin-top:15px;
          padding-top:12px;
          border-top:1px solid rgba(255,255,255,.07);
        }

        .nb-address-text-btn {
          padding:0;
          border:0;
          background:transparent;
          color:var(--gold);
          font-size:10px;
          font-weight:750;
          cursor:pointer;
        }

        .nb-address-text-btn:hover {
          color:var(--gold-light);
        }

        .nb-address-text-btn.danger {
          color:#e99a91;
        }

        .nb-address-form {
          margin-top:17px;
          padding:clamp(16px,3vw,25px);
          border:1px solid rgba(216,187,119,.25);
          border-radius:16px;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(216,187,119,.09),
              transparent 34%
            ),
            linear-gradient(145deg,#191919,#111);
          box-shadow:0 15px 40px rgba(0,0,0,.2);
        }

        .nb-address-form-head {
          display:flex;
          align-items:flex-start;
          justify-content:space-between;
          gap:14px;
          margin-bottom:21px;
        }

        .nb-address-form-head h4 {
          margin:0;
          color:#f8f4e9;
          font-size:17px;
          font-weight:750;
        }

        .nb-address-form-head p {
          margin:6px 0 0;
          color:var(--muted);
          font-size:11px;
          line-height:1.5;
        }

        .nb-address-step {
          flex:0 0 auto;
          padding:6px 9px;
          border:1px solid rgba(216,187,119,.18);
          border-radius:20px;
          color:var(--gold);
          font-size:9px;
          font-weight:800;
          letter-spacing:1px;
          text-transform:uppercase;
        }

        .nb-address-section-title {
          display:flex;
          align-items:center;
          gap:9px;
          margin:22px 0 13px;
          color:var(--gold);
          font-size:10px;
          font-weight:850;
          letter-spacing:1.5px;
          text-transform:uppercase;
        }

        .nb-address-section-title:after {
          content:"";
          height:1px;
          flex:1;
          background:rgba(216,187,119,.14);
        }

        .nb-address-location {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:14px;
          margin-bottom:19px;
          padding:14px;
          border:1px solid rgba(216,187,119,.22);
          border-radius:11px;
          background:rgba(216,187,119,.055);
        }

        .nb-address-location strong {
          display:block;
          margin-bottom:4px;
          color:#f1e6c9;
          font-size:11px;
        }

        .nb-address-location span {
          display:block;
          color:var(--muted);
          font-size:10px;
          line-height:1.5;
        }

        .nb-address-location button {
          flex:0 0 auto;
          min-height:36px;
          padding:0 12px;
          border:1px solid rgba(216,187,119,.42);
          border-radius:8px;
          background:rgba(216,187,119,.12);
          color:var(--gold-light);
          font-size:10px;
          font-weight:800;
          cursor:pointer;
        }

        .nb-address-location button:disabled {
          opacity:.55;
          cursor:wait;
        }

        .nb-address-labels {
          display:flex;
          flex-wrap:wrap;
          gap:8px;
          margin-bottom:17px;
        }

        .nb-address-labels button {
          min-width:76px;
          padding:9px 13px;
          border:1px solid rgba(255,255,255,.12);
          border-radius:8px;
          background:rgba(255,255,255,.025);
          color:#c9c4b8;
          font-size:10px;
          font-weight:700;
          cursor:pointer;
        }

        .nb-address-labels button.active {
          border-color:rgba(216,187,119,.55);
          background:rgba(216,187,119,.12);
          color:var(--gold-light);
        }

        .nb-address-grid {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:14px 13px;
        }

        .nb-address-field {
          display:flex;
          min-width:0;
          flex-direction:column;
          gap:7px;
        }

        .nb-address-field label {
          color:#d9d4c9;
          font-size:10px;
          font-weight:700;
        }

        .nb-address-field label em {
          color:#dca49b;
          font-style:normal;
        }

        .nb-address-field input {
          width:100%;
          min-height:43px;
          padding:0 12px;
          border:1px solid rgba(255,255,255,.12);
          border-radius:8px;
          outline:none;
          background:#101010;
          color:#f5f1e8;
          font-size:11px;
        }

        .nb-address-field input::placeholder {
          color:#716d65;
        }

        .nb-address-field input:focus {
          border-color:rgba(216,187,119,.75);
          box-shadow:0 0 0 3px rgba(216,187,119,.09);
        }

        .nb-address-checkbox {
          display:flex;
          align-items:center;
          gap:11px;
          margin-top:20px;
          padding:13px;
          border:1px solid rgba(255,255,255,.08);
          border-radius:9px;
          background:rgba(255,255,255,.02);
        }

        .nb-address-checkbox input {
          width:16px;
          height:16px;
          accent-color:#d8bb77;
        }

        .nb-address-checkbox strong {
          display:block;
          color:#e9e3d6;
          font-size:10px;
        }

        .nb-address-checkbox small {
          display:block;
          margin-top:3px;
          color:var(--muted);
          font-size:9px;
        }

        .nb-address-form-footer {
          display:flex;
          justify-content:flex-end;
          gap:9px;
          margin-top:22px;
          padding-top:17px;
          border-top:1px solid rgba(255,255,255,.08);
        }

        .nb-address-cancel,
        .nb-address-save {
          min-height:41px;
          padding:0 17px;
          border-radius:8px;
          font-size:10px;
          font-weight:800;
          cursor:pointer;
        }

        .nb-address-cancel {
          border:1px solid rgba(255,255,255,.15);
          background:transparent;
          color:#d1ccc1;
        }

        .nb-address-save {
          border:1px solid #e5ca8c;
          background:linear-gradient(135deg,#ecd69e,#c6a45f);
          color:#17130a;
        }

        .nb-address-cancel:disabled,
        .nb-address-save:disabled {
          opacity:.55;
          cursor:not-allowed;
        }

        .nb-address-feedback {
          margin:13px 0 0;
          padding:10px 12px;
          border-radius:8px;
          font-size:10px;
          line-height:1.5;
        }

        .nb-address-feedback.success {
          border:1px solid rgba(110,231,183,.2);
          background:rgba(110,231,183,.06);
          color:#8ee4bd;
        }

        .nb-address-feedback.error {
          border:1px solid rgba(252,165,165,.2);
          background:rgba(252,165,165,.06);
          color:#f0aaa5;
        }

        .nb-address-loading {
          padding:18px;
          color:var(--muted);
          font-size:11px;
        }

        @media(max-width:640px) {
          .nb-address-header {
            align-items:flex-start;
            flex-direction:column;
          }

          .nb-address-list {
            grid-template-columns:1fr;
          }

          .nb-address-primary {
            width:100%;
          }

          .nb-address-location {
            align-items:stretch;
            flex-direction:column;
          }

          .nb-address-location button {
            width:100%;
          }
        }

        @media(max-width:480px) {
          .nb-address-grid {
            grid-template-columns:1fr;
          }

          .nb-address-form-head {
            flex-direction:column;
          }

          .nb-address-form-footer {
            flex-direction:column-reverse;
          }

          .nb-address-cancel,
          .nb-address-save {
            width:100%;
          }
        }
      `}</style>

      <div className="nb-address-header">
        <div>
          <span className="nb-address-eyebrow">
            Delivery preferences
          </span>

          <h3 className="nb-address-title">
            My Addresses
          </h3>

          <p className="nb-address-subtitle">
            Keep your delivery locations ready for a faster checkout.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            className="nb-address-primary"
            onClick={openNewForm}
          >
            <span aria-hidden="true">＋</span>
            Add new address
          </button>
        )}
      </div>

      {loading ? (
        <div className="nb-address-loading">
          Loading your saved addresses…
        </div>
      ) : (
        <>
          {!loading && profileLocation && (
            <article className="nb-address-card nb-address-legacy">
              <div className="nb-address-card-top">
                <div className="nb-address-card-label">
                  <span
                    className="nb-address-card-symbol"
                    aria-hidden="true"
                  >
                    ⌂
                  </span>

                  <span>Saved delivery location</span>
                </div>

                <span className="nb-address-default">
                  LANDING PAGE
                </span>
              </div>

              <p className="nb-address-full">
                {profileLocation}
              </p>

              <p className="nb-address-subtitle">
                This is the delivery location saved from your landing page.
              </p>
            </article>
          )}

          {addresses.length === 0 && !profileLocation && !showForm ? (
            <div className="nb-address-empty">
              <div
                className="nb-address-empty-icon"
                aria-hidden="true"
              >
                ⌖
              </div>

              <div>
                <strong>
                  No delivery addresses saved yet
                </strong>

                <p>
                  Add your home, hostel, or work address to make your next order quicker.
                </p>
              </div>
            </div>
          ) : addresses.length > 0 && (
            <div className="nb-address-list">
              {addresses.map((address) => (
                <article
                  className="nb-address-card"
                  key={address.id}
                >
                  <div className="nb-address-card-top">
                    <div className="nb-address-card-label">
                      <span
                        className="nb-address-card-symbol"
                        aria-hidden="true"
                      >
                        {address.label === "Work"
                          ? "▤"
                          : address.label === "Other"
                          ? "⌖"
                          : "⌂"}
                      </span>

                      <span>
                        {address.label || "Address"}
                      </span>
                    </div>

                    {address.is_default && (
                      <span className="nb-address-default">
                        DEFAULT
                      </span>
                    )}
                  </div>

                  <p className="nb-address-recipient">
                    {address.recipient_name} · {address.mobile}
                  </p>

                  <p className="nb-address-full">
                    {getFullAddress(address)}
                  </p>

                  <div className="nb-address-card-actions">
                    {!address.is_default && (
                      <button
                        type="button"
                        className="nb-address-text-btn"
                        onClick={() => setDefaultAddress(address.id)}
                      >
                        Set as default
                      </button>
                    )}

                    <button
                      type="button"
                      className="nb-address-text-btn"
                      onClick={() => startEditing(address)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="nb-address-text-btn danger"
                      onClick={() => deleteAddress(address.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {showForm && (
        <form
          className="nb-address-form"
          onSubmit={saveAddress}
        >
          <div className="nb-address-form-head">
            <div>
              <span className="nb-address-eyebrow">
                {editingId !== null
                  ? "Update saved location"
                  : "New delivery location"}
              </span>

              <h4>
                {editingId !== null
                  ? "Edit address"
                  : "Add a delivery address"}
              </h4>

              <p>
                Enter the details where you want your NightBite order delivered.
              </p>
            </div>

            <span className="nb-address-step">
              Address details
            </span>
          </div>

          <div className="nb-address-location">
            <div>
              <strong>
                Use your saved GPS location
              </strong>

              <span>
                We’ll fill in the details we can detect. Review them before saving.
              </span>
            </div>

            <button
              type="button"
              onClick={useCurrentProfileLocation}
              disabled={prefillingLocation || saving}
            >
              {prefillingLocation
                ? "Finding location…"
                : "◎ Use current location"}
            </button>
          </div>

          <div className="nb-address-section-title">
            01 · Address type
          </div>

          <div className="nb-address-labels">
            {["Home", "Work", "Other"].map((label) => (
              <button
                key={label}
                type="button"
                className={form.label === label ? "active" : ""}
                onClick={() => updateField("label", label)}
                aria-pressed={form.label === label}
              >
                {label === "Home"
                  ? "⌂ "
                  : label === "Work"
                  ? "▤ "
                  : "⌖ "}
                {label}
              </button>
            ))}
          </div>

          <div className="nb-address-section-title">
            02 · Contact information
          </div>

          <div className="nb-address-grid">
            <div className="nb-address-field">
              <label htmlFor="nb-recipient">
                Recipient name <em>*</em>
              </label>

              <input
                id="nb-recipient"
                type="text"
                autoComplete="name"
                placeholder="Full name"
                value={form.recipient_name}
                onChange={(e) =>
                  updateField("recipient_name", e.target.value)
                }
                maxLength={100}
                required
              />
            </div>

            <div className="nb-address-field">
              <label htmlFor="nb-mobile">
                Mobile number <em>*</em>
              </label>

              <input
                id="nb-mobile"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                value={form.mobile}
                onChange={(e) =>
                  updateField("mobile", e.target.value)
                }
                maxLength={30}
                required
              />
            </div>
          </div>

          <div className="nb-address-section-title">
            03 · Delivery address
          </div>

          <div className="nb-address-grid">
            {ADDRESS_FIELDS.map(
              ([key, label, placeholder, required]) => (
                <div
                  className="nb-address-field"
                  key={key}
                >
                  <label htmlFor={`nb-${key}`}>
                    {label} {required && <em>*</em>}
                  </label>

                  <input
                    id={`nb-${key}`}
                    type="text"
                    autoComplete={
                      key === "postal_code"
                        ? "postal-code"
                        : "street-address"
                    }
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(e) =>
                      updateField(key, e.target.value)
                    }
                    required={required}
                    maxLength={
                      key === "postal_code" ? 15 : 150
                    }
                  />
                </div>
              )
            )}
          </div>

          <label className="nb-address-checkbox">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) =>
                updateField("is_default", e.target.checked)
              }
            />

            <span>
              <strong>
                Set as my default delivery address
              </strong>

              <small>
                Use this address automatically when choosing a delivery location.
              </small>
            </span>
          </label>

          <div className="nb-address-form-footer">
            <button
              type="button"
              className="nb-address-cancel"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="nb-address-save"
              disabled={saving || prefillingLocation}
            >
              {saving
                ? "Saving address…"
                : editingId !== null
                ? "Save changes"
                : "Save delivery address"}
            </button>
          </div>
        </form>
      )}

      {notice && (
        <p
          className="nb-address-feedback success"
          role="status"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          className="nb-address-feedback error"
          role="alert"
        >
          {error}
        </p>
      )}
    </section>
  );
}