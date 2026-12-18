import React, { useCallback, useEffect, useState } from "react";
import "./Phase3Panels.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function getErrorMessage(data, fallback) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((item) => item.msg).filter(Boolean).join(", ");
  }
  return fallback;
}

function formatNotificationDate(value) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return date.toLocaleString("en-IN");
}

export default function NotificationsPanel({
  token,
  onUnauthorized,
  onUnreadCountChange,
}) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const updateUnreadCount = useCallback((count) => {
    setUnreadCount(count);
    onUnreadCountChange(count);
  }, [onUnreadCountChange]);

  const loadNotifications = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/restaurant/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to load notifications."));
      }

      setNotifications(data.items || []);
      updateUnreadCount(Number(data.unread_count) || 0);
    } catch (loadError) {
      setError(loadError.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, token, updateUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const toggleRead = async (notification) => {
    const nextIsRead = !notification.is_read;
    const previousNotifications = notifications;
    const previousUnreadCount = unreadCount;
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id
          ? { ...item, is_read: nextIsRead }
          : item
      )
    );
    updateUnreadCount(
      Math.max(0, unreadCount + (nextIsRead ? -1 : 1))
    );
    setUpdating(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/restaurant/notifications/${notification.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ is_read: nextIsRead }),
        }
      );
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to update notification."));
      }
    } catch (updateError) {
      setNotifications(previousNotifications);
      updateUnreadCount(previousUnreadCount);
      setError(updateError.message || "Unable to update notification.");
    } finally {
      setUpdating(false);
    }
  };

  const markAllRead = async () => {
    const previousNotifications = notifications;
    const previousUnreadCount = unreadCount;
    setNotifications((current) =>
      current.map((item) => ({ ...item, is_read: true }))
    );
    updateUnreadCount(0);
    setUpdating(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/restaurant/notifications/read-all`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(data, "Unable to mark notifications as read."));
      }
      updateUnreadCount(Number(data.unread_count) || 0);
    } catch (updateError) {
      setNotifications(previousNotifications);
      updateUnreadCount(previousUnreadCount);
      setError(updateError.message || "Unable to mark notifications as read.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <section className="phase3-panel" aria-labelledby="notifications-title">
      <header className="phase3-panel-header">
        <div>
          <h2 id="notifications-title">Notifications</h2>
          <p>
            {unreadCount} unread
          </p>
        </div>
        <div className="phase3-header-actions">
          <button
            type="button"
            className="phase3-button phase3-button-muted"
            onClick={loadNotifications}
            disabled={loading || updating}
          >
            Refresh
          </button>
          <button
            type="button"
            className="phase3-button phase3-button-muted"
            onClick={markAllRead}
            disabled={loading || updating || unreadCount === 0}
          >
            Mark all read
          </button>
        </div>
      </header>

      {error && <p className="phase3-message phase3-error" role="alert">{error}</p>}

      {loading ? (
        <div className="phase3-loading">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="phase3-empty">You're all caught up. No notifications yet.</div>
      ) : (
        <div className="phase3-notification-list">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`phase3-notification${notification.is_read ? "" : " is-unread"}`}
            >
              <div className="phase3-notification-content">
                <div className="phase3-notification-heading">
                  <strong>{notification.title}</strong>
                  <span className="phase3-notification-type">
                    {String(notification.type || "").replace(/_/g, " ")}
                  </span>
                </div>
                <p>{notification.message}</p>
                <time dateTime={notification.created_at}>
                  {formatNotificationDate(notification.created_at)}
                </time>
              </div>
              <button
                type="button"
                className="phase3-text-button"
                onClick={() => toggleRead(notification)}
                disabled={updating}
              >
                {notification.is_read ? "Mark unread" : "Mark read"}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
