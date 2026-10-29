import { useNavigate } from "react-router-dom";

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <main style={page}>

      {/* ==================================================
          HERO
      ================================================== */}

      <section style={hero}>
        <div style={heroGlow}></div>

        <div style={heroContent}>
          <div style={eyebrow}>
            <span style={line}></span>
            ABOUT NIGHTBITE
          </div>

          <h1 style={title}>
            Good food.
            <br />
            <span style={gold}>Better nights.</span>
          </h1>

          <p style={heroText}>
            NightBite is a late-night food platform built around
            something simple — helping good food find another table
            instead of becoming waste.
          </p>
        </div>

        <div style={symbolContainer}>
          <div style={outerRing}></div>
          <div style={innerRing}></div>

          <div style={symbol}>
            <span style={symbolMark}>◐</span>

            <span style={symbolName}>
              NIGHT
              <br />
              BITE
            </span>
          </div>
        </div>
      </section>


      {/* ==================================================
          THE IDEA
      ================================================== */}

      <section style={section}>
        <div style={sectionLabel}>
          01 — THE IDEA
        </div>

        <div style={twoColumn}>
          <h2 style={sectionTitle}>
            When the night gets hungry,
            <br />
            good food shouldn't go to waste.
          </h2>

          <div>
            <p style={paragraph}>
              Restaurants can have quality food left over toward
              the end of the day. At the same time, people are
              still looking for something good to eat late at night.
            </p>

            <p style={paragraph}>
              NightBite brings these two sides together.
              Restaurants can offer their surplus food, while
              customers discover quality meals at better prices.
            </p>
          </div>
        </div>
      </section>


      {/* ==================================================
          HOW IT WORKS
      ================================================== */}

      <section style={section}>
        <div style={sectionLabel}>
          02 — HOW NIGHTBITE WORKS
        </div>

        <h2 style={centerTitle}>
          From surplus to someone's next meal.
        </h2>

        <div style={steps}>

          <Step
            number="01"
            title="Restaurants"
            text="Restaurants list quality surplus food that is available."
          />

          <Step
            number="02"
            title="NightBite"
            text="NightBite makes those offers discoverable to nearby customers."
          />

          <Step
            number="03"
            title="Customers"
            text="Customers discover food, choose an offer and place an order."
          />

          <Step
            number="04"
            title="Another Table"
            text="Good food gets eaten instead of unnecessarily going to waste."
          />

        </div>
      </section>


      {/* ==================================================
          FOR CUSTOMERS / RESTAURANTS
      ================================================== */}

      <section style={section}>
        <div style={sectionLabel}>
          03 — BUILT FOR BOTH SIDES
        </div>

        <div style={cards}>

          <div style={infoCard}>
            <span style={cardNumber}>01</span>

            <h3 style={cardTitle}>
              For Customers
            </h3>

            <p style={paragraph}>
              Discover restaurants and food available around you,
              especially when the night is getting late.
            </p>

            <div style={features}>
              <Feature text="Discover late-night food" />
              <Feature text="Better prices" />
              <Feature text="Student & employee access" />
              <Feature text="Simple ordering" />
            </div>

            <button
              style={cardButton}
              onClick={() => navigate("/customer/type")}
            >
              Explore NightBite →
            </button>
          </div>


          <div style={infoCard}>
            <span style={cardNumber}>02</span>

            <h3 style={cardTitle}>
              For Restaurants
            </h3>

            <p style={paragraph}>
              Turn surplus food into an opportunity while reaching
              customers who are looking for food during the night.
            </p>

            <div style={features}>
              <Feature text="List surplus food" />
              <Feature text="Reduce unnecessary waste" />
              <Feature text="Recover value from inventory" />
              <Feature text="Reach late-night customers" />
            </div>

            <button
              style={cardButton}
              onClick={() =>
                navigate("/restaurant/register")
              }
            >
              Join NightBite →
            </button>
          </div>

        </div>
      </section>


      {/* ==================================================
          VISION
      ================================================== */}

      <section style={visionSection}>
        <div style={visionGlow}></div>

        <div style={visionContent}>
          <div style={sectionLabel}>
            04 — OUR VISION
          </div>

          <h2 style={visionTitle}>
            Make late-night food
            <br />
            <span style={gold}>smarter.</span>
          </h2>

          <p style={visionText}>
            NightBite aims to create a system where restaurants
            can make better use of surplus food and customers can
            discover affordable food when they need it most.
          </p>

          <button
            style={visionButton}
            onClick={() => navigate("/")}
          >
            Back to NightBite
          </button>
        </div>
      </section>


      {/* ==================================================
          FOOTER
      ================================================== */}

      <footer style={footer}>
        <div style={footerBrand}>
          <span style={footerSymbol}>◐</span>
          NIGHTBITE
        </div>

        <span style={footerTagline}>
          Good food. Better nights.
        </span>

        <span style={copyright}>
          © {new Date().getFullYear()} NightBite
        </span>
      </footer>

    </main>
  );
}


/* =========================================================
   SMALL COMPONENTS
========================================================= */

function Step({ number, title, text }) {
  return (
    <div style={step}>
      <div style={stepNumber}>
        {number}
      </div>

      <h3 style={stepTitle}>
        {title}
      </h3>

      <p style={stepText}>
        {text}
      </p>
    </div>
  );
}


function Feature({ text }) {
  return (
    <div style={feature}>
      <span style={featureIcon}>◆</span>
      <span>{text}</span>
    </div>
  );
}


/* =========================================================
   PAGE
========================================================= */

const page = {
  minHeight: "100vh",
  background:
    "radial-gradient(circle at 80% 10%, rgba(198,164,90,0.09), transparent 30%), #050505",
  color: "#f5f2ea",
};


/* =========================================================
   HERO
========================================================= */

const hero = {
  minHeight: "calc(100vh - 70px)",
  maxWidth: 1250,
  margin: "0 auto",
  padding: "90px 45px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 70,
  position: "relative",
};

const heroGlow = {
  position: "absolute",
  width: 450,
  height: 450,
  right: 100,
  top: 70,
  borderRadius: "50%",
  background: "rgba(198,164,90,0.055)",
  filter: "blur(100px)",
};

const heroContent = {
  maxWidth: 700,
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

const line = {
  width: 35,
  height: 1,
  background: "#c6a45a",
};

const title = {
  margin: 0,
  fontSize: "clamp(3.8rem, 7vw, 6.5rem)",
  lineHeight: 0.92,
  letterSpacing: "-0.065em",
};

const gold = {
  color: "#c6a45a",
};

const heroText = {
  maxWidth: 600,
  marginTop: 30,
  color: "rgba(245,242,234,0.55)",
  fontSize: 18,
  lineHeight: 1.75,
};


/* =========================================================
   SYMBOL
========================================================= */

const symbolContainer = {
  width: 400,
  height: 400,
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  position: "relative",
};

const outerRing = {
  position: "absolute",
  width: 390,
  height: 390,
  borderRadius: "50%",
  border: "1px solid rgba(198,164,90,0.10)",
};

const innerRing = {
  position: "absolute",
  width: 310,
  height: 310,
  borderRadius: "50%",
  border: "1px solid rgba(255,255,255,0.08)",
};

const symbol = {
  width: 235,
  height: 235,
  borderRadius: "50%",
  background:
    "radial-gradient(circle at 35% 28%, #e6d3a0, #c6a45a 30%, #80662f 62%, #15120c)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  boxShadow:
    "0 0 80px rgba(198,164,90,0.14), inset -30px -25px 55px rgba(0,0,0,0.55)",
};

const symbolMark = {
  fontSize: 50,
  color: "#090909",
  lineHeight: 1,
  marginBottom: 12,
};

const symbolName = {
  color: "#090909",
  fontSize: 20,
  fontWeight: 900,
  letterSpacing: 5,
  lineHeight: 0.95,
  textAlign: "center",
};


/* =========================================================
   SECTIONS
========================================================= */

const section = {
  maxWidth: 1200,
  margin: "0 auto",
  padding: "100px 45px",
  borderTop: "1px solid rgba(255,255,255,0.07)",
};

const sectionLabel = {
  color: "#c6a45a",
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: "0.2em",
  marginBottom: 30,
};

const twoColumn = {
  display: "grid",
  gridTemplateColumns: "1.1fr 1fr",
  gap: 80,
  alignItems: "start",
};

const sectionTitle = {
  margin: 0,
  fontSize: "clamp(2rem, 4vw, 3.5rem)",
  lineHeight: 1.05,
  letterSpacing: "-0.04em",
};

const paragraph = {
  color: "rgba(245,242,234,0.48)",
  fontSize: 14,
  lineHeight: 1.8,
  marginBottom: 20,
};

const centerTitle = {
  maxWidth: 700,
  margin: "0 auto 55px",
  textAlign: "center",
  fontSize: "clamp(2rem, 4vw, 3.3rem)",
  lineHeight: 1.1,
};


/* =========================================================
   STEPS
========================================================= */

const steps = {
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: 25,
};

const step = {
  padding: "25px 5px",
};

const stepNumber = {
  color: "#c6a45a",
  fontSize: 12,
  fontWeight: 800,
  letterSpacing: "0.1em",
  marginBottom: 20,
};

const stepTitle = {
  fontSize: 17,
  marginBottom: 10,
};

const stepText = {
  color: "rgba(245,242,234,0.42)",
  fontSize: 12,
  lineHeight: 1.7,
};


/* =========================================================
   INFO CARDS
========================================================= */

const cards = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 20,
};

const infoCard = {
  padding: 35,
  borderRadius: 18,
  background: "rgba(255,255,255,0.035)",
  border: "1px solid rgba(255,255,255,0.09)",
  boxShadow: "0 25px 70px rgba(0,0,0,0.25)",
};

const cardNumber = {
  color: "#c6a45a",
  fontSize: 11,
  fontWeight: 800,
};

const cardTitle = {
  fontSize: 26,
  margin: "18px 0 12px",
};

const features = {
  display: "flex",
  flexDirection: "column",
  gap: 10,
  margin: "25px 0",
};

const feature = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  color: "rgba(245,242,234,0.68)",
  fontSize: 12,
};

const featureIcon = {
  color: "#c6a45a",
  fontSize: 7,
};

const cardButton = {
  border: "1px solid rgba(198,164,90,0.45)",
  borderRadius: 10,
  padding: "11px 16px",
  background: "rgba(198,164,90,0.07)",
  color: "#d9bd78",
  fontWeight: 800,
};


/* =========================================================
   VISION
========================================================= */

const visionSection = {
  minHeight: 600,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  padding: "100px 30px",
  position: "relative",
  overflow: "hidden",
  borderTop: "1px solid rgba(255,255,255,0.07)",
};

const visionGlow = {
  position: "absolute",
  width: 500,
  height: 500,
  borderRadius: "50%",
  background: "rgba(198,164,90,0.07)",
  filter: "blur(110px)",
};

const visionContent = {
  maxWidth: 700,
  position: "relative",
  zIndex: 1,
};

const visionTitle = {
  margin: 0,
  fontSize: "clamp(3rem, 6vw, 5.5rem)",
  lineHeight: 0.95,
  letterSpacing: "-0.055em",
};

const visionText = {
  maxWidth: 570,
  margin: "28px auto",
  color: "rgba(245,242,234,0.48)",
  fontSize: 15,
  lineHeight: 1.8,
};

const visionButton = {
  padding: "13px 22px",
  borderRadius: 11,
  border: "1px solid rgba(198,164,90,0.5)",
  background: "#c6a45a",
  color: "#080808",
  fontWeight: 800,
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
  borderTop: "1px solid rgba(255,255,255,0.07)",
};

const footerBrand = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 14,
  fontWeight: 800,
  letterSpacing: "0.1em",
};

const footerSymbol = {
  color: "#c6a45a",
  fontSize: 20,
};

const footerTagline = {
  color: "rgba(255,255,255,0.35)",
  fontSize: 11,
};

const copyright = {
  color: "rgba(255,255,255,0.25)",
  fontSize: 10,
};


/* =========================================================
   RESPONSIVE
========================================================= */

if (typeof document !== "undefined") {
  const styleId = "nightbite-about-responsive";

  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");

    style.id = styleId;

    style.innerHTML = `
      @media (max-width: 900px) {

        .nightbite-about-hero {
          flex-direction: column !important;
          text-align: center !important;
        }

        .nightbite-about-two-column {
          grid-template-columns: 1fr !important;
          gap: 35px !important;
        }

        .nightbite-about-steps {
          grid-template-columns: 1fr 1fr !important;
        }

        .nightbite-about-cards {
          grid-template-columns: 1fr !important;
        }
      }

      @media (max-width: 600px) {

        .nightbite-about-hero {
          padding: 65px 20px !important;
        }

        .nightbite-about-symbol {
          width: 300px !important;
          height: 300px !important;
        }

        .nightbite-about-steps {
          grid-template-columns: 1fr !important;
        }

        .nightbite-about-footer {
          flex-direction: column !important;
          text-align: center !important;
        }
      }
    `;

    document.head.appendChild(style);
  }
}