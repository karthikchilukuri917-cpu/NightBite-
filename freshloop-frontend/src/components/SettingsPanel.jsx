import React, { useCallback, useEffect, useState } from "react";
import "./Phase3Panels.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const defaultSettings = {
  accepting_orders: true,
  new_order_alerts: true,
  low_stock_alerts: true,
  expiry_alerts: true,
};

const settingLabels = {
  accepting_orders: {
    title: "Accepting live orders",
    description: "Allow customers to place orders from your restaurant.",
  },
  new_order_alerts: {
    title: "Order alerts",
    description: "Notify me about new orders and cancellations.",
  },
  low_stock_alerts: {
    title: "Low-stock alerts",
    description: "Notify me when an active surplus deal has three or fewer items.",
  },
  expiry_alerts: {
    title: "Expiring-deal alerts",
    description: "Notify me when an active deal expires within an hour.",
  },
};

function getErrorMessage(data, fallback) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((item) => item.msg).filter(Boolean).join(", ");
  }
  return fallback;
}

export default function SettingsPanel({ token, onUnauthorized }) {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [savingPreference, setSavingPreference] = useState("");
  const [password, setPassword] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/restaurant/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to load settings."));
      }
      setSettings({
        ...defaultSettings,
        ...data,
      });
    } catch (loadError) {
      setError(loadError.message || "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const toggleSetting = async (field) => {
    const previousSettings = settings;
    const nextValue = !settings[field];
    setSettings((current) => ({ ...current, [field]: nextValue }));
    setSavingPreference(field);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/restaurant/settings`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ [field]: nextValue }),
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to save this setting."));
      }
      setSettings({ ...defaultSettings, ...data });
    } catch (saveError) {
      setSettings(previousSettings);
      setError(saveError.message || "Unable to save this setting.");
    } finally {
      setSavingPreference("");
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password.new_password !== password.confirm_password) {
      setError("New password and confirmation do not match.");
      return;
    }

    setPasswordSaving(true);
    try {
      const response = await fetch(
        `${API_URL}/restaurant/settings/password`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            current_password: password.current_password,
            new_password: password.new_password,
          }),
        }
      );
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to update password."));
      }
      setPassword({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      setSuccess(data.message || "Password updated.");
    } catch (passwordError) {
      setError(passwordError.message || "Unable to update password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <section className="phase3-panel" aria-labelledby="restaurant-settings-title">
      <header className="phase3-panel-header">
        <div>
          <h2 id="restaurant-settings-title">Settings</h2>
          <p>Manage order availability, alerts, and account security.</p>
        </div>
        <button
          type="button"
          className="phase3-button phase3-button-muted"
          onClick={loadSettings}
          disabled={loading || Boolean(savingPreference)}
        >
          Refresh
        </button>
      </header>

      {error && <p className="phase3-message phase3-error" role="alert">{error}</p>}
      {success && <p className="phase3-message phase3-success" role="status">{success}</p>}

      {loading ? (
        <div className="phase3-loading">Loading settings...</div>
      ) : (
        <>
          <div className="phase3-settings-list">
            {Object.entries(settingLabels).map(([field, label]) => (
              <div className="phase3-setting-row" key={field}>
                <div>
                  <strong>{label.title}</strong>
                  <p>{label.description}</p>
                </div>
                <button
                  type="button"
                  className={`phase3-toggle${settings[field] ? " is-on" : ""}`}
                  role="switch"
                  aria-checked={Boolean(settings[field])}
                  aria-label={label.title}
                  onClick={() => toggleSetting(field)}
                  disabled={Boolean(savingPreference)}
                >
                  <span />
                </button>
              </div>
            ))}
          </div>

          <form className="phase3-password-form" onSubmit={changePassword}>
            <h3>Change password</h3>
            <p>Use at least 6 characters. Your current password is required.</p>
            <div className="phase3-form-grid">
              <label className="phase3-field">
                <span>Current password</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password.current_password}
                  onChange={(event) =>
                    setPassword((current) => ({
                      ...current,
                      current_password: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="phase3-field">
                <span>New password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={72}
                  value={password.new_password}
                  onChange={(event) =>
                    setPassword((current) => ({
                      ...current,
                      new_password: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="phase3-field">
                <span>Confirm new password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={72}
                  value={password.confirm_password}
                  onChange={(event) =>
                    setPassword((current) => ({
                      ...current,
                      confirm_password: event.target.value,
                    }))
                  }
                  required
                />
              </label>
            </div>

            <div className="phase3-form-actions">
              <button
                type="submit"
                className="phase3-button phase3-button-primary"
                disabled={passwordSaving}
              >
                {passwordSaving ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
