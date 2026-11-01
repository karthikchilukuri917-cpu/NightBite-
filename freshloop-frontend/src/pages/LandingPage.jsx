import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LandingPage() {
  const navigate = useNavigate();

  const [address, setAddress] = useState("");
  const [draftAddress, setDraftAddress] = useState("");

  const [showLocation, setShowLocation] = useState(false);
  const [showLocationPermission, setShowLocationPermission] = useState(false);
  const [loading, setLoading] = useState(false);

  /* ======================================================
     AUTO REDIRECT
  ====================================================== */

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user) return;

    if (user.role === "restaurant") {
      navigate("/restaurant/dashboard", { replace: true });
    } else if (user.role === "customer") {
      navigate("/restaurants", { replace: true });
    }
  }, [navigate]);

  /* ======================================================
     SEARCH PAGE
  ====================================================== */

  const openSearch = () => {
    navigate("/search");
  };

  /* ======================================================
     LOCATION
  ====================================================== */

  const requestCurrentLocation = () => {
    /*
      We deliberately DON'T access geolocation immediately.

      The user first sees our confirmation dialog.
      Only after they click "Allow Location" do we call
      navigator.geolocation.
    */

    setShowLocationPermission(true);
  };

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      setShowLocationPermission(false);
      return;
    }

    setLoading(true);
    setShowLocationPermission(false);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );

          const data = await res.json();

          const detectedAddress =
            data.display_name || `${latitude}, ${longitude}`;

          setDraftAddress(detectedAddress);
        } catch {
          setDraftAddress(`${latitude}, ${longitude}`);
        }

        setLoading(false);
      },
      () => {
        alert(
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
    if (!draftAddress.trim()) {
      alert("Please enter your delivery address.");
      return;
    }

    const confirmedAddress = draftAddress.trim();

    localStorage.setItem("address", confirmedAddress);
    setAddress(confirmedAddress);
    setShowLocation(false);
  };

  return (
    <main style={page}>
      {/* ==================================================
          HERO
      ================================================== */}

      <section
        style={hero}
        className="nightbite-hero"
      >
        <div style={heroGlow}></div>

        <div
          style={heroContent}
          className="nightbite-hero-content"
        >
          <div
            style={eyebrow}
            className="nightbite-eyebrow"
          >
            <span style={eyebrowLine}></span>
            LATE-NIGHT FOOD, REIMAGINED
          </div>

          <h1 style={heroTitle}>
            Good food.
            <br />
            <span style={goldText}>Better nights.</span>
          </h1>

          <p style={heroDescription}>
            Discover quality surplus food from nearby restaurants at
            prices worth staying up for.
          </p>

          {/* ==================================================
              LOCATION + SEARCH
          ================================================== */}

          <div
            style={searchArea}
            className="nightbite-search-area"
          >
            {/* LOCATION */}

            <div style={locationWrapper} className="nightbite-location-wrapper">
              <button
                type="button"
                style={locationButton}
                onClick={() => setShowLocation(!showLocation)}
              >
                <span style={locationIcon}>⌖</span>

                <span style={locationContent}>
                  <span style={locationLabel}>
                    DELIVERY LOCATION
                  </span>

                  <span style={locationValue}>
                    {address
                      ? address.length > 34
                        ? `${address.substring(0, 34)}...`
                        : address
                      : "Choose your location"}
                  </span>
                </span>

                <span style={locationArrow}>
                  {showLocation ? "⌃" : "›"}
                </span>
              </button>

              {/* ==================================================
                  LOCATION PANEL
              ================================================== */}

              {showLocation && (
                <div style={locationPanel}>
                  <h3 style={locationTitle}>
                    Where should we deliver?
                  </h3>

                  <p style={locationDescription}>
                    Enter your delivery address first. You can also
                    choose to use your current location.
                  </p>

                  {/* MANUAL ADDRESS FIRST */}

                  <textarea
                    value={draftAddress}
                    onChange={(event) =>
                      setDraftAddress(event.target.value)
                    }
                    placeholder="Enter your delivery address..."
                    style={locationInput}
                  />

                  {/* CURRENT LOCATION BELOW INPUT */}

                  <button
                    type="button"
                    style={currentLocationButton}
                    onClick={requestCurrentLocation}
                    disabled={loading}
                  >
                    <span style={currentLocationIcon}>
                      ◎
                    </span>

                    <span>
                      {loading
                        ? "Detecting location..."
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

            {/* SEARCH */}

            <button
              type="button"
              style={searchBox}
              onClick={openSearch}
            >
              <span style={searchIcon}>⌕</span>

              <span style={searchPlaceholder}>
                Search food or restaurants...
              </span>

              <span style={searchArrow}>→</span>
            </button>
          </div>

          {/* ==================================================
              EXPLORE
          ================================================== */}

          <div
            style={exploreArea}
            className="nightbite-explore"
          >
            <button
              type="button"
              style={exploreButton}
              onClick={() => navigate("/customer/type")}
            >
              <span style={exploreIcon}>◐</span>

              <span>
                Explore NightBite
              </span>

              <span style={exploreArrow}>
                →
              </span>
            </button>

            <p style={exploreHint}>
              Choose your customer type and discover tonight's deals.
            </p>
          </div>
        </div>

        {/* ==================================================
            HERO SYMBOL
        ================================================== */}

        <div
          style={heroVisual}
          className="nightbite-hero-visual"
        >
          <div
            style={outerRing}
            className="nightbite-outer-ring"
          ></div>

          <div
            style={middleRing}
            className="nightbite-middle-ring"
          ></div>

          <div
            style={nightbiteSymbol}
            className="nightbite-moon"
          >
            <div style={symbolMark}>◐</div>

            <div style={symbolText}>
              NIGHT
              <br />
              BITE
            </div>
          </div>

          <div
            style={{ ...floatingCard, ...topCard }}
            className="nightbite-floating-card"
          >
            <span style={floatingIcon}>✦</span>

            <span>
              <strong style={floatingTitle}>
                Late Night
              </strong>

              <small style={floatingText}>
                11 PM — 3 AM
              </small>
            </span>
          </div>

          <div
            style={{ ...floatingCard, ...bottomCard }}
            className="nightbite-floating-card"
          >
            <span style={floatingIcon}>◈</span>

            <span>
              <strong style={floatingTitle}>
                Smart Savings
              </strong>

              <small style={floatingText}>
                Quality food. Less waste.
              </small>
            </span>
          </div>
        </div>
      </section>

      {/* ==================================================
          VALUE STRIP
      ================================================== */}

      <section
        style={valueStrip}
        className="nightbite-value-strip"
      >
        <ValueItem
          icon="◈"
          title="Restaurant Surplus"
          text="Quality food that deserves another table."
        />

        <div style={stripDivider} className="nightbite-strip-divider"></div>

        <ValueItem
          icon="◇"
          title="Better Prices"
          text="Great meals without the usual price."
        />

        <div style={stripDivider} className="nightbite-strip-divider"></div>

        <ValueItem
          icon="◐"
          title="Late-Night Focus"
          text="Built for when the night gets hungry."
        />
      </section>

      {/* ==================================================
          FOOTER
      ================================================== */}

      <footer
        style={footer}
        className="nightbite-footer"
      >
        <div style={footerBrand}>
          <span style={footerSymbol}>◐</span>
          NIGHTBITE
        </div>

        <span style={footerTagline}>
          Good food. Better nights.
        </span>

        <span style={footerCopyright}>
          © {new Date().getFullYear()} NightBite
        </span>
      </footer>

      {/* ==================================================
          LOCATION PERMISSION CONFIRMATION
      ================================================== */}

      {showLocationPermission && (
        <div style={permissionOverlay}>
          <div style={permissionCard}>
            <div style={permissionSymbol}>◎</div>

            <h2 style={permissionTitle}>
              Use your current location?
            </h2>

            <p style={permissionText}>
              NightBite needs your location to find restaurants
              and food available near you.
            </p>

            <div style={permissionButtons}>
              <button
                type="button"
                style={cancelButton}
                onClick={() =>
                  setShowLocationPermission(false)
                }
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


/* =========================================================
   SMALL COMPONENT
========================================================= */

function ValueItem({ icon, title, text }) {
  return (
    <div style={valueItem}>
      <span style={valueIcon}>{icon}</span>

      <div>
        <strong style={valueTitle}>{title}</strong>

        <p style={valueText}>{text}</p>
      </div>
    </div>
  );
}


/* =========================================================
   PAGE
========================================================= */

const page = {
  minHeight: "100vh",
  background:
    "radial-gradient(circle at 72% 28%, rgba(198,164,90,0.10), transparent 30%), radial-gradient(circle at 15% 5%, rgba(255,255,255,0.05), transparent 25%), #050505",
  color: "#f5f2ea",
  overflow: "hidden",
};


/* =========================================================
   HERO
========================================================= */

const hero = {
  minHeight: "calc(100vh - 70px)",
  maxWidth: 1320,
  margin: "0 auto",
  padding: "85px 50px 70px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 60,
  position: "relative",
};

const heroGlow = {
  position: "absolute",
  width: 500,
  height: 500,
  right: 80,
  top: 60,
  borderRadius: "50%",
  background: "rgba(198,164,90,0.06)",
  filter: "blur(100px)",
  pointerEvents: "none",
};

const heroContent = {
  maxWidth: 690,
  position: "relative",
  zIndex: 2,
};

const eyebrow = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  color: "#c6a45a",
  fontSize: 11,
  fontWeight: 800,
  letterSpacing: "0.2em",
  marginBottom: 25,
};

const eyebrowLine = {
  width: 35,
  height: 1,
  background: "#c6a45a",
};

const heroTitle = {
  fontSize: "clamp(4rem, 7vw, 7rem)",
  lineHeight: 0.91,
  letterSpacing: "-0.065em",
  fontWeight: 800,
  margin: 0,
};

const goldText = {
  color: "#c6a45a",
};

const heroDescription = {
  maxWidth: 580,
  color: "rgba(245,242,234,0.58)",
  fontSize: 18,
  lineHeight: 1.7,
  margin: "30px 0 34px",
};


/* =========================================================
   LOCATION + SEARCH
========================================================= */

const searchArea = {
  display: "flex",
  gap: 10,
  maxWidth: 680,
};

const locationWrapper = {
  position: "relative",
  minWidth: 220,
};

const locationButton = {
  width: "100%",
  minWidth: 220,
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "12px 14px",
  borderRadius: 13,
  border: "1px solid rgba(198,164,90,0.25)",
  background: "rgba(255,255,255,0.045)",
  color: "white",
  textAlign: "left",
};

const locationIcon = {
  fontSize: 24,
  color: "#c6a45a",
};

const locationContent = {
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minWidth: 0,
};

const locationLabel = {
  fontSize: 9,
  color: "rgba(255,255,255,0.38)",
  letterSpacing: "0.12em",
  fontWeight: 800,
};

const locationValue = {
  fontSize: 12,
  marginTop: 3,
  color: "rgba(255,255,255,0.8)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const locationArrow = {
  color: "#c6a45a",
  fontSize: 22,
};

const locationPanel = {
  position: "absolute",
  top: "calc(100% + 10px)",
  left: 0,
  width: 350,
  padding: 20,
  borderRadius: 17,
  background: "rgba(12,12,12,0.98)",
  border: "1px solid rgba(198,164,90,0.30)",
  boxShadow: "0 25px 70px rgba(0,0,0,0.75)",
  backdropFilter: "blur(20px)",
  zIndex: 50,
};

const locationTitle = {
  margin: 0,
  fontSize: 16,
  fontWeight: 800,
};

const locationDescription = {
  margin: "7px 0 16px",
  color: "rgba(255,255,255,0.45)",
  fontSize: 11,
  lineHeight: 1.5,
};

const locationInput = {
  width: "100%",
  minHeight: 85,
  padding: 13,
  borderRadius: 11,
  border: "1px solid rgba(255,255,255,0.13)",
  outline: "none",
  background: "rgba(255,255,255,0.055)",
  color: "white",
  resize: "none",
  fontSize: 12,
};

const currentLocationButton = {
  width: "100%",
  marginTop: 10,
  padding: "12px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  borderRadius: 10,
  border: "1px solid rgba(198,164,90,0.35)",
  background: "rgba(198,164,90,0.08)",
  color: "#d8bd78",
  fontWeight: 700,
  cursor: "pointer",
};

const currentLocationIcon = {
  fontSize: 18,
};

const confirmLocationButton = {
  width: "100%",
  marginTop: 10,
  padding: "12px",
  border: "none",
  borderRadius: 10,
  background: "#c6a45a",
  color: "#080808",
  fontWeight: 800,
  cursor: "pointer",
};

const searchBox = {
  flex: 1,
  display: "flex",
  alignItems: "center",
  minWidth: 0,
  padding: "5px 12px 5px 15px",
  borderRadius: 13,
  border: "1px solid rgba(198,164,90,0.20)",
  background: "rgba(255,255,255,0.045)",
  color: "white",
  textAlign: "left",
  cursor: "pointer",
};

const searchIcon = {
  fontSize: 25,
  color: "#bcb7ab",
};

const searchPlaceholder = {
  flex: 1,
  padding: "11px 10px",
  color: "rgba(255,255,255,0.48)",
  fontSize: 13,
};

const searchArrow = {
  color: "#c6a45a",
  fontSize: 18,
};


/* =========================================================
   EXPLORE
========================================================= */

const exploreArea = {
  marginTop: 27,
};

const exploreButton = {
  display: "inline-flex",
  alignItems: "center",
  gap: 14,
  padding: "15px 22px",
  borderRadius: 13,
  border: "1px solid rgba(198,164,90,0.55)",
  background: "rgba(198,164,90,0.08)",
  color: "#e2c982",
  fontWeight: 800,
  fontSize: 14,
};

const exploreIcon = {
  fontSize: 21,
};

const exploreArrow = {
  fontSize: 18,
};

const exploreHint = {
  marginTop: 9,
  marginLeft: 3,
  color: "rgba(255,255,255,0.32)",
  fontSize: 10,
};


/* =========================================================
   NIGHTBITE SYMBOL
========================================================= */

const heroVisual = {
  width: 470,
  height: 470,
  flexShrink: 0,
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const outerRing = {
  position: "absolute",
  width: 450,
  height: 450,
  borderRadius: "50%",
  border: "1px solid rgba(198,164,90,0.09)",
};

const middleRing = {
  position: "absolute",
  width: 360,
  height: 360,
  borderRadius: "50%",
  border: "1px solid rgba(255,255,255,0.09)",
};

const nightbiteSymbol = {
  width: 275,
  height: 275,
  borderRadius: "50%",
  background:
    "radial-gradient(circle at 35% 28%, #e6d3a0 0%, #c6a45a 25%, #80662f 57%, #17130b 100%)",
  boxShadow:
    "0 0 80px rgba(198,164,90,0.15), inset -35px -30px 65px rgba(0,0,0,0.5)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  position: "relative",
  zIndex: 1,
};

const symbolMark = {
  fontSize: 55,
  lineHeight: 1,
  marginBottom: 12,
  color: "#080808",
};

const symbolText = {
  color: "#080808",
  fontWeight: 900,
  fontSize: 23,
  lineHeight: 0.92,
  letterSpacing: 5,
  textAlign: "center",
};


/* =========================================================
   FLOATING CARDS
========================================================= */

const floatingCard = {
  position: "absolute",
  zIndex: 3,
  display: "flex",
  alignItems: "center",
  gap: 11,
  padding: "13px 16px",
  borderRadius: 14,
  background: "rgba(15,15,15,0.82)",
  border: "1px solid rgba(255,255,255,0.11)",
  backdropFilter: "blur(15px)",
  boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
};

const topCard = {
  top: 55,
  right: -5,
};

const bottomCard = {
  bottom: 45,
  left: -5,
};

const floatingIcon = {
  color: "#c6a45a",
  fontSize: 20,
};

const floatingTitle = {
  display: "block",
  fontSize: 12,
};

const floatingText = {
  display: "block",
  marginTop: 3,
  color: "rgba(255,255,255,0.4)",
  fontSize: 9,
};


/* =========================================================
   VALUE STRIP
========================================================= */

const valueStrip = {
  maxWidth: 1200,
  margin: "0 auto",
  padding: "28px 35px",
  borderTop: "1px solid rgba(255,255,255,0.08)",
  borderBottom: "1px solid rgba(255,255,255,0.08)",
  display: "grid",
  gridTemplateColumns: "1fr auto 1fr auto 1fr",
  alignItems: "center",
  gap: 25,
};

const valueItem = {
  display: "flex",
  alignItems: "center",
  gap: 14,
};

const valueIcon = {
  color: "#c6a45a",
  fontSize: 24,
};

const valueTitle = {
  display: "block",
  fontSize: 12,
};

const valueText = {
  color: "rgba(255,255,255,0.38)",
  fontSize: 10,
  lineHeight: 1.4,
  marginTop: 4,
};

const stripDivider = {
  width: 1,
  height: 35,
  background: "rgba(255,255,255,0.1)",
};


/* =========================================================
   FOOTER
========================================================= */

const footer = {
  maxWidth: 1200,
  margin: "0 auto",
  padding: "35px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 20,
};

const footerBrand = {
  display: "flex",
  alignItems: "center",
  gap: 7,
  fontWeight: 800,
  fontSize: 14,
  letterSpacing: "0.08em",
};

const footerSymbol = {
  color: "#c6a45a",
  fontSize: 20,
};

const footerTagline = {
  color: "rgba(255,255,255,0.35)",
  fontSize: 11,
};

const footerCopyright = {
  color: "rgba(255,255,255,0.25)",
  fontSize: 10,
};


/* =========================================================
   LOCATION PERMISSION MODAL
========================================================= */

const permissionOverlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.78)",
  backdropFilter: "blur(8px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 20,
  zIndex: 100,
};

const permissionCard = {
  width: "100%",
  maxWidth: 390,
  padding: 30,
  borderRadius: 20,
  background: "#11110f",
  border: "1px solid rgba(198,164,90,0.35)",
  boxShadow: "0 30px 100px rgba(0,0,0,0.8)",
  textAlign: "center",
};

const permissionSymbol = {
  fontSize: 42,
  color: "#c6a45a",
  marginBottom: 12,
};

const permissionTitle = {
  margin: 0,
  fontSize: 21,
};

const permissionText = {
  margin: "12px 0 25px",
  color: "rgba(255,255,255,0.52)",
  fontSize: 13,
  lineHeight: 1.6,
};

const permissionButtons = {
  display: "flex",
  gap: 10,
};

const cancelButton = {
  flex: 1,
  padding: "12px",
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.14)",
  background: "transparent",
  color: "white",
  fontWeight: 700,
};

const allowButton = {
  flex: 1,
  padding: "12px",
  borderRadius: 10,
  border: "none",
  background: "#c6a45a",
  color: "#090909",
  fontWeight: 800,
};


/* =========================================================
   RESPONSIVE
========================================================= */

if (typeof document !== "undefined") {
  const styleId = "nightbite-landing-responsive";

  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");

    style.id = styleId;

    style.innerHTML = `
      @media (max-width: 1050px) {
        .nightbite-hero {
          gap: 25px !important;
        }

        .nightbite-hero-visual {
          width: 390px !important;
          height: 390px !important;
        }
      }

      @media (max-width: 850px) {
        .nightbite-hero {
          flex-direction: column !important;
          text-align: center !important;
          padding-top: 65px !important;
        }

        .nightbite-hero-content {
          max-width: 700px !important;
        }

        .nightbite-eyebrow {
          justify-content: center !important;
        }

        .nightbite-search-area {
          flex-direction: column !important;
          max-width: 600px !important;
          margin: 0 auto !important;
        }

        .nightbite-location-wrapper {
          width: 100% !important;
        }

        .nightbite-explore {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
        }

        .nightbite-hero-visual {
          width: 350px !important;
          height: 350px !important;
          margin-top: 30px !important;
        }

        .nightbite-value-strip {
          grid-template-columns: 1fr !important;
        }

        .nightbite-strip-divider {
          width: 100% !important;
          height: 1px !important;
        }
      }

      @media (max-width: 600px) {
        .nightbite-hero {
          padding-left: 20px !important;
          padding-right: 20px !important;
        }

        .nightbite-hero-visual {
          width: 290px !important;
          height: 290px !important;
        }

        .nightbite-outer-ring {
          width: 285px !important;
          height: 285px !important;
        }

        .nightbite-middle-ring {
          width: 240px !important;
          height: 240px !important;
        }

        .nightbite-moon {
          width: 205px !important;
          height: 205px !important;
        }

        .nightbite-floating-card {
          display: none !important;
        }

        .nightbite-footer {
          flex-direction: column !important;
          text-align: center !important;
        }
      }
    `;

    document.head.appendChild(style);
  }
}