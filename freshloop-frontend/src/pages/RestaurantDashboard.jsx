import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getRestaurantToken,
  getRestaurantUser,
  clearRestaurantSession,
} from "../utils/session";
import SurplusInventoryManager from "../components/SurplusInventoryManager";
import RestaurantProfilePanel from "../components/RestaurantProfilePanel";
import NotificationsPanel from "../components/NotificationsPanel";
import SettingsPanel from "../components/SettingsPanel";
import InsightsPanel from "../components/InsightsPanel";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const HISTORY_PAGE_SIZE = 10;

export default function RestaurantDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() =>
    getRestaurantUser()
  );

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revenueAnalytics, setRevenueAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState("dashboard");
  const showOrderHistory = activeTab === "orders";
  const showSurplusInventory = activeTab === "surplus";
  const [surplusInventoryRefreshKey, setSurplusInventoryRefreshKey] = useState(0);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatus, setHistoryStatus] = useState("ALL");
  const [historySkip, setHistorySkip] = useState(0);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("date_desc");
  const [exportingOrders, setExportingOrders] = useState(false);
  const [exportError, setExportError] = useState("");
  const [historyStats, setHistoryStats] = useState({
    all: 0,
    pending: 0,
    preparing: 0,
    out_for_delivery: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [historyHasMore, setHistoryHasMore] = useState(false);

  const [orderActionError, setOrderActionError] = useState("");
  const [orderActionSuccess, setOrderActionSuccess] = useState("");

  const [showCreateDeal, setShowCreateDeal] = useState(false);
  const [creatingDeal, setCreatingDeal] = useState(false);
  const [dealError, setDealError] = useState("");
  const [dealSuccess, setDealSuccess] = useState("");

  const [dealForm, setDealForm] = useState({
    item: "",
    original_price: "",
    quantity_available: "1",
    expires_in_minutes: "",
  });

  const token = getRestaurantToken();

  const handleUnauthorized = useCallback(() => {
    clearRestaurantSession();
    navigate("/restaurant/login", { replace: true });
  }, [navigate]);

  const loadRevenueAnalytics = useCallback(async () => {
    if (!token) return;

    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const response = await fetch(
        `${API_URL}/restaurant/analytics/revenue`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        clearRestaurantSession();
        navigate("/restaurant/login", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load revenue analytics."
        );
      }

      setRevenueAnalytics(data);
    } catch (err) {
      console.error("Revenue analytics error:", err);
      setAnalyticsError(
        err.message || "Unable to load revenue analytics."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }, [token, navigate]);

  const restaurantName =
    user?.restaurant_name ||
    localStorage.getItem("restaurant_name") ||
    dashboard?.restaurant?.name ||
    "Your Restaurant";

  /* -------------------------------------------------------
     AUTHENTICATION
  ------------------------------------------------------- */

  useEffect(() => {
    if (!token) {
      navigate("/restaurant/login", { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    loadRevenueAnalytics();
  }, [loadRevenueAnalytics]);

  /* -------------------------------------------------------
     LOAD DASHBOARD
  ------------------------------------------------------- */

  const loadDashboard = async (silent = false) => {
    if (!token) return;

    if (!silent) {
      setLoading(true);
      setError("");
    }

    try {
      const response = await fetch(
        `${API_URL}/restaurant/dashboard`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        clearRestaurantSession();

        navigate("/restaurant/login", {
          replace: true,
        });

        return;
      }

      if (!response.ok) {
        throw new Error(
          "Unable to load restaurant dashboard."
        );
      }

      const data = await response.json();

      setDashboard(data);

      if (data.restaurant?.name) {
        const updatedUser = {
          ...(user || {}),
          restaurant_name: data.restaurant.name,
        };

        setUser(updatedUser);
        localStorage.setItem(
          "restaurant_user",
          JSON.stringify(updatedUser)
        );
        const legacyUser = localStorage.getItem("user");
        if (legacyUser) {
          try {
            const parsed = JSON.parse(legacyUser);
            if (
              parsed?.role === "restaurant" ||
              parsed?.restaurant_name
            ) {
              localStorage.removeItem("user");
            }
          } catch {
            localStorage.removeItem("user");
          }
        }
        localStorage.setItem(
          "restaurant_name",
          data.restaurant.name
        );
      }
    } catch (err) {
      console.error("Dashboard error:", err);
      if (!silent) {
        setError(
          err.message ||
          "Something went wrong while loading the dashboard."
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const loadOrderHistory = useCallback(async (
    skip = 0,
    searchValue = historySearch,
    statusValue = historyStatus,
    dateFromValue = dateFrom,
    dateToValue = dateTo,
    sortValue = sortBy,
  ) => {
    if (!token) return;

    setHistoryLoading(true);
    setHistoryError("");

    try {
      const params = new URLSearchParams({
        skip: String(skip),
        limit: String(HISTORY_PAGE_SIZE),
      });

      if (searchValue.trim()) {
        params.set("search", searchValue.trim());
      }

      if (statusValue !== "ALL") {
        params.set("status", statusValue);
      }
      if (dateFromValue) {
        params.set("date_from", dateFromValue);
      }
      if (dateToValue) {
        params.set("date_to", dateToValue);
      }
      params.set("sort_by", sortValue);

      const response = await fetch(
        `${API_URL}/restaurant/orders?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        clearRestaurantSession();
        navigate("/restaurant/login", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load order history."
        );
      }

      setHistoryOrders(data.orders || []);
      setHistoryTotal(data.total || 0);
      setHistorySkip(data.skip || 0);
      setHistoryHasMore(Boolean(data.has_more));
      setHistoryStats(
        data.status_counts || {
          all: 0,
          pending: 0,
          preparing: 0,
          out_for_delivery: 0,
          delivered: 0,
          cancelled: 0,
        }
      );
    } catch (err) {
      console.error("Order history error:", err);

      setHistoryError(
        err.message || "Unable to load order history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [
    token,
    navigate,
    historySearch,
    historyStatus,
    dateFrom,
    dateTo,
    sortBy,
  ]);

  const exportOrdersCSV = async () => {
    if (!token) {
      handleUnauthorized();
      return;
    }

    setExportingOrders(true);
    setExportError("");
    try {
      const exportedOrders = [];
      let skip = 0;
      let hasMore = true;

      while (hasMore) {
        const params = new URLSearchParams({
          skip: String(skip),
          limit: "100",
          sort_by: sortBy,
        });
        if (historySearch.trim()) {
          params.set("search", historySearch.trim());
        }
        if (historyStatus !== "ALL") {
          params.set("status", historyStatus);
        }
        if (dateFrom) {
          params.set("date_from", dateFrom);
        }
        if (dateTo) {
          params.set("date_to", dateTo);
        }

        const response = await fetch(
          `${API_URL}/restaurant/orders?${params.toString()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (response.status === 401) {
          handleUnauthorized();
          return;
        }

        const data = await response.json();
        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to export order history."
          );
        }

        exportedOrders.push(...(data.orders || []));
        hasMore = Boolean(data.has_more);
        if (hasMore && (!data.orders || data.orders.length === 0)) {
          throw new Error("Order export stopped before all pages were loaded.");
        }
        skip += (data.orders || []).length;
      }

      const csvCell = (value) =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;
      const safeTextCell = (value) => {
        const text = String(value ?? "");
        return csvCell(/^\s*[=+\-@]/.test(text) ? `'${text}` : text);
      };
      const headers = [
        "Order ID",
        "Date",
        "Customer",
        "Status",
        "Total (INR)",
      ];
      const rows = exportedOrders.map((order) => [
        csvCell(order.id),
        safeTextCell(
          order.created_at
            ? new Date(order.created_at).toLocaleString("en-IN")
            : ""
        ),
        safeTextCell(order.customer?.name || "Customer"),
        safeTextCell(order.status || ""),
        csvCell(Number(order.total_price) || 0),
      ]);
      const csv = [
        headers.map(csvCell).join(","),
        ...rows.map((row) => row.join(",")),
      ].join("\r\n");
      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `nightbite-orders-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (exportFailure) {
      console.error("Order export error:", exportFailure);
      setExportError(
        exportFailure.message || "Unable to export order history."
      );
    } finally {
      setExportingOrders(false);
    }
  };

  useEffect(() => {
    if (!showOrderHistory) return;

    const timeout = setTimeout(() => {
      loadOrderHistory(
        0,
        historySearch,
        historyStatus
      );
    }, 400);

    return () => clearTimeout(timeout);
  }, [
    historySearch,
    historyStatus,
    dateFrom,
    dateTo,
    sortBy,
    showOrderHistory,
    loadOrderHistory,
  ]);

  const updateOrderStatus = async (orderId, newStatus) => {
    if (!token) {
      navigate("/restaurant/login", { replace: true });
      return;
    }

    setUpdatingOrderId(orderId);
    setOrderActionError("");
    setOrderActionSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/restaurant/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to update order status."
        );
      }

      await loadDashboard(true);

      setOrderActionSuccess(
        `Order #${orderId} updated to ${newStatus.replaceAll("_", " ")}.`
      );
    } catch (err) {
      console.error("Order status update error:", err);

      setOrderActionError(
        err.message || "Unable to update order status."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const handleRestaurantTab = (event) => {
      const tab = event.detail?.tab;

      if (tab === "notifications" || tab === "profile") {
        setActiveTab(tab);
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      }
    };

    window.addEventListener(
      "nightbite:open-restaurant-tab",
      handleRestaurantTab
    );

    return () => {
      window.removeEventListener(
        "nightbite:open-restaurant-tab",
        handleRestaurantTab
      );
    };
  }, []);

  useEffect(() => {
    if (!token) return undefined;

    const loadUnreadNotificationCount = async () => {
      try {
        const response = await fetch(
          `${API_URL}/restaurant/notifications`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 401) {
          handleUnauthorized();
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load notification count.");
        }

        const data = await response.json();
        setNotificationUnreadCount(
          Number(data.unread_count) || 0
        );
      } catch (err) {
        console.error("Notification count error:", err);
      }
    };

    loadUnreadNotificationCount();

    const interval = setInterval(
      loadUnreadNotificationCount,
      15000
    );

    return () => clearInterval(interval);
  }, [token, handleUnauthorized]);

  // Automatically refresh dashboard data every 10 seconds.
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadDashboard(true);
      }
    }, 10000);

    return () => {
      clearInterval(refreshInterval);
    };
  }, []);

  /* -------------------------------------------------------
     LOGOUT
  ------------------------------------------------------- */

  const handleLogout = () => {
    clearRestaurantSession();

    navigate("/restaurant/login", {
      replace: true,
    });
  };

  /* -------------------------------------------------------
     CREATE DEAL FORM
  ------------------------------------------------------- */

  const handleDealChange = (event) => {
    const { name, value } = event.target;

    setDealForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setDealError("");
    setDealSuccess("");
  };

  const openCreateDeal = () => {
    setDealError("");
    setDealSuccess("");

    setDealForm({
      item: "",
      original_price: "",
      quantity_available: "1",
      expires_in_minutes: "",
    });

    setShowCreateDeal(true);
  };

  const closeCreateDeal = () => {
    if (creatingDeal) return;

    setShowCreateDeal(false);
    setDealError("");
    setDealSuccess("");
  };

  const handleCreateDeal = async (event) => {
    event.preventDefault();

    setDealError("");
    setDealSuccess("");

    const item = dealForm.item.trim();
    const originalPrice = Number(
      dealForm.original_price
    );
    const quantityAvailable = Number(
      dealForm.quantity_available
    );
    const expiresInMinutes = Number(
      dealForm.expires_in_minutes
    );

    /* Frontend validation */

    if (!item) {
      setDealError("Please enter the food item name.");
      return;
    }

    if (
      !Number.isFinite(originalPrice) ||
      originalPrice <= 0
    ) {
      setDealError(
        "Original price must be greater than ₹0."
      );
      return;
    }

    if (
      !Number.isInteger(quantityAvailable) ||
      quantityAvailable < 1
    ) {
      setDealError(
        "Quantity must be at least 1."
      );
      return;
    }

    if (
      !Number.isInteger(expiresInMinutes) ||
      expiresInMinutes <= 0
    ) {
      setDealError(
        "Expiry time must be greater than 0 minutes."
      );
      return;
    }

    if (!token) {
      setDealError(
        "Your restaurant session has expired. Please sign in again."
      );
      return;
    }

    setCreatingDeal(true);

    try {
      const response = await fetch(
        `${API_URL}/surplus`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            item,
            original_price: originalPrice,
            quantity_available: quantityAvailable,
            expires_in_minutes: expiresInMinutes,
          }),
        }
      );

      if (response.status === 401) {
        clearRestaurantSession();

        navigate("/restaurant/login", {
          replace: true,
        });

        return;
      }

      const data = await response.json();

      if (!response.ok) {
        let message =
          "Unable to create the surplus deal.";

        if (data?.detail) {
          if (Array.isArray(data.detail)) {
            message = data.detail
              .map((item) =>
                typeof item === "string"
                  ? item
                  : item?.msg || "Invalid value."
              )
              .join(", ");
          } else if (typeof data.detail === "string") {
            message = data.detail;
          }
        }

        throw new Error(message);
      }

      setDealSuccess(
        data?.message ||
          "Surplus deal created successfully."
      );
      setSurplusInventoryRefreshKey((key) => key + 1);

      setDealForm({
        item: "",
        original_price: "",
        quantity_available: "1",
        expires_in_minutes: "",
      });

      /*
        Give the restaurant owner a moment to see
        the success message before closing the form.
      */

      setTimeout(async () => {
        setShowCreateDeal(false);
        setDealSuccess("");
        await loadDashboard();
      }, 700);
    } catch (err) {
      console.error("Create surplus deal error:", err);

      setDealError(
        err.message ||
          "Something went wrong while creating the deal."
      );
    } finally {
      setCreatingDeal(false);
    }
  };

  /* -------------------------------------------------------
     DATA
  ------------------------------------------------------- */

  const stats = dashboard?.stats || {};

  const orders = dashboard?.orders || [];
  const filteredOrders = orders.filter((order) => {
    const matchesSearch = String(order.id)
      .toLowerCase()
      .includes(orderSearch.trim().toLowerCase());

    const status = String(order.status || "").toUpperCase();

    let matchesStatus = true;

    if (orderStatusFilter === "ACTIVE") {
      matchesStatus = !["DELIVERED", "CANCELLED"].includes(status);
    } else if (orderStatusFilter !== "ALL") {
      matchesStatus = status === orderStatusFilter;
    }

    return matchesSearch && matchesStatus;
  });
  const deals = dashboard?.deals || [];

  const activeDeals =
    stats.active_deals ?? deals.length ?? 0;

  const todayOrders =
    stats.today_orders ?? orders.length ?? 0;

  const pendingOrders =
    stats.pending_orders ?? 0;

  const todayEarnings =
    Number(stats.today_earnings || 0);

  const mealsRescued =
    stats.meals_rescued ?? 0;

  /* -------------------------------------------------------
     FORMATTERS
  ------------------------------------------------------- */

  const formatCurrency = (value) => {
    const number = Number(value);
    const safeNumber = Number.isFinite(number) ? number : 0;

    return `₹${safeNumber.toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatOrderStatus = (status) => {
    if (!status) return "PLACED";

    return String(status)
      .replaceAll("_", " ")
      .toUpperCase();
  };

  const printOrderReceipt = (order) => {
    const printWindow = window.open("", "_blank", "width=800,height=900");

    if (!printWindow) {
      alert("Please allow pop-ups to print the receipt.");
      return;
    }

    const escapeHTML = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]);

    const itemsHTML = (order.items || []).map((item) => `
      <tr>
        <td>${escapeHTML(item.item_name)}</td>
        <td>${escapeHTML(item.quantity)}</td>
        <td>₹${Number(item.unit_price || 0).toFixed(2)}</td>
        <td>₹${Number(item.subtotal || 0).toFixed(2)}</td>
      </tr>
    `).join("");

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>NightBite Order #${escapeHTML(order.id)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            max-width: 700px;
            margin: 40px auto;
            padding: 20px;
            color: #222;
          }

          h1 {
            text-align: center;
            letter-spacing: 3px;
          }

          .subtitle {
            text-align: center;
            color: #777;
          }

          hr {
            border: none;
            border-top: 1px dashed #aaa;
            margin: 20px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }

          th, td {
            padding: 12px 6px;
            border-bottom: 1px solid #ddd;
            text-align: left;
          }

          .amount {
            text-align: right;
          }

          .total {
            font-size: 20px;
            font-weight: bold;
          }

          .footer {
            text-align: center;
            margin-top: 35px;
            color: #777;
            font-size: 12px;
          }

          @media print {
            body {
              margin: 10px auto;
            }
          }
        </style>
      </head>

      <body>
        <h1>NIGHTBITE</h1>
        <p class="subtitle">Restaurant Order Receipt</p>

        <hr>

        <h3>Order #${escapeHTML(order.id)}</h3>
        <p>Date: ${escapeHTML(
          order.created_at
            ? new Date(order.created_at).toLocaleString("en-IN")
            : "Unavailable"
        )}</p>
        <p>Status: ${escapeHTML(formatOrderStatus(order.status))}</p>
        <p>Payment: ${escapeHTML(order.payment_method || "Unavailable")}</p>

        <hr>

        <h3>Customer Details</h3>
        <p>Name: ${escapeHTML(order.customer?.name || "Not available")}</p>
        <p>Email: ${escapeHTML(order.customer?.email || "Not available")}</p>
        <p>Mobile: ${escapeHTML(order.customer?.mobile || "Not available")}</p>
        <p>Address: ${escapeHTML(order.customer?.address || "Not available")}</p>

        <hr>

        <h3>Ordered Items</h3>

        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
          </tbody>
        </table>

        <hr>

        <div class="amount">
          <p>Subtotal: ₹${Number(order.subtotal || 0).toFixed(2)}</p>
          <p>Tax: ₹${Number(order.tax || 0).toFixed(2)}</p>
          <p>Delivery Fee: ₹${Number(order.delivery_fee || 0).toFixed(2)}</p>
          <p>Night Fee: ₹${Number(order.night_fee || 0).toFixed(2)}</p>
          <p class="total">
            Total: ₹${Number(order.total_price || 0).toFixed(2)}
          </p>
        </div>

        <hr>

        <div class="footer">
          <p>Thank you for using NightBite.</p>
          <p>Reducing food waste, one meal at a time.</p>
        </div>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  const getOrderProgress = (status) => {
    const progressMap = {
      PLACED: 1,
      PAID: 1,
      ACCEPTED: 2,
      PREPARING: 3,
      OUT_FOR_DELIVERY: 4,
      DELIVERED: 5,
    };

    return progressMap[status] || 0;
  };

  /* -------------------------------------------------------
     RENDER
  ------------------------------------------------------- */

  return (
    <div
      style={styles.page}
      className="nightbite-dashboard-page"
    >
      {/* ===================================================
          SIDEBAR
      =================================================== */}

      <aside
        style={styles.sidebar}
        className="nightbite-dashboard-sidebar"
      >
        <div style={styles.brand}>
          <div style={styles.brandName}>
            NIGHTBITE
          </div>

          <div style={styles.brandSub}>
            RESTAURANT PORTAL
          </div>
        </div>

        <nav
          style={styles.nav}
          className="nightbite-dashboard-nav"
        >
          <button
            type="button"
            style={{
              ...styles.navItem,
              ...(activeTab === "dashboard" ? styles.activeNavItem : {}),
            }}
            onClick={() => setActiveTab("dashboard")}
          >
            <span style={styles.navIcon}>
              ⌂
            </span>

            Dashboard
          </button>

          <button
            type="button"
            style={{
              ...styles.navItem,
              ...(activeTab === "surplus" ? styles.activeNavItem : {}),
            }}
            onClick={() => setActiveTab("surplus")}
          >
            <span style={styles.navIcon}>
              ◈
            </span>

            Surplus Deals
          </button>

          <button
            type="button"
            style={{
              ...styles.navItem,
              ...(activeTab === "orders" ? styles.activeNavItem : {}),
            }}
            onClick={() => {
              setActiveTab("orders");
              setHistorySearch("");
              setHistoryStatus("ALL");
              setHistorySkip(0);
            }}
          >
            <span style={styles.navIcon}>
              ▣
            </span>

            Orders
          </button>

          <button
            type="button"
            style={{
              ...styles.navItem,
              ...(activeTab === "insights" ? styles.activeNavItem : {}),
            }}
            onClick={() => setActiveTab("insights")}
          >
            <span style={styles.navIcon}>
              ◷
            </span>

            Insights
          </button>

          <button
            type="button"
            style={{
              ...styles.navItem,
              ...(activeTab === "profile" ? styles.activeNavItem : {}),
            }}
            onClick={() => setActiveTab("profile")}
          >
            <span style={styles.navIcon}>
              ◎
            </span>

            Restaurant Profile
          </button>
        </nav>

        <div
          style={styles.sidebarBottom}
          className="nightbite-dashboard-sidebar-bottom"
        >
          <button
            type="button"
            style={{
              ...styles.navItem,
              ...(activeTab === "settings" ? styles.activeNavItem : {}),
            }}
            onClick={() => setActiveTab("settings")}
          >
            <span style={styles.navIcon}>
              ⚙
            </span>

            Settings
          </button>

          <button
            type="button"
            style={styles.logoutButton}
            onClick={handleLogout}
          >
            <span style={styles.navIcon}>
              ↪
            </span>

            Logout
          </button>
        </div>
      </aside>

      {/* ===================================================
          MAIN CONTENT
      =================================================== */}

      <main
        style={styles.main}
        className="nightbite-dashboard-main"
      >
        {/* TOP BAR */}

        <header
          style={styles.topbar}
          className="nightbite-dashboard-topbar"
        >
          <div>
            <div style={styles.portalLabel}>
              RESTAURANT PORTAL
            </div>

            <h1 style={styles.restaurantTitle}>
              {restaurantName}
            </h1>
          </div>

          <div style={styles.topbarRight}>
            <button
              type="button"
              style={{
                ...styles.notificationButton,
                position: "relative",
              }}
              onClick={() => setActiveTab("notifications")}
              aria-label={
                notificationUnreadCount > 0
                  ? `Notifications, ${notificationUnreadCount} unread`
                  : "Notifications"
              }
            >
              ◌
              {notificationUnreadCount > 0 && (
                <span style={styles.notificationBadge}>
                  {notificationUnreadCount > 99 ? "99+" : notificationUnreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              style={styles.profileButton}
              onClick={() => setActiveTab("profile")}
              aria-label="Open restaurant profile"
            >
              <div style={styles.profileAvatar}>
                {restaurantName.charAt(0).toUpperCase()}
              </div>

              <div style={styles.profileInfo}>
                <span style={styles.profileName}>
                  {restaurantName}
                </span>

                <span style={styles.profileRole}>
                  Restaurant Profile
                </span>
              </div>

              <span style={styles.profileChevron}>›</span>
            </button>
          </div>
        </header>

        {showOrderHistory && (
          <section style={{ marginTop: "30px" }}>
            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2 style={styles.panelTitle}>
                    All Orders
                  </h2>

                  <p style={styles.panelSubtitle}>
                    Complete order history · {historyTotal} orders
                  </p>
                </div>

                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={() => loadOrderHistory(historySkip)}
                  disabled={historyLoading}
                >
                  Refresh
                </button>
              </div>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                gap: "12px",
                marginBottom: "22px",
              }}>
                {[
                  ["All Orders", historyStats.all, "ALL"],
                  ["Pending", historyStats.pending, "PENDING"],
                  ["Preparing", historyStats.preparing, "PREPARING_GROUP"],
                  ["Out for Delivery", historyStats.out_for_delivery, "OUT_FOR_DELIVERY"],
                  ["Delivered", historyStats.delivered, "DELIVERED"],
                  ["Cancelled", historyStats.cancelled, "CANCELLED"],
                ].map(([label, count, status]) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setHistoryStatus(status)}
                    style={{
                      background: historyStatus === status ? "#302819" : "#181818",
                      border: historyStatus === status
                        ? "1px solid #c6a15b"
                        : "1px solid #333",
                      borderRadius: "9px",
                      padding: "15px",
                      textAlign: "left",
                      cursor: "pointer",
                      color: "#eee",
                    }}
                  >
                    <div style={{
                      color: "#999",
                      fontSize: "11px",
                      marginBottom: "8px",
                    }}>
                      {label}
                    </div>

                    <strong style={{
                      color: "#d6b56d",
                      fontSize: "23px",
                    }}>
                      {count}
                    </strong>
                  </button>
                ))}
              </div>

              <div className="nb-p4-toolbar">
                <label>
                  <span className="sr-only">Orders from date</span>
                  <input
                    type="date"
                    className="nb-p4-input"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(event) => {
                      setDateFrom(event.target.value);
                      setHistorySkip(0);
                    }}
                    aria-label="Orders from date"
                  />
                </label>
                <label>
                  <span className="sr-only">Orders to date</span>
                  <input
                    type="date"
                    className="nb-p4-input"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(event) => {
                      setDateTo(event.target.value);
                      setHistorySkip(0);
                    }}
                    aria-label="Orders to date"
                  />
                </label>
                <label>
                  <span className="sr-only">Sort orders</span>
                  <select
                    className="nb-p4-select"
                    value={sortBy}
                    onChange={(event) => {
                      setSortBy(event.target.value);
                      setHistorySkip(0);
                    }}
                    aria-label="Sort orders"
                  >
                    <option value="date_desc">Newest First</option>
                    <option value="date_asc">Oldest First</option>
                    <option value="price_desc">Highest Price</option>
                    <option value="price_asc">Lowest Price</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="nb-p4-btn-gold"
                  onClick={exportOrdersCSV}
                  disabled={exportingOrders || historyLoading}
                >
                  {exportingOrders ? "Preparing CSV..." : "Export CSV"}
                </button>
              </div>

              {exportError && (
                <p role="alert" style={{ color: "#ff7777" }}>
                  {exportError}
                </p>
              )}

              <div className="restaurant-order-filters">
                <input
                  type="search"
                  placeholder="Search order ID..."
                  maxLength={30}
                  value={historySearch}
                  onChange={(event) => setHistorySearch(event.target.value)}
                />

                <select
                  value={historyStatus}
                  onChange={(event) => setHistoryStatus(event.target.value)}
                >
                  <option value="ALL">All Orders</option>
                  <option value="PENDING">Pending</option>
                  <option value="PREPARING_GROUP">Preparing</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              {historyError && (
                <p role="alert" style={{ color: "#ff7777" }}>
                  {historyError}
                </p>
              )}

              {historyLoading ? (
                <div style={styles.loadingState}>
                  Loading order history...
                </div>
              ) : (
                <>
                  <div style={styles.orderList}>
                    {historyOrders.map((order) => (
                      <div key={order.id} style={styles.orderRow}>
                        <div style={{ flex: 1 }}>
                          <strong style={styles.orderId}>
                            Order #{order.id}
                          </strong>

                          <div style={styles.orderStatus}>
                            {formatOrderStatus(order.status)}
                          </div>

                          <div style={styles.orderItems}>
                            {order.items.map((item) => (
                              <div key={item.id} style={styles.orderItem}>
                                {item.item_name} × {item.quantity}
                              </div>
                            ))}
                          </div>

                          <div style={{
                            color: "#666",
                            fontSize: "9px",
                            marginTop: "8px",
                          }}>
                            {order.created_at
                              ? new Date(order.created_at).toLocaleString("en-IN")
                              : "Date unavailable"}
                          </div>
                        </div>

                        <div style={{ textAlign: "right" }}>
                          <div style={styles.orderAmount}>
                            {formatCurrency(order.total_price)}
                          </div>

                          <div style={{
                            color: "#777",
                            fontSize: "9px",
                            marginTop: "5px",
                          }}>
                            {order.payment_method}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            style={{
                              marginTop: "12px",
                              padding: "8px 14px",
                              background: "transparent",
                              border: "1px solid #c6a15b",
                              borderRadius: "6px",
                              color: "#c6a15b",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontWeight: 600,
                            }}
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}

                    {historyOrders.length === 0 && (
                      <div style={styles.emptyState}>
                        <h3 style={styles.emptyTitle}>
                          No matching orders
                        </h3>
                        <p style={styles.emptyText}>
                          Try changing your search or status filter.
                        </p>
                      </div>
                    )}
                  </div>

                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: "20px",
                  }}>
                    <span style={{ color: "#777", fontSize: "10px" }}>
                      Showing {historyTotal === 0 ? 0 : historySkip + 1}
                      {" - "}
                      {Math.min(historySkip + historyOrders.length, historyTotal)}
                      {" of "}
                      {historyTotal}
                    </span>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        style={styles.secondaryButton}
                        disabled={historySkip === 0 || historyLoading}
                        onClick={() =>
                          loadOrderHistory(
                            Math.max(0, historySkip - HISTORY_PAGE_SIZE)
                          )
                        }
                      >
                        Previous
                      </button>

                      <button
                        type="button"
                        style={styles.secondaryButton}
                        disabled={!historyHasMore || historyLoading}
                        onClick={() =>
                          loadOrderHistory(historySkip + HISTORY_PAGE_SIZE)
                        }
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* ERROR */}

        {error && (
          <div style={styles.errorBanner}>
            <span>{error}</span>

            <button
              type="button"
              style={styles.retryButton}
              onClick={loadDashboard}
            >
              Retry
            </button>
          </div>
        )}

        {showSurplusInventory && (
          <SurplusInventoryManager
            token={token}
            onOpenCreateDeal={openCreateDeal}
            refreshKey={surplusInventoryRefreshKey}
          />
        )}

        {activeTab === "profile" && (
          <RestaurantProfilePanel
            token={token}
            onUnauthorized={handleUnauthorized}
            onProfileUpdated={setUser}
          />
        )}

        {activeTab === "notifications" && (
          <NotificationsPanel
            token={token}
            onUnauthorized={handleUnauthorized}
            onUnreadCountChange={setNotificationUnreadCount}
          />
        )}

        {activeTab === "settings" && (
          <SettingsPanel
            token={token}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeTab === "insights" && (
          <InsightsPanel
            token={token}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeTab === "dashboard" && (
          <>
        {/* REVENUE ANALYTICS */}

        <section style={{ marginTop: "25px" }}>
          <div style={styles.panel}>
            <div style={styles.panelHeader}>
              <div>
                <h2 style={styles.panelTitle}>
                  Revenue Analytics
                </h2>

                <p style={styles.panelSubtitle}>
                  Your restaurant's financial performance
                </p>
              </div>

              <button
                type="button"
                style={styles.secondaryButton}
                onClick={loadRevenueAnalytics}
                disabled={analyticsLoading}
              >
                Refresh
              </button>
            </div>

            {analyticsError && (
              <p role="alert" style={{ color: "#ff7777" }}>
                {analyticsError}
              </p>
            )}

            {analyticsLoading && !revenueAnalytics ? (
              <div style={styles.loadingState}>
                Loading revenue analytics...
              </div>
            ) : revenueAnalytics && (
              <>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "14px",
                }}>
                  {[
                    ["Total Collections (Gross)", revenueAnalytics.total_revenue],
                    ["Today's Revenue", revenueAnalytics.today_revenue],
                    ["Last 7 Days", revenueAnalytics.week_revenue],
                    ["This Month", revenueAnalytics.month_revenue],
                    ["Successful Orders", revenueAnalytics.total_paid_orders],
                    ["Average Order Value", revenueAnalytics.average_order_value],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      style={{
                        background: "#181818",
                        border: "1px solid #333",
                        borderRadius: "10px",
                        padding: "18px",
                      }}
                    >
                      <p style={{
                        color: "#999",
                        fontSize: "11px",
                        margin: "0 0 12px",
                      }}>
                        {label}
                      </p>

                      <strong style={{
                        color: "#d6b56d",
                        fontSize: "23px",
                      }}>
                        {label === "Successful Orders"
                          ? (Number.isFinite(Number(value))
                            ? Number(value)
                            : 0
                          ).toLocaleString("en-IN")
                          : formatCurrency(value)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div style={{
                  marginTop: "22px",
                  padding: "18px",
                  background: "#181818",
                  border: "1px solid #333",
                  borderRadius: "10px",
                }}>
                  <h3 style={{
                    color: "#d6b56d",
                    fontSize: "14px",
                    marginTop: 0,
                  }}>
                    Seven-Day Revenue Trend
                  </h3>

                  <div style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "12px",
                    height: "190px",
                    paddingTop: "15px",
                  }}>
                    {revenueAnalytics.trend.map((day) => {
                      const maximum = Math.max(
                        ...revenueAnalytics.trend.map(
                          (entry) => entry.revenue
                        ),
                        1
                      );

                      const height = Math.max(
                        (day.revenue / maximum) * 130,
                        day.revenue > 0 ? 8 : 3
                      );

                      return (
                        <div
                          key={day.date}
                          style={{
                            flex: 1,
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "flex-end",
                            alignItems: "center",
                            gap: "7px",
                          }}
                          title={`₹${day.revenue} · ${day.orders} orders`}
                        >
                          <span style={{
                            color: "#aaa",
                            fontSize: "9px",
                          }}>
                            {day.revenue > 0
                              ? `₹${Math.round(day.revenue)}`
                              : "₹0"}
                          </span>

                          <div style={{
                            width: "65%",
                            maxWidth: "55px",
                            height: `${height}px`,
                            background: "linear-gradient(180deg, #d6b56d, #80612c)",
                            borderRadius: "5px 5px 0 0",
                          }} />

                          <span style={{
                            color: "#888",
                            fontSize: "9px",
                          }}>
                            {new Date(
                              `${day.date}T00:00:00`
                            ).toLocaleDateString("en-IN", {
                              weekday: "short",
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p style={{
                  color: "#777",
                  fontSize: "10px",
                  marginTop: "14px",
                }}>
                  Based on successfully paid orders. COD revenue is
                  counted after delivery.
                </p>
              </>
            )}
          </div>
        </section>

        {/* WELCOME */}

        <section
          style={styles.welcomeSection}
          className="nightbite-welcome"
        >
          <div>
            <h2 style={styles.welcomeTitle}>
              Good evening, {restaurantName}
            </h2>

            <p style={styles.welcomeText}>
              Here's what's happening with your
              restaurant today.
            </p>
          </div>

          <button
            type="button"
            style={styles.primaryButton}
            className="nightbite-primary-button"
            onClick={openCreateDeal}
          >
            <span style={styles.plus}>
              +
            </span>

            Create Surplus Deal
          </button>
        </section>

        {/* =================================================
            STAT CARDS
        ================================================= */}

        <section
          style={styles.statsGrid}
          className="nightbite-stats-grid"
        >
          <StatCard
            label="Active Deals"
            value={
              loading ? "—" : activeDeals
            }
            icon="◈"
            description="Currently available"
          />

          <StatCard
            label="Today's Orders"
            value={
              loading ? "—" : todayOrders
            }
            icon="▣"
            description="Orders received today"
          />

          <StatCard
            label="Pending Orders"
            value={
              loading ? "—" : pendingOrders
            }
            icon="◷"
            description="Need your attention"
          />

          <StatCard
            label="Today's Earnings"
            value={
              loading
                ? "—"
                : formatCurrency(todayEarnings)
            }
            icon="₹"
            description="Today's revenue"
          />
        </section>

        {/* =================================================
            MAIN GRID
        ================================================= */}

        <section
          style={styles.contentGrid}
          className="nightbite-content-grid"
        >
          {/* ORDERS */}

          <div style={styles.panel}>
            {orderActionError && (
              <p role="alert" style={{ color: "#ff7777" }}>
                {orderActionError}
              </p>
            )}

            {orderActionSuccess && (
              <p role="status" style={{ color: "#d7b967" }}>
                {orderActionSuccess}
              </p>
            )}

            <div style={styles.panelHeader}>
              <div>
                <h3 style={styles.panelTitle}>
                  Today's Orders
                </h3>

                <p style={styles.panelSubtitle}>
                  Recent activity from your
                  customers
                </p>
              </div>

              <div className="restaurant-order-filters">
                <input
                  type="search"
                  placeholder="Search order ID..."
                  value={orderSearch}
                  onChange={(event) => setOrderSearch(event.target.value)}
                />

                <select
                  value={orderStatusFilter}
                  onChange={(event) => setOrderStatusFilter(event.target.value)}
                >
                  <option value="ALL">All Orders</option>
                  <option value="ACTIVE">Active Orders</option>
                  <option value="PLACED">Placed</option>
                  <option value="PAID">Paid</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="PREPARING">Preparing</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <button
                type="button"
                style={styles.textButton}
                onClick={() => {
                  setActiveTab("orders");
                  setHistorySearch("");
                  setHistoryStatus("ALL");
                  setHistorySkip(0);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                View All
              </button>
            </div>

            {loading ? (
              <div style={styles.loadingState}>
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>
                  ▣
                </div>

                <h4 style={styles.emptyTitle}>
                  No orders yet
                </h4>

                <p style={styles.emptyText}>
                  Orders placed by customers
                  will appear here.
                </p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div style={styles.emptyState}>
                <h4 style={styles.emptyTitle}>
                  No matching orders
                </h4>

                <p style={styles.emptyText}>
                  Try changing your search or status filter.
                </p>
              </div>
            ) : (
              <div style={styles.orderList}>
                {filteredOrders
                  .slice(0, 5)
                  .map((order) => (
                    <div
                      key={order.id}
                      style={styles.orderRow}
                    >
                      <div>
                        <div
                          style={styles.orderId}
                        >
                          Order #
                          {order.id}
                        </div>

                        <div
                          style={
                            styles.orderStatus
                          }
                        >
                          {formatOrderStatus(
                            order.status
                          )}
                        </div>

                        {order.status === "CANCELLED" ? (
                          <div
                            style={{
                              marginTop: "8px",
                              color: "#E4877F",
                              fontSize: "9px",
                            }}
                          >
                            Order Cancelled
                          </div>
                        ) : (
                          <div
                            style={{
                              marginTop: "9px",
                              width: "150px",
                              height: "4px",
                              borderRadius: "10px",
                              background: "#292929",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${(getOrderProgress(order.status) / 5) * 100}%`,
                                height: "100%",
                                borderRadius: "10px",
                                background: "#C9A96E",
                                transition: "width 0.3s ease",
                              }}
                            />
                          </div>
                        )}

                        <div style={styles.orderItems}>
                          {(order.items || []).map((item) => (
                            <div key={item.id} style={styles.orderItem}>
                              <span>{item.item_name}</span>

                              <span>
                                × {item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div
                        style={
                          styles.orderAmount
                        }
                      >
                        {formatCurrency(
                          order.total_price
                        )}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        {order.status === "PLACED" ||
                        order.status === "PAID" ? (
                          <button
                            type="button"
                            style={styles.orderActionButton}
                            disabled={updatingOrderId === order.id}
                            onClick={() =>
                              updateOrderStatus(order.id, "ACCEPTED")
                            }
                          >
                            {updatingOrderId === order.id
                              ? "Updating..."
                              : "Accept"}
                          </button>
                        ) : null}

                        {order.status === "ACCEPTED" && (
                          <button
                            type="button"
                            style={styles.orderActionButton}
                            disabled={updatingOrderId === order.id}
                            onClick={() =>
                              updateOrderStatus(order.id, "PREPARING")
                            }
                          >
                            {updatingOrderId === order.id
                              ? "Updating..."
                              : "Start Preparing"}
                          </button>
                        )}

                        {order.status === "PREPARING" && (
                          <button
                            type="button"
                            style={styles.orderActionButton}
                            disabled={updatingOrderId === order.id}
                            onClick={() =>
                              updateOrderStatus(order.id, "OUT_FOR_DELIVERY")
                            }
                          >
                            {updatingOrderId === order.id
                              ? "Updating..."
                              : "Dispatch"}
                          </button>
                        )}

                        {order.status === "OUT_FOR_DELIVERY" && (
                          <button
                            type="button"
                            style={styles.orderActionButton}
                            disabled={updatingOrderId === order.id}
                            onClick={() =>
                              updateOrderStatus(order.id, "DELIVERED")
                            }
                          >
                            {updatingOrderId === order.id
                              ? "Updating..."
                              : "Mark Delivered"}
                          </button>
                        )}

                        {[
                          "PLACED",
                          "PAID",
                          "ACCEPTED",
                          "PREPARING",
                        ].includes(order.status) && (
                          <button
                            type="button"
                            style={styles.orderCancelButton}
                            disabled={updatingOrderId === order.id}
                            onClick={() => {
                              if (window.confirm(`Cancel order #${order.id}?`)) {
                                updateOrderStatus(order.id, "CANCELLED");
                              }
                            }}
                          >
                            {updatingOrderId === order.id
                              ? "Updating..."
                              : "Cancel"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* SURPLUS DEALS */}

          <div style={styles.panel}>
            <div style={styles.panelHeader}>
              <div>
                <h3 style={styles.panelTitle}>
                  Active Surplus Deals
                </h3>

                <p style={styles.panelSubtitle}>
                  Food currently available
                  on NightBite
                </p>
              </div>

              <button
                type="button"
                style={styles.textButton}
                onClick={openCreateDeal}
              >
                Add Deal
              </button>
            </div>

            {loading ? (
              <div style={styles.loadingState}>
                Loading deals...
              </div>
            ) : deals.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>
                  ◈
                </div>

                <h4 style={styles.emptyTitle}>
                  No active deals
                </h4>

                <p style={styles.emptyText}>
                  Create your first surplus
                  deal to make food available
                  to nearby customers.
                </p>

                <button
                  type="button"
                  style={
                    styles.secondaryButton
                  }
                  onClick={openCreateDeal}
                >
                  + Create Deal
                </button>
              </div>
            ) : (
              <div style={styles.dealList}>
                {deals
                  .slice(0, 5)
                  .map((deal) => (
                    <div
                      key={deal.id}
                      style={styles.dealRow}
                    >
                      <div>
                        <div
                          style={styles.dealName}
                        >
                          {deal.item}
                        </div>

                        <div
                          style={
                            styles.dealMeta
                          }
                        >
                          Qty:{" "}
                          {deal.quantity_available ??
                            0}
                        </div>
                      </div>

                      <div
                        style={
                          styles.dealPrice
                        }
                      >
                        {formatCurrency(
                          deal.discount_price ??
                            deal.original_price
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>

        {/* =================================================
            NIGHTBITE IMPACT
        ================================================= */}

        <section
          style={styles.impactPanel}
          className="nightbite-impact-panel"
        >
          <div style={styles.impactContent}>
            <div style={styles.impactIcon}>
              ✦
            </div>

            <div>
              <div style={styles.impactLabel}>
                NIGHTBITE IMPACT
              </div>

              <h3 style={styles.impactTitle}>
                Turn surplus into something
                valuable.
              </h3>

              <p style={styles.impactText}>
                Your surplus food helps reduce
                waste while giving nearby
                customers access to affordable
                meals.
              </p>
            </div>
          </div>

          <div
            style={styles.impactMetric}
            className="nightbite-impact-metric"
          >
            <span style={styles.impactNumber}>
              {loading ? "—" : mealsRescued}
            </span>

            <span
              style={styles.impactMetricLabel}
            >
              Meals rescued
            </span>
          </div>
        </section>
          </>
        )}
      </main>

      {/* ===================================================
          CREATE SURPLUS DEAL MODAL
      =================================================== */}

      {showCreateDeal && (
        <div
          style={styles.modalOverlay}
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !creatingDeal
            ) {
              closeCreateDeal();
            }
          }}
        >
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div>
                <div style={styles.modalEyebrow}>
                  SURPLUS MANAGEMENT
                </div>

                <h2 style={styles.modalTitle}>
                  Create Surplus Deal
                </h2>

                <p style={styles.modalSubtitle}>
                  Make your excess food available
                  to nearby NightBite customers.
                </p>
              </div>

              <button
                type="button"
                style={styles.closeButton}
                onClick={closeCreateDeal}
                disabled={creatingDeal}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleCreateDeal}
              style={styles.form}
            >
              {/* ITEM */}

              <div style={styles.field}>
                <label style={styles.label}>
                  Food Item
                </label>

                <input
                  type="text"
                  name="item"
                  value={dealForm.item}
                  onChange={handleDealChange}
                  placeholder="e.g. Paneer Biryani"
                  style={styles.input}
                  disabled={creatingDeal}
                  autoFocus
                />
              </div>

              {/* PRICE */}

<div style={styles.formGrid}>
  <div style={styles.field}>
    <label style={styles.label}>
      Original Price
    </label>

    <div style={styles.inputWithPrefix}>
      <span style={styles.inputPrefix}>
        ₹
      </span>

      <input
        type="number"
        name="original_price"
        value={dealForm.original_price}
        onChange={handleDealChange}
        placeholder="299"
        min="0.01"
        step="0.01"
        style={styles.prefixInput}
        disabled={creatingDeal}
      />
    </div>
  </div>
</div>



              {/* QUANTITY + EXPIRY */}

              <div style={styles.formGrid}>
                <div style={styles.field}>
                  <label style={styles.label}>
                    Quantity Available
                  </label>

                  <input
                    type="number"
                    name="quantity_available"
                    value={
                      dealForm.quantity_available
                    }
                    onChange={handleDealChange}
                    min="1"
                    step="1"
                    style={styles.input}
                    disabled={creatingDeal}
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>
                    Expires In
                  </label>

                  <div
                    style={
                      styles.inputWithSuffix
                    }
                  >
                    <input
                      type="number"
                      name="expires_in_minutes"
                      value={
                        dealForm.expires_in_minutes
                      }
                      onChange={handleDealChange}
                      placeholder="60"
                      min="1"
                      step="1"
                      style={
                        styles.suffixInput
                      }
                      disabled={creatingDeal}
                    />

                    <span
                      style={
                        styles.inputSuffixText
                      }
                    >
                      min
                    </span>
                  </div>
                </div>
              </div>

              {/* NIGHTBITE PRICING */}

              <div style={styles.preview}>
                <div style={styles.previewLabel}>
                  NIGHTBITE PRICING
                </div>

                <div style={styles.previewContent}>
                  <div>
                    <div style={styles.previewItem}>
                      {dealForm.item.trim() ||
                        "Your food item"}
                    </div>

                    <div style={styles.previewMeta}>
                      {dealForm.quantity_available || 0}{" "}
                      available · expires in{" "}
                      {dealForm.expires_in_minutes || "—"}{" "}
                      min
                    </div>
                  </div>

                  <div style={styles.previewPrice}>
                    Dynamic
                  </div>
                </div>

                <div style={styles.pricingExplanation}>
                  NightBite automatically increases the discount
                  as the item gets closer to expiry.
                </div>
              </div>

              {/* ERROR */}

              {dealError && (
                <div style={styles.formError}>
                  {dealError}
                </div>
              )}

              {/* SUCCESS */}

              {dealSuccess && (
                <div
                  style={styles.formSuccess}
                >
                  {dealSuccess}
                </div>
              )}

              {/* ACTIONS */}

              <div style={styles.formActions}>
                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={closeCreateDeal}
                  disabled={creatingDeal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={styles.submitButton}
                  disabled={creatingDeal}
                >
                  {creatingDeal
                    ? "Creating..."
                    : "Create Deal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            overflowY: "auto",
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "650px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#111",
              border: "1px solid #9b814d",
              borderRadius: "14px",
              padding: "24px",
              color: "#eee",
            }}
          >
            {/* HEADER */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "22px",
            }}>
              <div>
                <h2 style={{ margin: 0, color: "#d6b56d" }}>
                  Order #{selectedOrder.id}
                </h2>
                <div style={{
                  display: "flex",
                  gap: "8px",
                  marginTop: "10px",
                }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(String(selectedOrder.id));
                    }}
                    style={detailActionButtonStyle}
                  >
                    Copy Order ID
                  </button>

                  <button
                    type="button"
                    onClick={() => printOrderReceipt(selectedOrder)}
                    style={detailActionButtonStyle}
                  >
                    Print Order
                  </button>
                </div>
                <p style={{ color: "#888", fontSize: "12px" }}>
                  {selectedOrder.created_at
                    ? new Date(selectedOrder.created_at).toLocaleString("en-IN")
                    : "Date unavailable"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                style={{
                  background: "transparent",
                  border: "1px solid #555",
                  color: "#fff",
                  borderRadius: "6px",
                  padding: "7px 12px",
                  cursor: "pointer",
                }}
              >
                Close ×
              </button>
            </div>

            {/* ORDER STATUS TIMELINE */}
            <div style={detailSectionStyle}>
              <h3 style={detailHeadingStyle}>Order Journey</h3>

              {selectedOrder.status === "CANCELLED" ? (
                <div style={{
                  padding: "14px",
                  background: "#351919",
                  borderRadius: "8px",
                  color: "#ff7777",
                  fontWeight: 600,
                }}>
                  ✕ This order was cancelled.
                </div>
              ) : (
                <>
                  {[
                    "PLACED",
                    "ACCEPTED",
                    "PREPARING",
                    "OUT_FOR_DELIVERY",
                    "DELIVERED",
                  ].map((step, index) => {
                    const statusOrder = {
                      PLACED: 0,
                      PAID: 0,
                      ACCEPTED: 1,
                      PREPARING: 2,
                      OUT_FOR_DELIVERY: 3,
                      DELIVERED: 4,
                    };

                    const currentStep =
                      statusOrder[selectedOrder.status] ?? -1;

                    const completed = index <= currentStep;
                    const current = index === currentStep;

                    return (
                      <div
                        key={step}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "14px",
                          padding: "10px 0",
                        }}
                      >
                        <div style={{
                          width: "25px",
                          height: "25px",
                          minWidth: "25px",
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: completed ? "#c6a15b" : "#333",
                          color: completed ? "#111" : "#888",
                          fontWeight: 700,
                          fontSize: "12px",
                        }}>
                          {completed ? "✓" : index + 1}
                        </div>

                        <span style={{
                          color: current
                            ? "#d6b56d"
                            : completed
                              ? "#eee"
                              : "#777",
                          fontWeight: current ? 700 : 400,
                        }}>
                          {formatOrderStatus(step)}
                          {current ? " (Current)" : ""}
                        </span>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {/* CUSTOMER */}
            <div style={detailSectionStyle}>
              <h3 style={detailHeadingStyle}>Customer Information</h3>

              <p>Name: {selectedOrder.customer?.name || "Not available"}</p>
              <p>Email: {selectedOrder.customer?.email || "Not available"}</p>
              <p>Mobile: {selectedOrder.customer?.mobile || "Not available"}</p>
              <p>Address: {selectedOrder.customer?.address || "Not available"}</p>
            </div>

            {/* ITEMS */}
            <div style={detailSectionStyle}>
              <h3 style={detailHeadingStyle}>Ordered Items</h3>

              {selectedOrder.items?.length > 0 ? (
                selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "12px 0",
                      borderBottom: "1px solid #292929",
                    }}
                  >
                    <div>
                      <strong>{item.item_name}</strong>
                      <p style={{ color: "#888", fontSize: "12px" }}>
                        {item.quantity} × {formatCurrency(item.unit_price)}
                      </p>
                    </div>

                    <strong>
                      {formatCurrency(item.subtotal)}
                    </strong>
                  </div>
                ))
              ) : (
                <p style={{ color: "#888" }}>No item details available.</p>
              )}
            </div>

            {/* PAYMENT */}
            <div style={detailSectionStyle}>
              <h3 style={detailHeadingStyle}>Payment Information</h3>

              <p>
                Payment Method: {selectedOrder.payment_method || "Not available"}
              </p>

              <div style={{
                borderTop: "1px solid #333",
                paddingTop: "12px",
                marginTop: "12px",
              }}>
                {[
                  ["Subtotal", selectedOrder.subtotal],
                  ["Tax", selectedOrder.tax],
                  ["Delivery Fee", selectedOrder.delivery_fee],
                  ["Night Fee", selectedOrder.night_fee],
                ].map(([label, amount]) => (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      margin: "9px 0",
                      color: "#aaa",
                    }}
                  >
                    <span>{label}</span>
                    <span>{formatCurrency(amount ?? 0)}</span>
                  </div>
                ))}

                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid #555",
                  paddingTop: "14px",
                  marginTop: "14px",
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#d6b56d",
                }}>
                  <span>Total</span>
                  <span>{formatCurrency(selectedOrder.total_price)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  label,
  value,
  icon,
  description,
}) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statTop}>
        <span style={styles.statLabel}>
          {label}
        </span>

        <span style={styles.statIcon}>
          {icon}
        </span>
      </div>

      <div style={styles.statValue}>
        {value}
      </div>

      <div style={styles.statDescription}>
        {description}
      </div>
    </div>
  );
}


/* =========================================================
   STYLES
========================================================= */

const styles = {
  page: {
    minHeight: "100vh",
    paddingTop: "68px",
    boxSizing: "border-box",
    background: "#080808",
    color: "#F2F2F2",
    display: "flex",
    fontFamily:
      "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  /* SIDEBAR */

  sidebar: {
    width: "245px",
    minHeight: "calc(100vh - 68px)",
    background: "#0D0D0D",
    borderRight: "1px solid #242424",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    padding: "28px 18px",
    flexShrink: 0,
  },

  brand: {
    padding: "0 10px 30px",
  },

  brandName: {
    color: "#E8E8E8",
    fontSize: "20px",
    fontWeight: "700",
    letterSpacing: "3px",
  },

  brandSub: {
    marginTop: "5px",
    color: "#C9A96E",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: "600",
  },

  nav: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },

  navItem: {
    width: "100%",
    border: "none",
    borderRadius: "8px",
    background: "transparent",
    color: "#777777",
    padding: "11px 12px",
    display: "flex",
    alignItems: "center",
    gap: "11px",
    fontSize: "11px",
    textAlign: "left",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },

  activeNavItem: {
    background: "#171511",
    color: "#C9A96E",
    border: "1px solid #30291D",
  },

  navIcon: {
    width: "18px",
    textAlign: "center",
    fontSize: "15px",
  },

  sidebarBottom: {
    marginTop: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },

  logoutButton: {
    width: "100%",
    border: "1px solid #2A2220",
    borderRadius: "8px",
    background: "#110E0D",
    color: "#8B6B61",
    padding: "11px 12px",
    display: "flex",
    alignItems: "center",
    gap: "11px",
    fontSize: "11px",
    textAlign: "left",
    cursor: "pointer",
  },

  /* MAIN */

  main: {
    flex: 1,
    minWidth: 0,
    padding: "30px",
    boxSizing: "border-box",
    overflow: "hidden",
  },

  topbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
    paddingBottom: "25px",
    borderBottom: "1px solid #1D1D1D",
  },

  portalLabel: {
    color: "#696969",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: "700",
  },

  restaurantTitle: {
    margin: "5px 0 0",
    color: "#E5E5E5",
    fontSize: "22px",
    fontWeight: "500",
  },

  topbarRight: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },

  notificationButton: {
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    border: "1px solid #292929",
    background: "#111111",
    color: "#9A9A9A",
    fontSize: "18px",
    cursor: "pointer",
  },

  notificationBadge: {
    position: "absolute",
    top: "-5px",
    right: "-6px",
    minWidth: "15px",
    height: "15px",
    padding: "0 3px",
    borderRadius: "10px",
    background: "#c64646",
    color: "#fff",
    fontSize: "8px",
    lineHeight: "15px",
    textAlign: "center",
  },

  profileButton: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    padding: "5px 10px",
    border: "1px solid transparent",
    borderRadius: "9px",
    background: "transparent",
    cursor: "pointer",
    textAlign: "left",
    transition: "all 0.2s ease",
  },

  profileChevron: {
    color: "#C9A96E",
    fontSize: "18px",
    marginLeft: "4px",
  },

  profileAvatar: {
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    background: "#191713",
    border: "1px solid #403523",
    color: "#C9A96E",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "13px",
    fontWeight: "600",
  },

  profileInfo: {
    display: "flex",
    flexDirection: "column",
  },

  profileName: {
    color: "#BDBDBD",
    fontSize: "10px",
    fontWeight: "500",
  },

  profileRole: {
    marginTop: "2px",
    color: "#5E5E5E",
    fontSize: "8px",
  },

  /* ERROR */

  errorBanner: {
    marginTop: "15px",
    padding: "12px 14px",
    borderRadius: "9px",
    border: "1px solid #402525",
    background: "#180F0F",
    color: "#C88989",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    fontSize: "11px",
  },

  retryButton: {
    border: "1px solid #544033",
    borderRadius: "6px",
    background: "#1A1510",
    color: "#C9A96E",
    padding: "6px 10px",
    fontSize: "10px",
    cursor: "pointer",
  },

  /* WELCOME */

  welcomeSection: {
    padding: "30px 0 25px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
  },

  welcomeTitle: {
    margin: 0,
    color: "#E2E2E2",
    fontSize: "21px",
    fontWeight: "500",
  },

  welcomeText: {
    margin: "7px 0 0",
    color: "#666666",
    fontSize: "11px",
  },

  primaryButton: {
    border: "1px solid #B2945A",
    borderRadius: "8px",
    background: "#C9A96E",
    color: "#0A0A0A",
    padding: "11px 16px",
    fontSize: "11px",
    fontWeight: "700",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "7px",
    boxShadow:
      "0 5px 25px rgba(201,169,110,0.12)",
  },

  plus: {
    fontSize: "16px",
    lineHeight: 1,
  },

  /* STATS */

  statsGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(4, minmax(0, 1fr))",
    gap: "12px",
  },

  statCard: {
    minWidth: 0,
    padding: "17px",
    borderRadius: "10px",
    background: "#101010",
    border: "1px solid #242424",
  },

  statTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
  },

  statLabel: {
    color: "#777777",
    fontSize: "9px",
    letterSpacing: "0.4px",
  },

  statIcon: {
    color: "#8A8A8A",
    fontSize: "14px",
  },

  statValue: {
    marginTop: "13px",
    color: "#E0E0E0",
    fontSize: "23px",
    fontWeight: "500",
  },

  statDescription: {
    marginTop: "4px",
    color: "#4F4F4F",
    fontSize: "8px",
  },

  /* CONTENT */

  contentGrid: {
    marginTop: "15px",
    display: "grid",
    gridTemplateColumns:
      "repeat(2, minmax(0, 1fr))",
    gap: "15px",
  },

  panel: {
    minWidth: 0,
    minHeight: "280px",
    padding: "20px",
    background: "#101010",
    border: "1px solid #242424",
    borderRadius: "12px",
    boxSizing: "border-box",
  },

  panelHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "15px",
  },

  panelTitle: {
    margin: 0,
    color: "#D0D0D0",
    fontSize: "13px",
    fontWeight: "500",
  },

  panelSubtitle: {
    margin: "5px 0 0",
    color: "#565656",
    fontSize: "9px",
  },

  textButton: {
    border: "none",
    background: "transparent",
    color: "#C9A96E",
    padding: "2px",
    fontSize: "9px",
    cursor: "pointer",
  },

  emptyState: {
    minHeight: "190px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },

  emptyIcon: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    background: "#161616",
    border: "1px solid #303030",
    color: "#6E6E6E",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
    marginBottom: "14px",
  },

  emptyTitle: {
    margin: 0,
    color: "#BEBEBE",
    fontSize: "13px",
    fontWeight: "500",
  },

  emptyText: {
    maxWidth: "280px",
    margin: "7px 0 16px",
    color: "#5F5F5F",
    fontSize: "11px",
    lineHeight: "1.6",
  },

  loadingState: {
    minHeight: "190px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#666666",
    fontSize: "11px",
  },

  secondaryButton: {
    border: "1px solid #4A3D28",
    borderRadius: "8px",
    background: "#17130D",
    color: "#C9A96E",
    padding: "9px 14px",
    fontSize: "11px",
    fontWeight: "600",
    cursor: "pointer",
  },

  /* ORDERS */

  orderList: {
    marginTop: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  orderRow: {
    padding: "11px 12px",
    borderRadius: "8px",
    border: "1px solid #202020",
    background: "#0C0C0C",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
  },

  orderId: {
    color: "#C0C0C0",
    fontSize: "10px",
  },

  orderStatus: {
    marginTop: "4px",
    color: "#777777",
    fontSize: "8px",
    letterSpacing: "0.5px",
  },

  orderItems: {
    marginTop: "9px",
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },

  orderItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "#C9A96E",
    fontSize: "10px",
  },

  orderAmount: {
    color: "#C9A96E",
    fontSize: "11px",
    fontWeight: "600",
  },

  orderActionButton: {
    border: "1px solid #5B4A2D",
    borderRadius: "6px",
    background: "#17130D",
    color: "#C9A96E",
    padding: "6px 9px",
    fontSize: "9px",
    fontWeight: "600",
    cursor: "pointer",
  },

  orderCancelButton: {
    border: "1px solid #5A3030",
    borderRadius: "6px",
    background: "#190F0F",
    color: "#E4877F",
    padding: "6px 9px",
    fontSize: "9px",
    fontWeight: "600",
    cursor: "pointer",
  },

  /* DEALS */

  dealList: {
    marginTop: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  dealRow: {
    padding: "11px 12px",
    borderRadius: "8px",
    border: "1px solid #202020",
    background: "#0C0C0C",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
  },

  dealName: {
    color: "#C9C9C9",
    fontSize: "10px",
  },

  dealMeta: {
    marginTop: "4px",
    color: "#666666",
    fontSize: "8px",
  },

  dealPrice: {
    color: "#C9A96E",
    fontSize: "11px",
    fontWeight: "600",
  },

  /* IMPACT */

  impactPanel: {
    marginTop: "15px",
    padding: "22px",
    background: "#10100E",
    border: "1px solid #30291D",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "25px",
  },

  impactContent: {
    display: "flex",
    alignItems: "flex-start",
    gap: "16px",
    minWidth: 0,
  },

  impactIcon: {
    width: "40px",
    height: "40px",
    flexShrink: 0,
    borderRadius: "50%",
    background: "#1B1812",
    border: "1px solid #403523",
    color: "#C9A96E",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  impactLabel: {
    color: "#C9A96E",
    fontSize: "9px",
    letterSpacing: "2px",
    fontWeight: "700",
  },

  impactTitle: {
    margin: "6px 0 0",
    color: "#D8D8D8",
    fontSize: "15px",
    fontWeight: "500",
  },

  impactText: {
    margin: "5px 0 0",
    maxWidth: "650px",
    color: "#666666",
    fontSize: "11px",
    lineHeight: "1.6",
  },

  impactMetric: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    flexShrink: 0,
  },

  impactNumber: {
    color: "#C9A96E",
    fontSize: "25px",
    fontWeight: "500",
  },

  impactMetricLabel: {
    marginTop: "3px",
    color: "#666666",
    fontSize: "9px",
  },

  /* =======================================================
     CREATE DEAL MODAL
  ======================================================= */

  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    background:
      "rgba(0,0,0,0.78)",
    backdropFilter: "blur(8px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    boxSizing: "border-box",
  },

  modal: {
    width: "100%",
    maxWidth: "570px",
    maxHeight: "92vh",
    overflowY: "auto",
    background: "#0D0D0D",
    border: "1px solid #30291D",
    borderRadius: "16px",
    boxShadow:
      "0 30px 100px rgba(0,0,0,0.8)",
    padding: "25px",
    boxSizing: "border-box",
  },

  modalHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "20px",
    paddingBottom: "20px",
    borderBottom: "1px solid #222222",
  },

  modalEyebrow: {
    color: "#C9A96E",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: "700",
  },

  modalTitle: {
    margin: "7px 0 0",
    color: "#E6E6E6",
    fontSize: "22px",
    fontWeight: "500",
  },

  modalSubtitle: {
    margin: "7px 0 0",
    maxWidth: "420px",
    color: "#666666",
    fontSize: "10px",
    lineHeight: "1.6",
  },

  closeButton: {
    width: "32px",
    height: "32px",
    flexShrink: 0,
    borderRadius: "50%",
    border: "1px solid #292929",
    background: "#151515",
    color: "#888888",
    fontSize: "20px",
    lineHeight: 1,
    cursor: "pointer",
  },

  form: {
    paddingTop: "20px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
  },

  label: {
    color: "#9A9A9A",
    fontSize: "9px",
    letterSpacing: "0.5px",
    fontWeight: "600",
  },

  input: {
    width: "100%",
    height: "42px",
    boxSizing: "border-box",
    borderRadius: "8px",
    border: "1px solid #2A2A2A",
    background: "#080808",
    color: "#E5E5E5",
    padding: "0 12px",
    outline: "none",
    fontSize: "11px",
  },

  formGrid: {
    marginTop: "15px",
    display: "grid",
    gridTemplateColumns:
      "repeat(2, minmax(0, 1fr))",
    gap: "12px",
  },

  inputWithPrefix: {
    height: "42px",
    display: "flex",
    alignItems: "center",
    borderRadius: "8px",
    border: "1px solid #2A2A2A",
    background: "#080808",
    overflow: "hidden",
  },

  inputPrefix: {
    paddingLeft: "12px",
    color: "#C9A96E",
    fontSize: "11px",
  },

  prefixInput: {
    width: "100%",
    height: "100%",
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#E5E5E5",
    padding: "0 10px 0 6px",
    fontSize: "11px",
  },

  inputWithSuffix: {
    height: "42px",
    display: "flex",
    alignItems: "center",
    borderRadius: "8px",
    border: "1px solid #2A2A2A",
    background: "#080808",
    overflow: "hidden",
  },

  suffixInput: {
    width: "100%",
    height: "100%",
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#E5E5E5",
    padding: "0 8px 0 12px",
    fontSize: "11px",
  },

  inputSuffix: {
    paddingRight: "12px",
    color: "#C9A96E",
    fontSize: "11px",
  },

  inputSuffixText: {
    paddingRight: "12px",
    color: "#666666",
    fontSize: "10px",
  },

  preview: {
    marginTop: "20px",
    padding: "15px",
    borderRadius: "10px",
    background: "#12110E",
    border: "1px solid #30291D",
  },

  previewLabel: {
    color: "#75613C",
    fontSize: "8px",
    letterSpacing: "1.5px",
    fontWeight: "700",
  },

  previewContent: {
    marginTop: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
  },

  previewItem: {
    color: "#D0D0D0",
    fontSize: "12px",
    fontWeight: "500",
  },

  previewMeta: {
    marginTop: "4px",
    color: "#666666",
    fontSize: "9px",
  },

  previewPrice: {
    color: "#C9A96E",
    fontSize: "18px",
    fontWeight: "600",
  },

  pricingExplanation: {
    marginTop: "10px",
    color: "#666666",
    fontSize: "9px",
    lineHeight: "1.5",
  },

  formError: {
    marginTop: "15px",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #402525",
    background: "#180F0F",
    color: "#C88989",
    fontSize: "10px",
    lineHeight: "1.5",
  },

  formSuccess: {
    marginTop: "15px",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #403523",
    background: "#17130D",
    color: "#C9A96E",
    fontSize: "10px",
    lineHeight: "1.5",
  },

  formActions: {
    marginTop: "20px",
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
  },

  cancelButton: {
    border: "1px solid #2D2D2D",
    borderRadius: "8px",
    background: "#111111",
    color: "#888888",
    padding: "10px 17px",
    fontSize: "10px",
    cursor: "pointer",
  },

  submitButton: {
    border: "1px solid #B2945A",
    borderRadius: "8px",
    background: "#C9A96E",
    color: "#080808",
    padding: "10px 19px",
    fontSize: "10px",
    fontWeight: "700",
    cursor: "pointer",
    minWidth: "110px",
  },

  /* =======================================================
     RESPONSIVE
  ======================================================= */
};


/* =========================================================
   RESPONSIVE CSS
========================================================= */

const responsiveStyle = document.createElement("style");

responsiveStyle.innerHTML = `
  .restaurant-order-filters {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 16px 0;
  }

  .restaurant-order-filters input,
  .restaurant-order-filters select {
    min-height: 40px;
    padding: 9px 12px;
    border: 1px solid rgba(201,169,110,.3);
    border-radius: 8px;
    background: #151515;
    color: #eee;
    outline: none;
  }

  .restaurant-order-filters input {
    flex: 1;
    min-width: 150px;
  }

  .restaurant-order-filters select {
    cursor: pointer;
  }

  .restaurant-order-filters input:focus,
  .restaurant-order-filters select:focus {
    border-color: #c9a96e;
  }

  @media (max-width: 1050px) {
    .nightbite-dashboard-sidebar {
      width: 210px !important;
    }

    .nightbite-dashboard-main {
      padding: 25px !important;
    }
  }

  @media (max-width: 850px) {
    .nightbite-dashboard-page {
      flex-direction: column !important;
    }

    .nightbite-dashboard-sidebar {
      width: 100% !important;
      min-height: auto !important;
      border-right: none !important;
      border-bottom: 1px solid #242424 !important;
      padding: 18px !important;
    }

    .nightbite-dashboard-nav {
      flex-direction: row !important;
      overflow-x: auto !important;
      padding-top: 15px !important;
    }

    .nightbite-dashboard-sidebar-bottom {
      display: none !important;
    }

    .nightbite-dashboard-main {
      padding: 22px !important;
    }

    .nightbite-stats-grid {
      grid-template-columns:
        repeat(2, minmax(0, 1fr)) !important;
    }

    .nightbite-content-grid {
      grid-template-columns: 1fr !important;
    }
  }

  @media (max-width: 600px) {
    .restaurant-order-filters {
      flex-direction: column;
    }

    .restaurant-order-filters input,
    .restaurant-order-filters select {
      width: 100%;
      box-sizing: border-box;
    }

    .nightbite-dashboard-main {
      padding: 18px !important;
    }

    .nightbite-dashboard-topbar {
      align-items: flex-start !important;
    }

    .nightbite-profile-info {
      display: none !important;
    }

    .nightbite-welcome {
      flex-direction: column !important;
      align-items: flex-start !important;
    }

    .nightbite-primary-button {
      width: 100% !important;
      justify-content: center !important;
    }

    .nightbite-stats-grid {
      grid-template-columns: 1fr !important;
    }

    .nightbite-impact-panel {
      flex-direction: column !important;
      align-items: flex-start !important;
    }

    .nightbite-impact-metric {
      align-items: flex-start !important;
    }
  }

  @media (max-width: 520px) {
    .nightbite-dashboard-main {
      padding: 14px !important;
    }

    .nightbite-form-grid {
      grid-template-columns: 1fr !important;
    }
  }
`;

if (!document.head.querySelector(
  "[data-nightbite-dashboard-style]"
)) {
  responsiveStyle.setAttribute(
    "data-nightbite-dashboard-style",
    "true"
  );

  document.head.appendChild(responsiveStyle);
}

const detailSectionStyle = {
  background: "#181818",
  border: "1px solid #292929",
  borderRadius: "9px",
  padding: "16px",
  marginBottom: "16px",
  fontSize: "13px",
  lineHeight: 1.6,
};

const detailHeadingStyle = {
  color: "#d6b56d",
  fontSize: "14px",
  marginTop: 0,
  marginBottom: "12px",
};

const detailActionButtonStyle = {
  background: "transparent",
  border: "1px solid #c6a15b",
  borderRadius: "6px",
  color: "#c6a15b",
  padding: "7px 10px",
  cursor: "pointer",
  fontSize: "11px",
};