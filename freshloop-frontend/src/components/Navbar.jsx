import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AddressManager from "./AddressManager";
import {
  getCustomerToken,
  getCustomerUser,
  getRestaurantUser,
  clearCustomerSession,
} from "../utils/session";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const GOLD = "#d8bb77";
const GOLD_DIM = "rgba(216, 187, 119, 0.14)";
const GOLD_BORDER = "rgba(216, 187, 119, 0.28)";

function readUser() {
  return getCustomerUser();
}

function getAuthToken() {
  const stored = getCustomerToken() || "";
  return stored.replace(/^Bearer\s+/i, "").trim();
}

async function readApiResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {
      detail: text || "The server returned an unreadable response.",
    };
  }
}

const Icons = {
  Moon: () => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke={GOLD}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  ),

  Search: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),

  Close: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  ),

  ChevronDown: ({ rotated }) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        transition: "transform 0.2s ease",
        transform: rotated ? "rotate(180deg)" : "rotate(0deg)",
      }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),

  Utensils: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke={GOLD}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </svg>
  ),

  Store: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke={GOLD}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
      <path d="M2 7h20" />
    </svg>
  ),

  Logout: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(readUser);

  const [search, setSearch] = useState("");
  const [deals, setDeals] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [restaurantUnreadCount, setRestaurantUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState("profile");
  const [focusedField, setFocusedField] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const emptyProfile = {
    name: "",
    email: "",
    mobile: "",
    address: "",
  };

  const [form, setForm] = useState(emptyProfile);
  const [savedForm, setSavedForm] = useState(emptyProfile);

  useEffect(() => {
    if (!profileOpen) return;

    let cancelled = false;

    const loadCustomerProfile = async () => {
      const token = getAuthToken();

      if (!token) return;

      setProfileLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/customer/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readApiResponse(response);

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to load customer profile."
          );
        }

        if (cancelled) return;

        const profile = {
          name: data.name || "",
          email: data.email || "",
          mobile: data.mobile || "",
          address: data.address || "",
        };

        setForm(profile);
        setSavedForm(profile);

        const updatedUser = {
          ...(readUser() || {}),
          ...profile,
          role: "customer",
        };

        localStorage.setItem(
          "customer_user",
          JSON.stringify(updatedUser)
        );

        setUser(updatedUser);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load profile.");
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    };

    loadCustomerProfile();

    return () => {
      cancelled = true;
    };
  }, [profileOpen]);

  const [profileLoading, setProfileLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const searchRef = useRef(null);
  const profileRef = useRef(null);

  const isLandingPage = location.pathname === "/";
  const isCustomerDeals = location.pathname === "/restaurants";
  const isCustomer = Boolean(getCustomerToken());
  const isRestaurantDashboard =
    location.pathname === "/restaurant/dashboard";
  const restaurantUser = getRestaurantUser();
  const restaurantName =
    restaurantUser?.name ||
    restaurantUser?.restaurant_name ||
    localStorage.getItem("restaurant_name") ||
    "Restaurant";

  useEffect(() => {
    const handleUnreadCount = (event) => {
      setRestaurantUnreadCount(
        Number(event.detail?.count) || 0
      );
    };

    window.addEventListener(
      "nightbite:restaurant-unread-count",
      handleUnreadCount
    );

    return () => {
      window.removeEventListener(
        "nightbite:restaurant-unread-count",
        handleUnreadCount
      );
    };
  }, []);

  useEffect(() => {
    const syncUser = () => {
      const token = getCustomerToken();

      setUser(token ? readUser() : null);
      setProfileOpen(false);
    };

    syncUser();
    window.addEventListener("storage", syncUser);
    window.addEventListener("focus", syncUser);
    window.addEventListener("pageshow", syncUser);
    window.addEventListener("popstate", syncUser);

    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("focus", syncUser);
      window.removeEventListener("pageshow", syncUser);
      window.removeEventListener("popstate", syncUser);
    };
  }, [location.pathname]);

  useEffect(() => {
    setSearch("");
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
        setSearchFocused(false);
      }

      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setSearchFocused(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const loadDeals = async () => {
    setSearchLoading(true);

    try {
      const response = await fetch(`${API_URL}/surplus/public`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load deals.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid marketplace response.");
      }

      setDeals(data);
    } catch (err) {
      console.error("Search deals loading error:", err);
      setError(err.message || "Unable to load deals.");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchFocus = () => {
    setSearchOpen(true);
    setSearchFocused(true);
    setError("");
    loadDeals();
  };

  const query = search.trim().toLowerCase();

  const matchingFoods = deals.filter((item) =>
    String(item.item || "").toLowerCase().includes(query)
  );

  const restaurants = [
    ...new Map(
      deals.map((item) => [
        item.restaurant_id,
        {
          id: item.restaurant_id,
          name: item.restaurant_name || "Restaurant",
        },
      ])
    ).values(),
  ];

  const matchingRestaurants = restaurants.filter((restaurant) =>
    restaurant.name.toLowerCase().includes(query)
  );

  const scrollToResult = (type, id) => {
    setSearchOpen(false);
    setSearchFocused(false);

    if (type === "food") {
      navigate(`/food/${id}`);
      return;
    }

    navigate("/restaurants", {
      state: { scrollToRestaurantId: id },
    });
  };

  const beginProfileEdit = () => {
    setSavedForm({ ...form });
    setIsEditing(true);
    setMessage("");
    setError("");
  };

  const cancelProfileEdit = () => {
    setForm({ ...savedForm });
    setIsEditing(false);
    setFocusedField(null);
    setError("");
    setMessage("");
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    if (!isEditing || saving) return;

    const token = getAuthToken();

    if (!token) {
      setError("Your session is missing. Please sign in again.");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/customer/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          mobile: form.mobile.trim(),
          address: form.address.trim(),
        }),
      });

      const data = await readApiResponse(response);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please sign out and sign in again."
          );
        }

        throw new Error(data.detail || "Unable to update profile.");
      }

      const updatedProfile = {
        name: data.name || "",
        email: data.email || "",
        mobile: data.mobile || "",
        address: data.address || "",
      };

      const updatedUser = {
        ...readUser(),
        ...updatedProfile,
        role: data.role || "customer",
      };

      localStorage.setItem(
        "customer_user",
        JSON.stringify(updatedUser)
      );
      localStorage.setItem("name", updatedProfile.name);
      localStorage.setItem("address", updatedProfile.address);
      localStorage.setItem("mobile", updatedProfile.mobile);

      setUser(updatedUser);
      setForm(updatedProfile);
      setSavedForm(updatedProfile);
      setIsEditing(false);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    clearCustomerSession();

    setUser(null);
    setProfileOpen(false);

    window.location.replace("/");
  };

  const displayName = form.name || user?.name || "My Account";
  const displayEmail = form.email || user?.email || "";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <>
      <style>{`
        .nb-nav-link:hover {
          color: #f5f2ea !important;
          background: rgba(255, 255, 255, 0.04) !important;
        }

        .nb-signin-btn:hover {
          background: rgba(216, 187, 119, 0.16) !important;
          border-color: ${GOLD} !important;
        }

        .nb-profile-btn:hover {
          background: #1a1917 !important;
          border-color: rgba(216, 187, 119, 0.5) !important;
        }

        .nb-profile-popup {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .nb-profile-popup::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }

        .nb-result-row:hover {
          background: rgba(216, 187, 119, 0.08) !important;
        }

        .nb-save-btn:hover:not(:disabled) {
          filter: brightness(1.06);
          transform: translateY(-1px);
        }

        .nb-logout-btn:hover {
          background: rgba(220, 68, 68, 0.18) !important;
          border-color: rgba(248, 113, 113, 0.5) !important;
        }

        @keyframes nbDropdownIn {
          from {
            opacity: 0;
            transform: translateY(-6px) scale(0.98);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      <header style={styles.navbar}>
        <button
          type="button"
          style={styles.logo}
          onClick={() => {
            if (isCustomer) {
              navigate("/restaurants", { replace: true });
            } else {
              navigate("/", { replace: true });
            }
          }}
        >
          <span style={styles.logoBadge}>
            <Icons.Moon />
          </span>

          <span style={styles.logoText}>
            NIGHT<span style={{ color: GOLD }}>BITE</span>
          </span>
        </button>

        {isCustomer && isCustomerDeals && (
          <div ref={searchRef} style={styles.searchWrapper}>
            <div
              style={{
                ...styles.searchBox,
                borderColor: searchFocused
                  ? GOLD
                  : "rgba(255, 255, 255, 0.12)",
                background: searchFocused
                  ? "rgba(24, 23, 20, 0.95)"
                  : "rgba(255, 255, 255, 0.035)",
                boxShadow: searchFocused
                  ? "0 0 0 3px rgba(216, 187, 119, 0.12)"
                  : "none",
              }}
            >
              <span
                style={{
                  ...styles.searchIcon,
                  color: searchFocused ? GOLD : "#7c7972",
                }}
              >
                <Icons.Search />
              </span>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={handleSearchFocus}
                placeholder="Search dishes or restaurants..."
                style={styles.searchInput}
                aria-label="Search food or restaurants"
              />

              {search && (
                <button
                  type="button"
                  style={styles.clearButton}
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <Icons.Close />
                </button>
              )}
            </div>

            {searchOpen && (
              <div style={styles.searchPopup}>
                {!query ? (
                  <p style={styles.popupHint}>
                    Type a dish name or restaurant to browse tonight's surplus
                    deals.
                  </p>
                ) : searchLoading ? (
                  <p style={styles.popupHint}>Searching active deals...</p>
                ) : (
                  <>
                    {matchingFoods.length > 0 && (
                      <div style={styles.resultGroup}>
                        <p style={styles.sectionLabel}>DISHES</p>

                        {matchingFoods.map((item) => (
                          <button
                            type="button"
                            key={item.id}
                            className="nb-result-row"
                            style={styles.result}
                            onClick={() => scrollToResult("food", item.id)}
                          >
                            <span style={styles.resultIconBox}>
                              <Icons.Utensils />
                            </span>

                            <span style={styles.resultText}>
                              <span style={styles.resultTitle}>
                                {item.item}
                              </span>

                              <span style={styles.resultSub}>
                                {item.restaurant_name || "Restaurant"}
                              </span>
                            </span>

                            <span style={styles.resultPrice}>
                              ₹
                              {Number(item.discounted_price || 0).toFixed(2)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {matchingRestaurants.length > 0 && (
                      <div style={styles.resultGroup}>
                        <p style={styles.sectionLabel}>RESTAURANTS</p>

                        {matchingRestaurants.map((restaurant) => (
                          <button
                            type="button"
                            key={restaurant.id}
                            className="nb-result-row"
                            style={styles.result}
                            onClick={() =>
                              scrollToResult("restaurant", restaurant.id)
                            }
                          >
                            <span style={styles.resultIconBox}>
                              <Icons.Store />
                            </span>

                            <span style={styles.resultText}>
                              <span style={styles.resultTitle}>
                                {restaurant.name}
                              </span>

                              <span style={styles.resultSub}>
                                View available surplus menu
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {!matchingFoods.length &&
                      !matchingRestaurants.length && (
                        <p style={styles.popupHint}>
                          No matching dishes or restaurants found for "{search}".
                        </p>
                      )}
                  </>
                )}

                {error && <p style={styles.error}>{error}</p>}
              </div>
            )}
          </div>
        )}

        <div style={styles.right}>
          {isRestaurantDashboard ? (
            <>
              <button
                type="button"
                aria-label={
                  restaurantUnreadCount > 0
                    ? `Restaurant notifications, ${restaurantUnreadCount} unread`
                    : "Restaurant notifications"
                }
                title="Notifications"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("nightbite:open-restaurant-tab", {
                      detail: { tab: "notifications" },
                    })
                  )
                }
                style={{
                  ...styles.profileButton,
                  position: "relative",
                  width: 42,
                  height: 42,
                  padding: 0,
                  justifyContent: "center",
                  borderRadius: "50%",
                }}
              >
                <span style={{ fontSize: 19 }}>♧</span>
                {restaurantUnreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -5,
                      right: -5,
                      minWidth: 17,
                      height: 17,
                      padding: "0 4px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 999,
                      background: "#d94b4b",
                      color: "#fff",
                      border: "2px solid #080808",
                      fontSize: 10,
                      fontWeight: 800,
                      lineHeight: 1,
                      boxSizing: "border-box",
                    }}
                  >
                    {restaurantUnreadCount > 99 ? "99+" : restaurantUnreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("nightbite:open-restaurant-tab", {
                      detail: { tab: "profile" },
                    })
                  )
                }
                style={styles.profileButton}
                title="Restaurant Profile"
              >
                <span style={styles.avatar}>
                  {restaurantName.charAt(0).toUpperCase()}
                </span>

                <span style={styles.profileTriggerName}>
                  {restaurantName}
                </span>

                <span style={{ color: GOLD, display: "flex" }}>
                  <Icons.ChevronDown />
                </span>
              </button>
            </>
          ) : isLandingPage ? (
            <>
              <button
                type="button"
                className="nb-nav-link"
                style={styles.navLink}
                onClick={() => navigate("/about")}
              >
                About
              </button>

              <button
                type="button"
                className="nb-nav-link"
                style={styles.navLink}
                onClick={() => navigate("/restaurant")}
              >
                For Restaurants
              </button>

              <button
                type="button"
                className="nb-signin-btn"
                style={styles.signIn}
                onClick={() => navigate("/login")}
              >
                Sign In
              </button>
            </>
          ) : (
            isCustomer && (
              <div
                ref={profileRef}
                style={{ position: "relative" }}
                onMouseEnter={() => setProfileOpen(true)}
                onMouseLeave={() => setProfileOpen(false)}
              >
                <button
                  type="button"
                  className="nb-profile-btn"
                  style={{
                    ...styles.profileButton,
                    borderColor: profileOpen
                      ? "rgba(216, 187, 119, 0.55)"
                      : GOLD_BORDER,
                  }}
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/customer/dashboard");
                  }}
                  onMouseEnter={() => setProfileOpen(true)}
                  onFocus={() => setProfileOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setProfileOpen(false);
                    }
                  }}
                  aria-haspopup="true"
                  aria-expanded={profileOpen}
                >
                  <span style={styles.avatar}>{initial}</span>

                  <span style={styles.profileTriggerName}>
                    {displayName}
                  </span>

                  <span style={{ color: GOLD, display: "flex" }}>
                    <Icons.ChevronDown rotated={profileOpen} />
                  </span>
                </button>

                {profileOpen && (
                  <div
                    className="nb-profile-popup"
                    style={styles.profilePopup}
                  >
                    <div style={styles.profileHeader}>
                      <div style={styles.avatarLarge}>{initial}</div>

                      <div style={styles.identityMeta}>
                        <div style={styles.identityName}>
                          {displayName}
                        </div>

                        <div style={styles.identityEmail}>
                          {displayEmail}
                        </div>
                      </div>
                    </div>

                    <div style={styles.tabs}>
                      <button
                        type="button"
                        style={
                          activeTab === "profile"
                            ? styles.activeTab
                            : styles.tab
                        }
                        onClick={() => {
                          setActiveTab("profile");
                          setMessage("");
                          setError("");
                        }}
                      >
                        My Profile
                      </button>

                      <button
                        type="button"
                        style={
                          activeTab === "settings"
                            ? styles.activeTab
                            : styles.tab
                        }
                        onClick={() => {
                          setActiveTab("settings");
                          setIsEditing(false);
                          setForm({ ...savedForm });
                          setMessage("");
                          setError("");
                        }}
                      >
                        Settings
                      </button>
                    </div>

                    {activeTab === "profile" ? (
                      profileLoading ? (
                        <p style={styles.popupHint}>Loading profile...</p>
                      ) : isEditing ? (
                        <form onSubmit={saveProfile} style={styles.profileForm}>
                          <div style={styles.editHeading}>
                            EDIT DETAILS
                            <p>Update your account information</p>
                          </div>

                          {[
                            ["name", "Full Name", "Enter your name"],
                            ["email", "Email Address", "you@example.com"],
                            ["mobile", "Mobile Number", "+91 98765 43210"],
                            ["address", "Delivery Address", "Street, area, landmark"],
                          ].map(([key, label, placeholder]) => (
                            <label key={key} style={styles.fieldLabel}>
                              <span>{label}</span>

                              <input
                                style={{
                                  ...styles.fieldInput,
                                  borderColor:
                                    focusedField === key
                                      ? GOLD
                                      : "rgba(255,255,255,0.12)",
                                }}
                                type={key === "email" ? "email" : "text"}
                                placeholder={placeholder}
                                required={key === "name" || key === "email"}
                                value={form[key]}
                                onFocus={() => setFocusedField(key)}
                                onBlur={() => setFocusedField(null)}
                                onChange={(e) =>
                                  setForm((current) => ({
                                    ...current,
                                    [key]: e.target.value,
                                  }))
                                }
                              />
                            </label>
                          ))}

                          <button
                            type="submit"
                            className="nb-save-btn"
                            style={styles.saveButton}
                            disabled={saving}
                          >
                            {saving ? "Saving Changes..." : "Save Changes"}
                          </button>

                          <button
                            type="button"
                            style={styles.cancelButton}
                            onClick={cancelProfileEdit}
                            disabled={saving}
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div style={styles.profileView}>
                          <div style={styles.profileIntro}>
                            <div style={styles.profileViewAvatar}>
                              {initial}
                            </div>

                            <h3 style={styles.profileViewTitle}>
                              MY PROFILE
                            </h3>

                            <p style={styles.profileViewSubtitle}>
                              Your NightBite account details
                            </p>
                          </div>

                          <div style={styles.profileInfoCard}>
                            {[
                              ["Full Name", form.name, "♙"],
                              ["Email Address", form.email, "✉"],
                              ["Mobile Number", form.mobile, "☎"],
                              ["Delivery Address", form.address, "⌖"],
                            ].map(([label, value, icon], index) => (
                              <div
                                key={label}
                                style={{
                                  ...styles.profileInfoRow,
                                  borderBottom:
                                    index === 3
                                      ? "none"
                                      : "1px solid rgba(255,255,255,0.10)",
                                }}
                              >
                                <span style={styles.profileInfoIcon}>
                                  {icon}
                                </span>

                                <span style={styles.profileInfoLabel}>
                                  {label}
                                </span>

                                <span style={styles.profileInfoValue}>
                                  {value || "Not provided"}
                                </span>
                              </div>
                            ))}
                          </div>

                          <AddressManager />

                          <button
                            type="button"
                            style={styles.editDetailsButton}
                            onClick={beginProfileEdit}
                          >
                            <span>✎</span>
                            Edit Details
                          </button>
                        </div>
                      )
                    ) : (
                      <div style={styles.settings}>
                        <div style={styles.settingsCard}>
                          <div style={styles.settingsTitle}>
                            Session & Security
                          </div>

                          <p style={styles.settingsDescription}>
                            Signed in as{" "}
                            <strong style={{ color: "#e5e2dc" }}>
                              {displayEmail || "Customer account"}
                            </strong>.
                          </p>

                          <div style={styles.settingsMeta}>
                            <span>Account type</span>
                            <strong>Customer</strong>
                          </div>

                          <div style={styles.settingsMeta}>
                            <span>Profile status</span>

                            <strong>
                              {form.mobile && form.address
                                ? "Details added"
                                : "Complete your details"}
                            </strong>
                          </div>

                          <p style={styles.settingsDescription}>
                            Your profile details are used to manage your
                            NightBite account and delivery information.
                          </p>
                        </div>

                        <button
                          type="button"
                          className="nb-logout-btn"
                          style={styles.logoutButton}
                          onClick={logout}
                        >
                          <Icons.Logout />
                          Sign Out
                        </button>
                      </div>
                    )}

                    {message && (
                      <div style={styles.success}>{message}</div>
                    )}

                    {error && (
                      <div style={styles.error}>{error}</div>
                    )}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </header>
    </>
  );
}

const styles = {
  navbar: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    height: 68,
    padding: "0 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 24,
    background: "rgba(8, 8, 8, 0.86)",
    backdropFilter: "blur(20px)",
    WebkitBackdropFilter: "blur(20px)",
    borderBottom: "1px solid rgba(255, 255, 255, 0.07)",
    zIndex: 999,
    boxSizing: "border-box",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
  },

  logo: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 0,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 9,
    display: "grid",
    placeItems: "center",
    background: GOLD_DIM,
    border: `1px solid ${GOLD_BORDER}`,
  },

  logoText: {
    color: "#f5f2ea",
    fontSize: 17,
    fontWeight: 800,
    letterSpacing: "0.14em",
  },

  searchWrapper: {
    position: "relative",
    width: "min(440px, 42vw)",
    marginLeft: "auto",
    marginRight: "auto",
  },

  searchBox: {
    height: 40,
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "0 14px",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    borderRadius: 10,
    transition: "all 0.2s ease",
  },

  searchIcon: {
    display: "flex",
    alignItems: "center",
    transition: "color 0.2s ease",
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#f5f2ea",
    fontSize: 13.5,
  },

  clearButton: {
    display: "grid",
    placeItems: "center",
    width: 22,
    height: 22,
    padding: 0,
    border: "none",
    borderRadius: 6,
    background: "rgba(255,255,255,0.08)",
    color: "#bbb",
    cursor: "pointer",
  },

  searchPopup: {
    position: "absolute",
    top: 48,
    left: 0,
    right: 0,
    maxHeight: 420,
    overflowY: "auto",
    padding: 8,
    border: `1px solid ${GOLD_BORDER}`,
    borderRadius: 12,
    background: "#111111",
    boxShadow: "0 24px 64px rgba(0, 0, 0, 0.85)",
    animation: "nbDropdownIn 0.16s ease-out",
    zIndex: 1002,
  },

  resultGroup: {
    marginBottom: 6,
  },

  popupHint: {
    color: "#88847c",
    fontSize: 13,
    padding: "12px 10px",
    margin: 0,
    lineHeight: 1.45,
  },

  sectionLabel: {
    color: GOLD,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.14em",
    padding: "8px 10px 4px",
    margin: 0,
  },

  result: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "9px 10px",
    border: "none",
    borderRadius: 8,
    background: "transparent",
    color: "#f5f2ea",
    textAlign: "left",
    cursor: "pointer",
    transition: "background 0.15s ease",
  },

  resultIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    display: "grid",
    placeItems: "center",
    background: "rgba(216, 187, 119, 0.08)",
    border: "1px solid rgba(216, 187, 119, 0.18)",
    flexShrink: 0,
  },

  resultText: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    minWidth: 0,
  },

  resultTitle: {
    fontSize: 13.5,
    fontWeight: 600,
    color: "#f5f2ea",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  resultSub: {
    fontSize: 12,
    color: "#8e8a82",
  },

  resultPrice: {
    color: GOLD,
    fontSize: 13,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },

  right: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },

  navLink: {
    border: "none",
    borderRadius: 8,
    background: "transparent",
    color: "#a8a49c",
    fontSize: 13.5,
    fontWeight: 500,
    padding: "8px 14px",
    cursor: "pointer",
    transition: "all 0.15s ease",
  },

  signIn: {
    padding: "9px 18px",
    borderRadius: 9,
    border: `1px solid ${GOLD_BORDER}`,
    background: GOLD_DIM,
    color: GOLD,
    fontSize: 13.5,
    fontWeight: 600,
    letterSpacing: "0.02em",
    cursor: "pointer",
    transition: "all 0.15s ease",
  },

  profileButton: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "5px 12px 5px 6px",
    border: `1px solid ${GOLD_BORDER}`,
    borderRadius: 999,
    background: "#131210",
    color: "#f5f2ea",
    fontSize: 13.5,
    fontWeight: 500,
    cursor: "pointer",
    transition: "all 0.18s ease",
  },

  avatar: {
    width: 28,
    height: 28,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: `linear-gradient(135deg, ${GOLD}, #a88234)`,
    color: "#0b0a08",
    fontSize: 12.5,
    fontWeight: 800,
  },

  profileTriggerName: {
    maxWidth: 140,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  profilePopup: {
    position: "absolute",
    top: 50,
    right: 0,
    width: 370,
    maxWidth: "calc(100vw - 24px)",
    maxHeight: "calc(100vh - 85px)",
    overflowY: "auto",
    boxSizing: "border-box",
    padding: 16,
    borderRadius: 14,
    border: `1px solid ${GOLD_BORDER}`,
    background: "#111111",
    boxShadow: "0 24px 64px rgba(0, 0, 0, 0.88)",
    color: "#f5f2ea",
    animation: "nbDropdownIn 0.16s ease-out",
    zIndex: 1002,
  },

  profileHeader: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    paddingBottom: 14,
    borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
  },

  avatarLarge: {
    width: 42,
    height: 42,
    flexShrink: 0,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: `linear-gradient(135deg, ${GOLD}, #a88234)`,
    color: "#0b0a08",
    fontSize: 17,
    fontWeight: 800,
  },

  identityMeta: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    minWidth: 0,
    flex: 1,
  },

  identityName: {
    fontSize: 14.5,
    fontWeight: 700,
    color: "#f5f2ea",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  identityEmail: {
    fontSize: 12,
    color: "#8e8a82",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  tabs: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 4,
    padding: 4,
    margin: "14px 0",
    borderRadius: 9,
    background: "#191919",
    border: "1px solid rgba(255, 255, 255, 0.05)",
  },

  tab: {
    padding: "7px 10px",
    border: "none",
    borderRadius: 6,
    background: "transparent",
    color: "#8e8a82",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s ease",
  },

  activeTab: {
    padding: "7px 10px",
    border: `1px solid ${GOLD_BORDER}`,
    borderRadius: 6,
    background: "rgba(216, 187, 119, 0.12)",
    color: GOLD,
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
  },

  profileForm: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },

  profileView: {
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },

  profileIntro: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    padding: "10px 0 4px",
  },

  profileViewAvatar: {
    width: 78,
    height: 78,
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: `linear-gradient(135deg, ${GOLD}, #a88234)`,
    color: "#0b0a08",
    fontSize: 30,
    fontWeight: 800,
    marginBottom: 14,
  },

  profileViewTitle: {
    color: GOLD,
    fontSize: 17,
    fontWeight: 800,
    letterSpacing: "0.18em",
    margin: "0 0 7px",
  },

  profileViewSubtitle: {
    color: "#99958d",
    fontSize: 12.5,
    margin: 0,
  },

  profileInfoCard: {
    padding: "4px 16px",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 13,
    background: "rgba(255,255,255,0.025)",
  },

  profileInfoRow: {
    display: "grid",
    gridTemplateColumns: "24px 95px minmax(0, 1fr)",
    alignItems: "center",
    gap: 9,
    padding: "14px 0",
  },

  profileInfoIcon: {
    color: GOLD,
    fontSize: 20,
    textAlign: "center",
  },

  profileInfoLabel: {
    color: "#c4c0b8",
    fontSize: 12,
  },

  profileInfoValue: {
    color: "#f5f2ea",
    fontSize: 12.5,
    fontWeight: 600,
    textAlign: "right",
    overflowWrap: "anywhere",
    lineHeight: 1.5,
  },

  editDetailsButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    alignSelf: "center",
    padding: "9px 15px",
    border: "none",
    background: "transparent",
    color: GOLD,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    textDecoration: "underline",
    textUnderlineOffset: 5,
  },

  editHeading: {
    textAlign: "center",
    color: GOLD,
    fontSize: 16,
    fontWeight: 800,
    letterSpacing: "0.16em",
    marginBottom: 8,
  },

  profileActions: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },

  cancelButton: {
    padding: "11px 14px",
    border: `1px solid ${GOLD_BORDER}`,
    borderRadius: 8,
    background: "transparent",
    color: GOLD,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },

  fieldLabel: {
    display: "flex",
    flexDirection: "column",
    gap: 5,
    color: "#9a968e",
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: "0.08em",
  },

  fieldInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 12px",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    borderRadius: 8,
    outline: "none",
    background: "#181818",
    color: "#f5f2ea",
    fontSize: 13,
    transition: "border-color 0.15s ease",
  },

  saveButton: {
    marginTop: 4,
    padding: "11px 14px",
    border: "none",
    borderRadius: 8,
    background: `linear-gradient(135deg, ${GOLD}, #b38b3c)`,
    color: "#0b0a08",
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: "0.02em",
    cursor: "pointer",
    transition: "all 0.15s ease",
  },

  settings: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },

  settingsCard: {
    padding: 12,
    borderRadius: 9,
    background: "#171717",
    border: "1px solid rgba(255, 255, 255, 0.06)",
  },

  settingsTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: "#f5f2ea",
    marginBottom: 4,
  },

  settingsDescription: {
    color: "#8e8a82",
    fontSize: 12,
    lineHeight: 1.5,
    margin: 0,
  },

  settingsMeta: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    padding: "8px 0",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    color: "#8e8a82",
    fontSize: 12,
  },

  logoutButton: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "10px 14px",
    border: "1px solid rgba(248, 113, 113, 0.3)",
    borderRadius: 8,
    background: "rgba(220, 68, 68, 0.1)",
    color: "#fca5a5",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s ease",
  },

  success: {
    marginTop: 10,
    padding: "8px 10px",
    borderRadius: 7,
    background: "rgba(52, 211, 153, 0.1)",
    border: "1px solid rgba(52, 211, 153, 0.25)",
    color: "#6ee7b7",
    fontSize: 12,
  },

  error: {
    marginTop: 10,
    padding: "8px 10px",
    borderRadius: 7,
    background: "rgba(248, 113, 113, 0.1)",
    border: "1px solid rgba(248, 113, 113, 0.25)",
    color: "#fca5a5",
    fontSize: 12,
  },
};