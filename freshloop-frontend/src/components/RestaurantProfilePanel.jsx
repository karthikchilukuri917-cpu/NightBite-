import React, { useCallback, useEffect, useState } from "react";
import { getRestaurantUser } from "../utils/session";
import "./Phase3Panels.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const emptyProfile = {
  restaurant_name: "",
  owner_name: "",
  email: "",
  place: "",
  city: "",
  fssai_number: "",
  verification_status: "",
  latitude: "",
  longitude: "",
  delivery_radius: "",
  opening_hours: "",
};

function getErrorMessage(data, fallback) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((item) => item.msg).filter(Boolean).join(", ");
  }
  return fallback;
}

function normalizeProfile(profile) {
  return Object.fromEntries(
    Object.keys(emptyProfile).map((key) => [
      key,
      profile[key] ?? "",
    ])
  );
}

export default function RestaurantProfilePanel({
  token,
  onUnauthorized,
  onProfileUpdated,
}) {
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/restaurant/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to load restaurant profile."));
      }
      setProfile(normalizeProfile(data));
    } catch (loadError) {
      setError(loadError.message || "Unable to load restaurant profile.");
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
    setSuccess("");
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      restaurant_name: profile.restaurant_name,
      owner_name: profile.owner_name,
      email: profile.email,
      place: profile.place,
      city: profile.city,
      latitude: profile.latitude === "" ? null : Number(profile.latitude),
      longitude: profile.longitude === "" ? null : Number(profile.longitude),
      delivery_radius:
        profile.delivery_radius === ""
          ? null
          : Number(profile.delivery_radius),
      opening_hours: profile.opening_hours,
    };

    try {
      const response = await fetch(`${API_URL}/restaurant/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to save restaurant profile."));
      }

      setProfile(normalizeProfile(data));
      setSuccess("Profile saved.");

      const currentUser = getRestaurantUser() || {};
      const updatedUser = {
        ...currentUser,
        restaurant_name: data.restaurant_name,
        email: data.email,
      };
      localStorage.setItem("restaurant_user", JSON.stringify(updatedUser));
      localStorage.setItem("restaurant_name", data.restaurant_name);
      onProfileUpdated(updatedUser);
    } catch (saveError) {
      setError(saveError.message || "Unable to save restaurant profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="phase3-panel" aria-labelledby="restaurant-profile-title">
      <header className="phase3-panel-header">
        <div>
          <h2 id="restaurant-profile-title">Restaurant Profile</h2>
          <p>Keep your restaurant and contact information up to date.</p>
        </div>
        <button
          type="button"
          className="phase3-button phase3-button-muted"
          onClick={loadProfile}
          disabled={loading || saving}
        >
          Refresh
        </button>
      </header>

      {error && <p className="phase3-message phase3-error" role="alert">{error}</p>}
      {success && <p className="phase3-message phase3-success" role="status">{success}</p>}

      {loading ? (
        <div className="phase3-loading">Loading restaurant profile...</div>
      ) : (
        <form className="phase3-form" onSubmit={saveProfile}>
          <div className="phase3-form-grid">
            <label className="phase3-field">
              <span>Restaurant name</span>
              <input
                name="restaurant_name"
                value={profile.restaurant_name}
                onChange={handleChange}
                maxLength={150}
                required
              />
            </label>

            <label className="phase3-field">
              <span>Owner name</span>
              <input
                name="owner_name"
                value={profile.owner_name}
                onChange={handleChange}
                maxLength={150}
                required
              />
            </label>

            <label className="phase3-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                value={profile.email}
                onChange={handleChange}
                maxLength={254}
                required
              />
            </label>

            <label className="phase3-field">
              <span>Address / area</span>
              <input
                name="place"
                value={profile.place}
                onChange={handleChange}
                maxLength={255}
                required
              />
            </label>

            <label className="phase3-field">
              <span>City</span>
              <input
                name="city"
                value={profile.city}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </label>

            <label className="phase3-field">
              <span>Opening hours</span>
              <input
                name="opening_hours"
                value={profile.opening_hours}
                onChange={handleChange}
                maxLength={100}
                placeholder="For example, 10:00 AM - 10:00 PM"
                required
              />
            </label>

            <label className="phase3-field">
              <span>Latitude</span>
              <input
                type="number"
                name="latitude"
                value={profile.latitude}
                onChange={handleChange}
                min="-90"
                max="90"
                step="any"
              />
            </label>

            <label className="phase3-field">
              <span>Longitude</span>
              <input
                type="number"
                name="longitude"
                value={profile.longitude}
                onChange={handleChange}
                min="-180"
                max="180"
                step="any"
              />
            </label>

            <label className="phase3-field">
              <span>Delivery radius (km)</span>
              <input
                type="number"
                name="delivery_radius"
                value={profile.delivery_radius}
                onChange={handleChange}
                min="0.1"
                max="100"
                step="0.1"
              />
            </label>

            <label className="phase3-field">
              <span>FSSAI number</span>
              <input value={profile.fssai_number} readOnly />
            </label>

            <label className="phase3-field">
              <span>Verification status</span>
              <input value={profile.verification_status} readOnly />
            </label>
          </div>

          <div className="phase3-form-actions">
            <button
              type="submit"
              className="phase3-button phase3-button-primary"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
