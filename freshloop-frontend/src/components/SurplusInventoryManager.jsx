import React, { useCallback, useEffect, useMemo, useState } from "react";
import "./SurplusInventoryManager.css";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const formatINR = (value) => {
  const amount = Number(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
};

const normalizeItem = (item) => ({
  ...item,
  food_name: item.food_name ?? item.item ?? "",
  discounted_price: item.discounted_price ?? item.discount_price ?? 0,
  available_quantity: item.available_quantity ?? item.quantity_available ?? 0,
  expiry_time: item.expiry_time ?? item.expires_at ?? null,
});

const parseExpiryDate = (expiryTime) => {
  if (!expiryTime) return null;

  const value =
    typeof expiryTime === "string" &&
    !/(?:Z|[+-]\d{2}:\d{2})$/i.test(expiryTime)
      ? `${expiryTime}Z`
      : expiryTime;
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const toDateTimeLocal = (expiryTime) => {
  const date = parseExpiryDate(expiryTime);
  if (!date) return "";

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 16);
};

const getCountdown = (expiryTime) => {
  const expiryDate = parseExpiryDate(expiryTime);
  if (!expiryDate) {
    return { label: "No expiry", urgent: false, expired: false };
  }

  const diff = expiryDate.getTime() - Date.now();
  if (diff <= 0) {
    return { label: "Expired", urgent: true, expired: true };
  }

  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  if (hours === 0) {
    return {
      label: `${minutes}m left`,
      urgent: minutes <= 30,
      expired: false,
    };
  }

  return {
    label: `${hours}h ${minutes}m left`,
    urgent: hours < 1,
    expired: false,
  };
};

const getItemStatus = (item) => {
  const { expired } = getCountdown(item.expiry_time);
  if (expired) return { key: "expired", label: "Expired" };
  if (item.available_quantity <= 0) {
    return { key: "soldout", label: "Sold Out" };
  }
  if (item.is_paused) return { key: "paused", label: "Paused" };
  if (item.available_quantity <= 3) {
    return { key: "low", label: "Low Stock" };
  }
  return { key: "live", label: "Live" };
};

export default function SurplusInventoryManager({
  token,
  onOpenCreateDeal,
  refreshKey,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [tick, setTick] = useState(0);

  const authHeaders = useMemo(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  }), [token]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;

    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchInventory = useCallback(async (silent = false) => {
    if (!token) {
      if (!silent) setLoading(false);
      return;
    }

    if (!silent) setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/surplus/restaurant/me`,
        { headers: authHeaders }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load surplus inventory.");
      }

      if (!Array.isArray(data)) {
        throw new Error("The surplus inventory response was invalid.");
      }

      setItems(data.map(normalizeItem));
    } catch (error) {
      showToast(error.message || "Failed to load surplus inventory.", "error");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [authHeaders, showToast, token]);

  useEffect(() => {
    fetchInventory();
    const timer = window.setInterval(() => {
      setTick((tick) => tick + 1);
      fetchInventory(true);
    }, 60000);

    return () => window.clearInterval(timer);
  }, [fetchInventory, refreshKey]);

  const handleQuantityChange = async (item, newQuantity) => {
    const safeQuantity = Math.max(
      0,
      Math.trunc(Number(newQuantity) || 0)
    );
    setSavingId(item.id);
    setItems((previous) =>
      previous.map((current) =>
        current.id === item.id
          ? { ...current, available_quantity: safeQuantity }
          : current
      )
    );

    try {
      const response = await fetch(
        `${API_BASE}/surplus/${item.id}/quantity`,
        {
          method: "PATCH",
          headers: authHeaders,
          body: JSON.stringify({ available_quantity: safeQuantity }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update quantity.");
      }

      showToast(
        safeQuantity === 0
          ? `${item.food_name} marked Sold Out`
          : `Updated ${item.food_name} stock to ${safeQuantity}`
      );
    } catch (error) {
      await fetchInventory();
      showToast(error.message || "Could not update quantity.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const handleTogglePause = async (item) => {
    const nextPaused = !item.is_paused;
    setSavingId(item.id);
    setItems((previous) =>
      previous.map((current) =>
        current.id === item.id
          ? { ...current, is_paused: nextPaused }
          : current
      )
    );

    try {
      const response = await fetch(
        `${API_BASE}/surplus/${item.id}/pause`,
        {
          method: "PATCH",
          headers: authHeaders,
          body: JSON.stringify({ is_paused: nextPaused }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update listing status.");
      }

      showToast(
        nextPaused
          ? `${item.food_name} paused`
          : `${item.food_name} is now Live`
      );
    } catch (error) {
      await fetchInventory();
      showToast(error.message || "Could not update listing status.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingItem) return;

    setSavingId(editingItem.id);
    try {
      const expiryTime = editingItem.expiry_time
        ? new Date(editingItem.expiry_time).toISOString()
        : null;
      const response = await fetch(
        `${API_BASE}/surplus/${editingItem.id}`,
        {
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify({
            food_name: editingItem.food_name,
            original_price: Number(editingItem.original_price),
            available_quantity: Number(editingItem.available_quantity),
            expiry_time: expiryTime,
          }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to save listing changes.");
      }

      const updatedItem = normalizeItem(data);
      setItems((previous) =>
        previous.map((item) =>
          item.id === updatedItem.id ? updatedItem : item
        )
      );
      setEditingItem(null);
      showToast("Listing updated successfully.");
    } catch (error) {
      showToast(error.message || "Failed to save listing changes.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setSavingId(deleteTarget.id);
    try {
      const response = await fetch(
        `${API_BASE}/surplus/${deleteTarget.id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to delete listing.");
      }

      setItems((previous) =>
        previous.filter((item) => item.id !== deleteTarget.id)
      );
      showToast(`${deleteTarget.food_name} deleted.`);
      setDeleteTarget(null);
    } catch (error) {
      showToast(error.message || "Failed to delete listing.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const stats = useMemo(() => {
    let live = 0;
    let low = 0;
    let paused = 0;
    let soldout = 0;

    items.forEach((item) => {
      const status = getItemStatus(item).key;
      if (status === "live") {
        live += 1;
      } else if (status === "low") {
        live += 1;
        low += 1;
      } else if (status === "paused") {
        paused += 1;
      } else if (status === "soldout") {
        soldout += 1;
      }
    });

    return { total: items.length, live, low, paused, soldout };
  }, [items, tick]);

  const filteredItems = useMemo(
    () => items.filter((item) => {
      const status = getItemStatus(item).key;
      const matchesFilter =
        filter === "all" ||
        (filter === "live" && (status === "live" || status === "low")) ||
        status === filter;
      const matchesSearch = item.food_name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    }),
    [filter, items, search, tick]
  );

  return (
    <div className="nb-inv-wrap">
      {toast && (
        <div
          className={`nb-toast ${toast.type === "error" ? "is-error" : ""}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}

      <div className="nb-inv-header">
        <div>
          <h2 className="nb-inv-title">Surplus Inventory</h2>
          <p className="nb-inv-subtitle">
            Manage live quantities, discounts, expiry timers, and deal visibility.
          </p>
        </div>
        <div className="nb-inv-header-actions">
          <button
            type="button"
            className="nb-btn-ghost"
            onClick={fetchInventory}
            disabled={loading}
          >
            Refresh
          </button>
          <button
            type="button"
            className="nb-btn-gold"
            onClick={onOpenCreateDeal}
          >
            + New Deal
          </button>
        </div>
      </div>

      <div className="nb-inv-kpis">
        <div className="nb-kpi-card">
          <span className="nb-kpi-label">Live Listings</span>
          <span className="nb-kpi-value is-gold">{stats.live}</span>
        </div>
        <div className="nb-kpi-card">
          <span className="nb-kpi-label">Low Stock</span>
          <span className="nb-kpi-value is-amber">{stats.low}</span>
        </div>
        <div className="nb-kpi-card">
          <span className="nb-kpi-label">Paused</span>
          <span className="nb-kpi-value">{stats.paused}</span>
        </div>
        <div className="nb-kpi-card">
          <span className="nb-kpi-label">Sold Out</span>
          <span className="nb-kpi-value is-muted">{stats.soldout}</span>
        </div>
      </div>

      <div className="nb-inv-controls">
        <div className="nb-filter-pills">
          {["all", "live", "low", "paused", "soldout", "expired"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`nb-pill ${filter === tab ? "is-active" : ""}`}
              onClick={() => setFilter(tab)}
            >
              {tab === "soldout"
                ? "Sold Out"
                : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="nb-search-input"
          placeholder="Search dish name..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search surplus listings"
        />
      </div>

      {loading ? (
        <div className="nb-empty-state">Loading surplus inventory...</div>
      ) : filteredItems.length === 0 ? (
        <div className="nb-empty-state">
          <p>No surplus listings match this view.</p>
          <button
            type="button"
            className="nb-btn-gold"
            onClick={onOpenCreateDeal}
          >
            Create Your First Deal
          </button>
        </div>
      ) : (
        <div className="nb-inv-grid">
          {filteredItems.map((item) => {
            const status = getItemStatus(item);
            const countdown = getCountdown(item.expiry_time);
            const isBusy = savingId === item.id;

            return (
              <article
                key={item.id}
                className={`nb-item-card status-${status.key}`}
              >
                <div className="nb-card-top">
                  <span className={`nb-badge nb-badge-${status.key}`}>
                    {status.label}
                  </span>
                  <span
                    className={`nb-timer ${countdown.urgent ? "is-urgent" : ""}`}
                  >
                    {countdown.label}
                  </span>
                </div>

                <h3 className="nb-item-name">{item.food_name}</h3>

                <div className="nb-price-row">
                  <span className="nb-price-now">
                    {formatINR(item.discounted_price)}
                  </span>
                  <span className="nb-price-was">
                    {formatINR(item.original_price)}
                  </span>
                  <span className="nb-discount-tag">
                    -{Math.round(Number(item.discount_percentage) || 0)}%
                  </span>
                </div>

                <div className="nb-stock-bar">
                  <span className="nb-stock-label">Available Stock</span>
                  <div className="nb-stepper">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.food_name} stock`}
                      disabled={isBusy || item.available_quantity <= 0}
                      onClick={() =>
                        handleQuantityChange(
                          item,
                          item.available_quantity - 1
                        )
                      }
                    >
                      −
                    </button>
                    <span className="nb-stepper-val">
                      {item.available_quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.food_name} stock`}
                      disabled={isBusy}
                      onClick={() =>
                        handleQuantityChange(
                          item,
                          item.available_quantity + 1
                        )
                      }
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="nb-card-actions">
                  <button
                    type="button"
                    className="nb-act-btn"
                    disabled={isBusy}
                    onClick={() =>
                      setEditingItem({
                        ...item,
                        expiry_time: toDateTimeLocal(item.expiry_time),
                      })
                    }
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="nb-act-btn"
                    disabled={isBusy || status.key === "expired"}
                    onClick={() => handleTogglePause(item)}
                  >
                    {item.is_paused ? "Resume" : "Pause"}
                  </button>
                  <button
                    type="button"
                    className="nb-act-btn"
                    disabled={isBusy || item.available_quantity === 0}
                    onClick={() => handleQuantityChange(item, 0)}
                  >
                    Sold Out
                  </button>
                  <button
                    type="button"
                    className="nb-act-btn is-danger"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(item)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editingItem && (
        <div
          className="nb-modal-backdrop"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="nb-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="nb-edit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="nb-edit-title">Edit Surplus Listing</h3>
            <form onSubmit={handleSaveEdit} className="nb-form">
              <label>
                Food Item Name
                <input
                  type="text"
                  required
                  minLength="1"
                  value={editingItem.food_name}
                  onChange={(event) =>
                    setEditingItem({
                      ...editingItem,
                      food_name: event.target.value,
                    })
                  }
                />
              </label>

              <div className="nb-form-row">
                <label>
                  Original Price (₹)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={editingItem.original_price}
                    onChange={(event) =>
                      setEditingItem({
                        ...editingItem,
                        original_price: event.target.value,
                      })
                    }
                  />
                </label>
                <div className="nb-current-discount">
                  <span>Current Dynamic Discount</span>
                  <strong>
                    {Math.round(Number(editingItem.discount_percentage) || 0)}%
                  </strong>
                </div>
              </div>

              <div className="nb-preview-strip">
                <span>Estimated Live Deal Price</span>
                <strong>
                  {formatINR(
                    Number(editingItem.original_price || 0) *
                      (1 -
                        Number(editingItem.discount_percentage || 0) / 100)
                  )}
                </strong>
              </div>
              <p className="nb-dynamic-pricing-note">
                The discount updates automatically as the listing approaches
                expiry.
              </p>

              <div className="nb-form-row">
                <label>
                  Quantity
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={editingItem.available_quantity}
                    onChange={(event) =>
                      setEditingItem({
                        ...editingItem,
                        available_quantity: event.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Expiry Time
                  <input
                    type="datetime-local"
                    value={editingItem.expiry_time}
                    onChange={(event) =>
                      setEditingItem({
                        ...editingItem,
                        expiry_time: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="nb-modal-actions">
                <button
                  type="button"
                  className="nb-btn-ghost"
                  onClick={() => setEditingItem(null)}
                  disabled={savingId === editingItem.id}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nb-btn-gold"
                  disabled={savingId === editingItem.id}
                >
                  {savingId === editingItem.id ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="nb-modal-backdrop"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="nb-modal nb-modal-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="nb-delete-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="nb-delete-title">Delete Listing?</h3>
            <p className="nb-modal-text">
              Remove <strong>{deleteTarget.food_name}</strong> permanently
              from your surplus inventory?
            </p>
            <div className="nb-modal-actions">
              <button
                type="button"
                className="nb-btn-ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={savingId === deleteTarget.id}
              >
                Cancel
              </button>
              <button
                type="button"
                className="nb-btn-danger"
                onClick={handleConfirmDelete}
                disabled={savingId === deleteTarget.id}
              >
                {savingId === deleteTarget.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
