import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";


/*
 * NightBite Landing Page - Interactive Luxury Upgrade
 * Preserved navigation:
 *   - restaurant user -> /restaurant/dashboard
 *   - customer user   -> /restaurants
 *   - food search     -> /search
 *   - Explore         -> /customer/type
 */

const CRAVINGS = [
  { label: "Biryani", tag: "Hot" },
  { label: "Rolls & Wraps", tag: "Fast" },
  { label: "Desserts", tag: "40% Off" },
  { label: "North Indian", tag: "Popular" },
  { label: "Burgers", tag: "Late" },
];

const SAMPLE_DEALS = [
  {
    name: "Hyderabadi Paneer Biryani",
    restaurant: "Saffron Nights Kitchen",
    off: 35,
    originalPrice: 280,
    dealPrice: 182,
    left: 3,
    minutes: 90,
  },
  {
    name: "Double Chicken Kathi Roll",
    restaurant: "Midnight Tandoor",
    off: 30,
    originalPrice: 190,
    dealPrice: 133,
    left: 5,
    minutes: 45,
  },
  {
    name: "Molten Choco Lava Box",
    restaurant: "Velvet Crumb Bakery",
    off: 45,
    originalPrice: 220,
    dealPrice: 121,
    left: 2,
    minutes: 75,
  },
  {
    name: "Butter Naan & Dal Makhani",
    restaurant: "Nawab's Late Table",
    off: 25,
    originalPrice: 260,
    dealPrice: 195,
    left: 4,
    minutes: 120,
  },
  {
    name: "Schezwan Veg Fried Rice",
    restaurant: "Wok After Dark",
    off: 28,
    originalPrice: 210,
    dealPrice: 151,
    left: 6,
    minutes: 150,
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const locationBoxRef = useRef(null);

  const [address, setAddress] = useState(
    () => localStorage.getItem("address") || ""
  );
  const [draftAddress, setDraftAddress] = useState(
    () => localStorage.getItem("address") || ""
  );
  const [coordinates, setCoordinates] = useState({
    latitude: null,
    longitude: null,
  });
  const [showLocation, setShowLocation] = useState(false);
  const [showLocationPermission, setShowLocationPermission] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [activeCraving, setActiveCraving] = useState(null);
  const [loading, setLoading] = useState(false);

  // Interactive cursor glow & 3D emblem tilt
  const [glowPos, setGlowPos] = useState({ x: 72, y: 30 });
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [clockText, setClockText] = useState("");
  const [isKitchenLive, setIsKitchenLive] = useState(true);

  // Preserve automatic role-based redirect
  useEffect(() => {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      user = null;
    }

    if (!user) return;
    if (user.role === "restaurant") {
      navigate("/restaurant/dashboard", { replace: true });
    } else if (user.role === "customer") {
      navigate("/restaurants", { replace: true });
    }
  }, [navigate]);

  // Live clock & Night Kitchen status
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hour = now.getHours();
      // Active window: 9 PM (21) to 4 AM (4)
      const live = hour >= 21 || hour < 4;
      setIsKitchenLive(live);
      setClockText(
        now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    };

    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Cursor-following glow within hero
  useEffect(() => {
    const node = heroRef.current;
    if (!node) return;

    const onMove = (event) => {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      setGlowPos({
        x: ((event.clientX - rect.left) / rect.width) * 100,
        y: ((event.clientY - rect.top) / rect.height) * 100,
      });
    };

    node.addEventListener("mousemove", onMove);
    return () => node.removeEventListener("mousemove", onMove);
  }, []);

  // Close location dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        showLocation &&
        locationBoxRef.current &&
        !locationBoxRef.current.contains(e.target)
      ) {
        setShowLocation(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowLocation(false);
        setShowLocationPermission(false);
        setSelectedDeal(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showLocation]);

  // Inject keyframe animations & responsive layout rules
  useEffect(() => {
    const styleId = "nightbite-landing-upgrade-styles";
    if (document.getElementById(styleId)) return;

    const style = document.createElement("style");
    style.id = styleId;
    style.innerHTML = `
      @keyframes nbBreathe {
        0%, 100% {
          transform: scale(1);
          box-shadow: 0 0 80px rgba(198,164,90,0.16), inset 0 0 30px rgba(248,228,165,0.08);
        }
        50% {
          transform: scale(1.035);
          box-shadow: 0 0 135px rgba(198,164,90,0.34), inset 0 0 45px rgba(248,228,165,0.16);
        }
      }

      @keyframes nbFloatA {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-10px); }
      }

      @keyframes nbFloatB {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(10px); }
      }

      @keyframes nbSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      @keyframes nbTicker {
        from { transform: translateX(0); }
        to { transform: translateX(-50%); }
      }

      @keyframes nbPulseDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(1.4); }
      }

      @keyframes nbFadeUp {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .nightbite-anim-in {
        animation: nbFadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      .nightbite-pulse-dot {
        animation: nbPulseDot 1.8s ease-in-out infinite;
      }

      .nightbite-moon {
        animation: nbBreathe 5s ease-in-out infinite;
      }

      .nightbite-outer-ring {
        animation: nbSpin 70s linear infinite;
        border-style: dashed !important;
      }

      .nightbite-middle-ring {
        animation: nbSpin 50s linear infinite reverse;
      }

      .nightbite-card-top {
        animation: nbFloatA 5s ease-in-out infinite;
      }

      .nightbite-card-bottom {
        animation: nbFloatB 6s ease-in-out infinite;
      }

      .nightbite-ticker-track {
        animation: nbTicker 32s linear infinite;
      }

      .nightbite-ticker-track:hover {
        animation-play-state: paused;
      }

      .nightbite-craving-pill {
        transition: all 0.25s ease;
      }

      .nightbite-craving-pill:hover {
        border-color: rgba(248, 228, 165, 0.7) !important;
        background: rgba(214, 180, 95, 0.14) !important;
        transform: translateY(-2px);
      }

      .nightbite-value-card {
        transition: transform 0.3s ease, border-color 0.3s ease, background 0.3s ease;
      }

      .nightbite-value-card:hover {
        transform: translateY(-4px);
        border-color: rgba(248, 228, 165, 0.4) !important;
        background: rgba(214, 180, 95, 0.06) !important;
      }

      .nightbite-hero *,
      .nightbite-ticker * {
        box-sizing: border-box;
      }

      @media (max-width: 900px) {
        .nightbite-hero {
          min-height: auto !important;
          flex-direction: column;
          align-items: stretch !important;
          gap: 45px !important;
          padding: 60px 28px 50px !important;
        }

        .nightbite-hero-content {
          max-width: 100% !important;
        }

        .nightbite-hero-visual {
          align-self: center;
          width: min(400px, 90vw) !important;
          height: 360px !important;
        }

        .nightbite-value-strip {
          padding: 28px !important;
          flex-wrap: wrap;
          gap: 18px !important;
        }
      }

      @media (max-width: 640px) {
        .nightbite-hero {
          padding: 46px 20px 38px !important;
        }

        .nightbite-hero-title {
          font-size: clamp(3.1rem, 14vw, 4.8rem) !important;
        }

        .nightbite-hero-description {
          font-size: 15px !important;
        }

        .nightbite-search-area {
          flex-direction: column;
        }

        .nightbite-location-wrapper {
          width: 100%;
        }

        .nightbite-search-button {
          min-height: 54px;
          width: 100%;
        }

        .nightbite-hero-visual {
          transform: scale(0.88);
          transform-origin: top center;
          margin-bottom: -35px;
        }

        .nightbite-ticker-wrap {
          padding: 16px 20px !important;
          align-items: flex-start !important;
          flex-direction: column;
          gap: 12px !important;
        }

        .nightbite-value-strip {
          flex-direction: column;
          align-items: stretch !important;
          padding: 24px 20px !important;
        }

        .nightbite-footer {
          padding: 24px 20px !important;
          flex-wrap: wrap;
          gap: 12px !important;
        }

        .nightbite-location-panel {
          width: min(350px, calc(100vw - 40px)) !important;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .nightbite-moon,
        .nightbite-outer-ring,
        .nightbite-middle-ring,
        .nightbite-card-top,
        .nightbite-card-bottom,
        .nightbite-ticker-track,
        .nightbite-pulse-dot,
        .nightbite-anim-in {
          animation: none !important;
        }

        * {
          scroll-behavior: auto !important;
        }
      }
    `;

    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, []);

  const handleVisualMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -normY * 18,
      rotateY: normX * 18,
    });
  };

  const handleVisualMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const openSearch = (query = "") => {
    if (query) {
      navigate(`/search?q=${encodeURIComponent(query)}`);
    } else {
      navigate("/search");
    }
  };

  const requestCurrentLocation = () => {
    setShowLocationPermission(true);
  };

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      window.alert("Geolocation is not supported by your browser.");
      setShowLocationPermission(false);
      return;
    }

    setLoading(true);
    setShowLocationPermission(false);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCoordinates({
          latitude,
          longitude,
        });

        try {
          const url = new URL("https://nominatim.openstreetmap.org/reverse");
          url.searchParams.set("lat", latitude);
          url.searchParams.set("lon", longitude);
          url.searchParams.set("format", "jsonv2");

          const response = await fetch(url.toString(), {
            headers: { Accept: "application/json" },
          });

          if (!response.ok) throw new Error("Address lookup failed");

          const data = await response.json();
          const detectedAddress =
            data.display_name || `${latitude}, ${longitude}`;
          setDraftAddress(detectedAddress);
        } catch {
          setDraftAddress(`${latitude}, ${longitude}`);
          window.alert(
            "Coordinates detected, but full address could not be resolved. You can still confirm or edit it."
          );
        } finally {
          setLoading(false);
        }
      },
      () => {
        window.alert(
          "Location permission was not granted. You can enter your address manually."
        );
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const confirmLocation = () => {
    const confirmedAddress = draftAddress.trim();

    if (!confirmedAddress) {
      window.alert("Please enter your delivery address.");
      return;
    }

    // Save the confirmed address
    localStorage.setItem("address", confirmedAddress);

    // Save it temporarily for customer login synchronization
    localStorage.setItem("nightbite_pending_address", confirmedAddress);

    // Save coordinates along with the address
    const locationData = {
      address: confirmedAddress,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    };

    localStorage.setItem(
      "nightbite_pending_location",
      JSON.stringify(locationData)
    );

    setAddress(confirmedAddress);
    setShowLocation(false);

    console.log("Location saved for login synchronization:", locationData);
  };

  const areaName = address ? address.split(",")[0].trim() : "";

  return (
    <main style={page}>
      <section ref={heroRef} style={hero} className="nightbite-hero">
        {/* Cursor-reactive gold ambient light */}
        <div
          aria-hidden="true"
          style={{
            ...heroGlow,
            left: `${glowPos.x}%`,
            top: `${glowPos.y}%`,
            right: "auto",
            transform: "translate(-50%, -50%)",
            transition: "left 0.45s ease-out, top 0.45s ease-out",
          }}
        />

        <div
          style={heroContent}
          className="nightbite-hero-content nightbite-anim-in"
        >
          {/* Live Status Pill */}
          <div style={eyebrow}>
            <span style={statusBadge}>
              <span
                style={{
                  ...statusDot,
                  background: isKitchenLive ? "#4ade80" : "#f59e0b",
                }}
                className="nightbite-pulse-dot"
              />
              {isKitchenLive
                ? `DROPS LIVE NOW · ${clockText}`
                : `TONIGHT'S DROPS AT 9:00 PM · ${clockText}`}
            </span>
          </div>

          <h1 style={heroTitle} className="nightbite-hero-title">
            Good food.
            <br />
            <span>Better nights.</span>
          </h1>

          <p style={heroDescription} className="nightbite-hero-description">
            Rescue chef-crafted surplus meals from top local kitchens before
            closing—at up to <strong>45% off</strong>.
          </p>

          {/* Location + Search Bar */}
          <div style={searchArea} className="nightbite-search-area">
            <div
              ref={locationBoxRef}
              style={locationWrapper}
              className="nightbite-location-wrapper"
            >
              <button
                type="button"
                style={locationButton}
                onClick={() => setShowLocation((value) => !value)}
                aria-expanded={showLocation}
              >
                <span style={locationIcon} aria-hidden="true">
                  ◎
                </span>

                <span style={locationContent}>
                  <span style={locationLabel}>DELIVERY LOCATION</span>
                  <span style={locationValue}>
                    {address
                      ? address.length > 32
                        ? `${address.substring(0, 32)}...`
                        : address
                      : "Set your area"}
                  </span>
                </span>

                <span style={locationArrow}>{showLocation ? "⌃" : "›"}</span>
              </button>

              {address && !showLocation && (
                <div style={nearbyChip}>
                  <span style={tickerDot}>●</span>
                  12 active surplus boxes near <strong>{areaName}</strong>
                </div>
              )}

              {showLocation && (
                <div
                  style={locationPanel}
                  className="nightbite-location-panel"
                >
                  <h3 style={locationTitle}>Where should we deliver?</h3>
                  <p style={locationDescription}>
                    Set your drop point to unlock live late-night kitchen drops
                    near you.
                  </p>

                  <textarea
                    value={draftAddress}
                    onChange={(event) => setDraftAddress(event.target.value)}
                    placeholder="House / Hostel / Street / Landmark..."
                    style={locationInput}
                    rows={3}
                  />

                  <button
                    type="button"
                    style={currentLocationButton}
                    onClick={requestCurrentLocation}
                    disabled={loading}
                  >
                    <span style={currentLocationIcon}>◎</span>
                    <span>
                      {loading
                        ? "Detecting GPS..."
                        : "Use my current location"}
                    </span>
                  </button>

                  <button
                    type="button"
                    style={confirmLocationButton}
                    onClick={confirmLocation}
                  >
                    Confirm Location
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              style={searchBox}
              className="nightbite-search-button"
              onClick={() => openSearch("")}
            >
              <span style={searchIcon} aria-hidden="true">
                ⌕
              </span>
              <span style={searchPlaceholder}>
                Search biryani, rolls, desserts...
              </span>
              <span style={searchArrow}>→</span>
            </button>
          </div>

          {/* Interactive Craving Quick-Chips */}
          <div style={cravingsRow}>
            <span style={cravingsLabel}>TONIGHT&apos;S CRAVINGS:</span>
            <div style={cravingsList}>
              {CRAVINGS.map((item) => {
                const isSelected = activeCraving === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    className="nightbite-craving-pill"
                    style={{
                      ...cravingPill,
                      ...(isSelected ? cravingPillActive : {}),
                    }}
                    onClick={() => {
                      setActiveCraving(item.label);
                      openSearch(item.label);
                    }}
                  >
                    <span>{item.label}</span>
                    <span style={cravingTag}>{item.tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary CTA wired to .nightbite-explore */}
          <div style={exploreArea} className="nightbite-explore">
            <button
              type="button"
              style={exploreButton}
              onClick={() => navigate("/customer/type")}
            >
              <span style={exploreIcon}>◐</span>
              <span>Explore NightBite</span>
              <span style={exploreArrow}>→</span>
            </button>

            <p style={exploreHint}>
              Pick Student, Night Owl, or Hosteller mode for curated late-night
              drops.
            </p>
          </div>
        </div>

        {/* Interactive 3D Tilt Hero Emblem */}
        <div
          style={{
            ...heroVisual,
            transform: `perspective(900px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
            transition:
              tilt.rotateX === 0 && tilt.rotateY === 0
                ? "transform 0.6s ease-out"
                : "transform 0.12s ease-out",
          }}
          className="nightbite-hero-visual"
          onMouseMove={handleVisualMouseMove}
          onMouseLeave={handleVisualMouseLeave}
          onClick={() => navigate("/customer/type")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              navigate("/customer/type");
            }
          }}
          title="Click to enter NightBite"
          aria-label="Interactive NightBite moon emblem"
        >
          <div style={outerRing} className="nightbite-outer-ring" />
          <div style={middleRing} className="nightbite-middle-ring" />

          <div style={nightbiteSymbol} className="nightbite-moon">
            <div style={symbolMark}>◐</div>
            <div style={symbolText}>
              NIGHT
              <br />
              BITE
            </div>
            <div style={symbolSub}>EST. AFTER DARK</div>
          </div>

          <div
            style={{ ...floatingCard, ...topCard }}
            className="nightbite-floating-card nightbite-card-top"
          >
            <span style={floatingIcon}>✦</span>
            <span>
              <strong style={floatingTitle}>Peak Window</strong>
              <small style={floatingText}>11:00 PM — 3:00 AM</small>
            </span>
          </div>

          <div
            style={{ ...floatingCard, ...bottomCard }}
            className="nightbite-floating-card nightbite-card-bottom"
          >
            <span style={floatingIcon}>◈</span>
            <span>
              <strong style={floatingTitle}>Zero Food Waste</strong>
              <small style={floatingText}>Fresh surplus • Up to 45% off</small>
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Live Deals Ticker */}
      <DealsTicker onSelectDeal={(deal) => setSelectedDeal(deal)} />

      {/* Value Proposition Strip */}
      <section style={valueStrip} className="nightbite-value-strip">
        <ValueItem
          icon="◈"
          title="Chef-Crafted Surplus"
          text="Fresh unsold portions from top-rated kitchens—never leftovers."
        />

        <ValueItem
          icon="◇"
          title="Midnight Pricing"
          text="Up to 45% off regular menu prices so late hunger doesn't hurt."
        />

        <ValueItem
          icon="◐"
          title="Fast Doorstep Drop"
          text="Hot, sealed, and delivered right when late-night cravings hit."
        />
      </section>

      <footer style={footer} className="nightbite-footer">
        <div style={footerBrand}>
          <span style={footerSymbol}>◐</span>
          NIGHTBITE
        </div>

        <span style={footerTagline}>Good food. Better nights.</span>

        <span style={footerCopyright}>
          © {new Date().getFullYear()} NightBite
        </span>
      </footer>

      {/* Deal Quick-Claim Preview Modal */}
      {selectedDeal && (
        <div
          style={permissionOverlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDeal(null);
            }
          }}
        >
          <div
            style={permissionCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="deal-preview-title"
          >
            <div style={dealBadge}>{selectedDeal.off}% OFF TONIGHT</div>

            <h2 id="deal-preview-title" style={permissionTitle}>
              {selectedDeal.name}
            </h2>

            <p style={dealRestaurant}>from {selectedDeal.restaurant}</p>

            <div style={dealPriceRow}>
              <span style={dealOldPrice}>₹{selectedDeal.originalPrice}</span>
              <span style={dealNewPrice}>₹{selectedDeal.dealPrice}</span>
              <span style={dealStockPill}>
                Only {selectedDeal.left} left
              </span>
            </div>

            <div style={permissionButtons}>
              <button
                type="button"
                style={cancelButton}
                onClick={() => setSelectedDeal(null)}
              >
                Keep Browsing
              </button>

              <button
                type="button"
                style={allowButton}
                onClick={() => {
                  const name = selectedDeal.name;
                  setSelectedDeal(null);
                  openSearch(name);
                }}
              >
                Grab Deal →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Permission Modal */}
      {showLocationPermission && (
        <div
          style={permissionOverlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowLocationPermission(false);
            }
          }}
        >
          <div
            style={permissionCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-permission-title"
          >
            <div style={permissionSymbol}>◎</div>

            <h2 id="location-permission-title" style={permissionTitle}>
              Use your current location?
            </h2>

            <p style={permissionText}>
              NightBite needs your location to unlock live surplus deals from
              restaurants open near you.
            </p>

            <div style={permissionButtons}>
              <button
                type="button"
                style={cancelButton}
                onClick={() => setShowLocationPermission(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                style={allowButton}
                onClick={detectCurrentLocation}
              >
                Allow Location
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function ValueItem({ icon, title, text }) {
  return (
    <div style={valueItem} className="nightbite-value-card">
      <span style={valueIcon}>{icon}</span>
      <div>
        <strong style={valueTitle}>{title}</strong>
        <p style={valueText}>{text}</p>
      </div>
    </div>
  );
}

function DealsTicker({ onSelectDeal }) {
  const [now, setNow] = useState(Date.now());

  const [ends] = useState(() => {
    const base = Date.now();
    return SAMPLE_DEALS.map((d) => base + d.minutes * 60000);
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const formatTime = (milliseconds) => {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
      2,
      "0"
    );
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  };

  const renderItems = (prefix) =>
    SAMPLE_DEALS.map((deal, index) => (
      <button
        key={`${prefix}-${deal.name}-${index}`}
        type="button"
        style={tickerChip}
        onClick={() => onSelectDeal(deal)}
        title="Click to preview deal"
      >
        <span style={tickerDot}>●</span>
        <strong>{deal.name}</strong>
        <span style={tickerOff}>{deal.off}% off</span>
        <span style={tickerPrice}>₹{deal.dealPrice}</span>
        <span style={tickerTime}>ends {formatTime(ends[index] - now)}</span>
      </button>
    ));

  return (
    <section
      style={tickerWrap}
      className="nightbite-ticker nightbite-ticker-wrap"
      aria-label="Tonight's live deals"
    >
      <div style={tickerLabel}>
        <span style={tickerDot} className="nightbite-pulse-dot">
          ●
        </span>{" "}
        LIVE DROPS
      </div>
      <div style={tickerViewport}>
        <div style={tickerTrack} className="nightbite-ticker-track">
          {renderItems("a")}
          {renderItems("b")}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- STYLES ----------------------------- */

const page = {
  minHeight: "100vh",
  overflowX: "hidden",
  background: "#050505",
  color: "#f5f2ea",
  fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
};

const hero = {
  minHeight: "calc(100vh - 78px)",
  maxWidth: 1320,
  margin: "0 auto",
  padding: "75px 50px 60px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 60,
  position: "relative",
  isolation: "isolate",
};

const heroGlow = {
  position: "absolute",
  zIndex: 0,
  width: 540,
  height: 540,
  right: 80,
  top: 60,
  borderRadius: "50%",
  background: "rgba(198,164,90,0.14)",
  filter: "blur(95px)",
  pointerEvents: "none",
};

const heroContent = {
  maxWidth: 680,
  position: "relative",
  zIndex: 2,
  width: "100%",
};

const eyebrow = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBottom: 22,
};

const statusBadge = {
  display: "inline-flex",
  alignItems: "center",
  gap: 9,
  padding: "7px 14px",
  borderRadius: 999,
  border: "1px solid rgba(214, 180, 95, 0.28)",
  background: "rgba(214, 180, 95, 0.07)",
  color: "#e6c981",
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: "0.16em",
};

const statusDot = {
  width: 7,
  height: 7,
  borderRadius: "50%",
  display: "inline-block",
};

const heroTitle = {
  fontSize: "clamp(3.8rem, 6.8vw, 6.8rem)",
  lineHeight: 0.92,
  letterSpacing: "-0.06em",
  fontWeight: 800,
  margin: 0,
};

const heroDescription = {
  maxWidth: 560,
  color: "rgba(245,242,234,0.64)",
  fontSize: 17,
  lineHeight: 1.65,
  margin: "26px 0 30px",
};

/* ------------------------- LOCATION + SEARCH ------------------------- */

const searchArea = {
  display: "flex",
  gap: 10,
  maxWidth: 660,
  alignItems: "flex-start",
};

const locationWrapper = {
  position: "relative",
  minWidth: 220,
  flex: "0 1 255px",
  zIndex: 15,
};

const locationButton = {
  width: "100%",
  minWidth: 220,
  minHeight: 58,
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "12px 14px",
  borderRadius: 13,
  border: "1px solid rgba(198,164,90,0.28)",
  background: "rgba(255,255,255,0.045)",
  color: "white",
  textAlign: "left",
  cursor: "pointer",
};

const locationIcon = {
  fontSize: 22,
  color: "#d6b45f",
};

const locationContent = {
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minWidth: 0,
};

const locationLabel = {
  fontSize: 9,
  color: "rgba(255,255,255,0.42)",
  letterSpacing: "0.12em",
  fontWeight: 800,
};

const locationValue = {
  fontSize: 12,
  marginTop: 3,
  color: "rgba(255,255,255,0.88)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const locationArrow = {
  color: "#d6b45f",
  fontSize: 20,
};

const nearbyChip = {
  marginTop: 8,
  display: "flex",
  alignItems: "center",
  gap: 7,
  fontSize: 11,
  color: "rgba(255,255,255,0.68)",
};

const locationPanel = {
  position: "absolute",
  top: "calc(100% + 10px)",
  left: 0,
  width: 350,
  maxWidth: "calc(100vw - 40px)",
  padding: 20,
  borderRadius: 17,
  background: "rgba(12,12,12,0.98)",
  border: "1px solid rgba(198,164,90,0.35)",
  boxShadow: "0 25px 70px rgba(0,0,0,0.8)",
  backdropFilter: "blur(20px)",
  zIndex: 50,
};

const locationTitle = {
  margin: 0,
  fontSize: 16,
  fontWeight: 800,
};

const locationDescription = {
  margin: "7px 0 14px",
  color: "rgba(255,255,255,0.5)",
  fontSize: 11,
  lineHeight: 1.5,
};

const locationInput = {
  width: "100%",
  minHeight: 82,
  padding: 13,
  borderRadius: 11,
  border: "1px solid rgba(255,255,255,0.14)",
  outline: "none",
  background: "rgba(255,255,255,0.055)",
  color: "white",
  resize: "vertical",
  fontSize: 12,
  boxSizing: "border-box",
  fontFamily: "inherit",
};

const currentLocationButton = {
  width: "100%",
  marginTop: 10,
  padding: 12,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  borderRadius: 10,
  border: "1px solid rgba(198,164,90,0.38)",
  background: "rgba(198,164,90,0.09)",
  color: "#e6c981",
  fontWeight: 700,
  fontSize: 12,
  cursor: "pointer",
};

const currentLocationIcon = { fontSize: 17 };

const confirmLocationButton = {
  width: "100%",
  marginTop: 10,
  padding: 12,
  border: "none",
  borderRadius: 10,
  background: "linear-gradient(110deg, #a98437, #e8cb83, #c6a45a)",
  color: "#080808",
  fontWeight: 800,
  fontSize: 13,
  cursor: "pointer",
};

const searchBox = {
  flex: 1,
  minWidth: 0,
  minHeight: 58,
  display: "flex",
  alignItems: "center",
  padding: "5px 14px 5px 15px",
  borderRadius: 13,
  border: "1px solid rgba(198,164,90,0.24)",
  background: "rgba(255,255,255,0.045)",
  color: "white",
  textAlign: "left",
  cursor: "pointer",
};

const searchIcon = {
  fontSize: 23,
  color: "#d6b45f",
};

const searchPlaceholder = {
  flex: 1,
  padding: "11px 10px",
  color: "rgba(255,255,255,0.55)",
  fontSize: 13,
};

const searchArrow = {
  color: "#d6b45f",
  fontSize: 18,
};

/* ------------------------- CRAVING PILLS ------------------------- */

const cravingsRow = {
  marginTop: 18,
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

const cravingsLabel = {
  fontSize: 9,
  fontWeight: 800,
  letterSpacing: "0.16em",
  color: "rgba(245,242,234,0.38)",
};

const cravingsList = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
};

const cravingPill = {
  display: "inline-flex",
  alignItems: "center",
  gap: 7,
  padding: "6px 12px",
  borderRadius: 999,
  border: "1px solid rgba(214, 180, 95, 0.22)",
  background: "rgba(255, 255, 255, 0.03)",
  color: "#f5f2ea",
  fontSize: 11,
  fontWeight: 600,
  cursor: "pointer",
};

const cravingPillActive = {
  borderColor: "#f8e4a5",
  background: "rgba(214, 180, 95, 0.18)",
};

const cravingTag = {
  fontSize: 9,
  fontWeight: 800,
  color: "#d6b45f",
  background: "rgba(214, 180, 95, 0.12)",
  padding: "2px 6px",
  borderRadius: 999,
};

/* ----------------------------- EXPLORE ----------------------------- */

const exploreArea = { marginTop: 26 };

const exploreButton = {
  display: "inline-flex",
  alignItems: "center",
  gap: 14,
  padding: "16px 26px",
  borderRadius: 14,
  border: "1px solid rgba(248, 228, 165, 0.5)",
  fontWeight: 800,
  fontSize: 15,
  cursor: "pointer",
};

const exploreIcon = { fontSize: 20 };
const exploreArrow = { fontSize: 18 };

const exploreHint = {
  marginTop: 10,
  marginLeft: 2,
  color: "rgba(255,255,255,0.38)",
  fontSize: 11,
};

/* -------------------------- HERO VISUAL -------------------------- */

const heroVisual = {
  position: "relative",
  flex: "0 0 430px",
  width: 430,
  height: 430,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1,
  cursor: "pointer",
  transformStyle: "preserve-3d",
};

const outerRing = {
  position: "absolute",
  width: "100%",
  height: "100%",
  borderRadius: "50%",
  border: "1px dashed rgba(198,164,90,0.36)",
};

const middleRing = {
  position: "absolute",
  width: "78%",
  height: "78%",
  borderRadius: "50%",
  border: "1px solid rgba(198,164,90,0.28)",
};

const nightbiteSymbol = {
  width: 224,
  height: 224,
  borderRadius: "50%",
  background:
    "radial-gradient(circle at 35% 30%, #453a26 0%, #17130d 55%, #080706 100%)",
  border: "1px solid rgba(248, 228, 165, 0.55)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  color: "#e6c981",
  position: "relative",
  zIndex: 2,
};

const symbolMark = {
  fontSize: 64,
  lineHeight: 0.9,
  marginBottom: 8,
};

const symbolText = {
  fontSize: 17,
  fontWeight: 900,
  letterSpacing: "0.24em",
  lineHeight: 1.15,
  textAlign: "center",
};

const symbolSub = {
  marginTop: 8,
  fontSize: 8,
  letterSpacing: "0.22em",
  color: "rgba(248, 228, 165, 0.55)",
  fontWeight: 700,
};

const floatingCard = {
  position: "absolute",
  zIndex: 3,
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: "14px 17px",
  borderRadius: 14,
};

const topCard = {
  top: 46,
  right: -10,
};

const bottomCard = {
  bottom: 50,
  left: -14,
};

const floatingIcon = {
  color: "#e6c981",
  fontSize: 22,
};

const floatingTitle = {
  display: "block",
  color: "#f5f2ea",
  fontSize: 12,
};

const floatingText = {
  display: "block",
  color: "rgba(245,242,234,0.55)",
  fontSize: 10,
  marginTop: 3,
};

/* ----------------------------- DEALS TICKER ----------------------------- */

const tickerWrap = {
  maxWidth: 1240,
  margin: "0 auto",
  padding: "18px 35px",
  display: "flex",
  alignItems: "center",
  gap: 20,
};

const tickerLabel = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  color: "#d6b45f",
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: "0.2em",
  whiteSpace: "nowrap",
};

const tickerViewport = {
  overflow: "hidden",
  flex: 1,
  minWidth: 0,
  maskImage:
    "linear-gradient(90deg, transparent, black 6%, black 94%, transparent)",
  WebkitMaskImage:
    "linear-gradient(90deg, transparent, black 6%, black 94%, transparent)",
};

const tickerTrack = {
  display: "flex",
  gap: 14,
  width: "max-content",
};

const tickerChip = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "10px 16px",
  borderRadius: 999,
  border: "1px solid rgba(198,164,90,0.26)",
  background: "rgba(255,255,255,0.04)",
  color: "#f5f2ea",
  fontSize: 12,
  whiteSpace: "nowrap",
  cursor: "pointer",
};

const tickerDot = {
  color: "#e25b45",
  fontSize: 8,
};

const tickerOff = {
  color: "#d6b45f",
  fontWeight: 800,
};

const tickerPrice = {
  color: "#f5f2ea",
  fontWeight: 700,
};

const tickerTime = {
  color: "rgba(255,255,255,0.45)",
  fontSize: 11,
};

/* ----------------------------- VALUE STRIP ----------------------------- */

const valueStrip = {
  maxWidth: 1240,
  margin: "30px auto 0",
  padding: "32px 35px",
  display: "flex",
  alignItems: "stretch",
  justifyContent: "space-between",
  gap: 20,
};

const valueItem = {
  display: "flex",
  alignItems: "center",
  gap: 15,
  flex: 1,
  padding: "18px 20px",
  borderRadius: 16,
  border: "1px solid rgba(214, 180, 95, 0.14)",
  background: "rgba(255, 255, 255, 0.02)",
};

const valueIcon = {
  color: "#d6b45f",
  fontSize: 26,
};

const valueTitle = {
  color: "#f5f2ea",
  fontSize: 13,
  fontWeight: 800,
};

const valueText = {
  margin: "5px 0 0",
  color: "rgba(245,242,234,0.48)",
  fontSize: 11,
  lineHeight: 1.5,
};

/* ----------------------------- FOOTER ----------------------------- */

const footer = {
  maxWidth: 1240,
  margin: "0 auto",
  padding: "30px 35px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 20,
};

const footerBrand = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  color: "#d6b45f",
  fontSize: 13,
  fontWeight: 900,
  letterSpacing: "0.15em",
};

const footerSymbol = { fontSize: 22 };

const footerTagline = {
  color: "rgba(245,242,234,0.45)",
  fontSize: 11,
};

const footerCopyright = {
  color: "rgba(245,242,234,0.3)",
  fontSize: 10,
};

/* ------------------------- MODALS ------------------------- */

const permissionOverlay = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 20,
  background: "rgba(0,0,0,0.8)",
  backdropFilter: "blur(10px)",
};

const permissionCard = {
  width: "100%",
  maxWidth: 410,
  padding: 30,
  borderRadius: 20,
  border: "1px solid rgba(214, 180, 95, 0.35)",
  background: "#11100d",
  boxShadow: "0 25px 80px rgba(0,0,0,0.75)",
  textAlign: "center",
};

const permissionSymbol = {
  color: "#d6b45f",
  fontSize: 38,
  marginBottom: 12,
};

const permissionTitle = {
  margin: "0 0 8px",
  color: "#f5f2ea",
  fontSize: 21,
  fontWeight: 800,
};

const permissionText = {
  margin: "0 auto 24px",
  maxWidth: 310,
  color: "rgba(245,242,234,0.58)",
  fontSize: 13,
  lineHeight: 1.6,
};

const dealBadge = {
  display: "inline-block",
  padding: "5px 12px",
  borderRadius: 999,
  background: "rgba(214, 180, 95, 0.14)",
  border: "1px solid rgba(214, 180, 95, 0.4)",
  color: "#f8e4a5",
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: "0.14em",
  marginBottom: 12,
};

const dealRestaurant = {
  margin: "0 0 18px",
  color: "rgba(245,242,234,0.55)",
  fontSize: 13,
};

const dealPriceRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 12,
  marginBottom: 24,
};

const dealOldPrice = {
  textDecoration: "line-through",
  color: "rgba(245,242,234,0.38)",
  fontSize: 15,
};

const dealNewPrice = {
  color: "#f8e4a5",
  fontSize: 26,
  fontWeight: 800,
};

const dealStockPill = {
  padding: "4px 10px",
  borderRadius: 999,
  background: "rgba(226, 91, 69, 0.15)",
  border: "1px solid rgba(226, 91, 69, 0.4)",
  color: "#ff8c7a",
  fontSize: 11,
  fontWeight: 700,
};

const permissionButtons = {
  display: "flex",
  gap: 10,
};

const cancelButton = {
  flex: 1,
  padding: 13,
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.16)",
  background: "transparent",
  color: "#f5f2ea",
  fontWeight: 700,
  cursor: "pointer",
};

const allowButton = {
  flex: 1,
  padding: 13,
  borderRadius: 10,
  border: "none",
  background: "linear-gradient(110deg, #a98437, #e8cb83, #c6a45a)",
  color: "#080808",
  fontWeight: 800,
  cursor: "pointer",
};