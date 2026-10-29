import { useNavigate } from "react-router-dom";

export default function RestaurantPage() {
  const navigate = useNavigate();

  return (
    <div style={page}>
      {/* HERO */}
      <section style={hero}>
        <div style={heroContent}>
          <div style={eyebrow}>FOR RESTAURANTS</div>

          <h1 style={heroTitle}>
            Turn your surplus
            <br />
            into <span style={goldText}>opportunity.</span>
          </h1>

          <p style={heroDescription}>
            NightBite helps restaurants give suitable surplus food another
            chance by connecting it with nearby customers looking for
            affordable late-night food.
          </p>

          <div style={heroActions}>
            <button
              style={primaryButton}
              onClick={() => navigate("/restaurant/register")}
            >
              Join NightBite
            </button>

            <button
              style={secondaryButton}
              onClick={() => navigate("/restaurant/login")}
            >
              Restaurant Sign In
            </button>
          </div>
        </div>

        <div style={heroVisual}>
          <div style={restaurantCard}>
            <div style={symbol}>◐</div>

            <div style={cardLabel}>NIGHTBITE</div>

            <div style={cardTitle}>Your food.</div>
            <div style={cardTitle}>Another chance.</div>

            <div style={cardLine} />

            <div style={cardBottom}>
              <span>Restaurant Partner</span>
              <span>✦</span>
            </div>
          </div>
        </div>
      </section>

      {/* WHY NIGHTBITE */}
      <section style={section}>
        <div style={sectionHeader}>
          <div style={eyebrow}>WHY NIGHTBITE</div>

          <h2 style={sectionTitle}>
            Make more of what
            <br />
            your kitchen already has.
          </h2>

          <p style={sectionDescription}>
            Instead of letting suitable surplus food go unused, NightBite
            creates a way for restaurants to make it available to customers.
          </p>
        </div>

        <div style={benefitGrid}>
          <Benefit
            number="01"
            title="Reduce avoidable waste"
            text="Give suitable surplus food an opportunity to reach someone instead of going unused."
          />

          <Benefit
            number="02"
            title="Recover value"
            text="Turn suitable surplus into an additional opportunity for your restaurant."
          />

          <Benefit
            number="03"
            title="Reach nearby customers"
            text="Connect your restaurant with customers looking for food around them."
          />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={darkSection}>
        <div style={sectionHeader}>
          <div style={eyebrow}>HOW IT WORKS</div>

          <h2 style={sectionTitle}>
            Simple for your
            <br />
            restaurant.
          </h2>
        </div>

        <div style={steps}>
          <Step
            number="01"
            title="List your surplus"
            text="Make suitable surplus food available through NightBite."
          />

          <Step
            number="02"
            title="Customers discover it"
            text="Nearby customers can discover available food through the platform."
          />

          <Step
            number="03"
            title="Receive the order"
            text="Customers place their order through NightBite."
          />

          <Step
            number="04"
            title="Give food another chance"
            text="Suitable food reaches a customer instead of being left unused."
          />
        </div>
      </section>

      {/* CTA */}
      <section style={partnerSection}>
        <div style={partnerBox}>
          <div>
            <div style={eyebrow}>BECOME A PARTNER</div>

            <h2 style={partnerTitle}>
              Your kitchen can be
              <br />
              part of something bigger.
            </h2>

            <p style={partnerText}>
              Join NightBite and create another path for suitable surplus food
              while reaching customers around your restaurant.
            </p>
          </div>

          <button
            style={primaryButton}
            onClick={() => navigate("/restaurant/register")}
          >
            Join NightBite →
          </button>
        </div>
      </section>

      {/* SIGN IN */}
      <section style={finalSection}>
        <div style={eyebrow}>ALREADY A PARTNER?</div>

        <h2 style={finalTitle}>
          Welcome back to
          <br />
          <span style={goldText}>NightBite.</span>
        </h2>

        <button
          style={secondaryButton}
          onClick={() => navigate("/restaurant/login")}
        >
          Restaurant Sign In →
        </button>
      </section>
    </div>
  );
}

/* =========================
   SMALL COMPONENTS
========================= */

function Benefit({ number, title, text }) {
  return (
    <div style={benefitCard}>
      <div style={numberStyle}>{number}</div>

      <h3 style={cardTitleSmall}>{title}</h3>

      <p style={cardText}>{text}</p>
    </div>
  );
}

function Step({ number, title, text }) {
  return (
    <div style={step}>
      <div style={stepNumber}>{number}</div>

      <div>
        <h3 style={stepTitle}>{title}</h3>

        <p style={stepText}>{text}</p>
      </div>
    </div>
  );
}

/* =========================
   PAGE
========================= */

const page = {
  minHeight: "100vh",
  background: "#050505",
  color: "#f5f2ea",
};

/* =========================
   HERO
========================= */

const hero = {
  minHeight: "calc(100vh - 80px)",
  display: "grid",
  gridTemplateColumns: "1.1fr 0.9fr",
  alignItems: "center",
  gap: 60,
  padding: "100px 9vw 90px",
  borderBottom: "1px solid rgba(198,164,90,0.16)",
};

const heroContent = {
  maxWidth: 720,
};

const eyebrow = {
  color: "#c6a45a",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.22em",
  marginBottom: 22,
};

const heroTitle = {
  fontSize: "clamp(48px, 6vw, 82px)",
  lineHeight: 1.02,
  letterSpacing: "-0.045em",
  margin: 0,
  fontWeight: 700,
};

const goldText = {
  color: "#c6a45a",
};

const heroDescription = {
  marginTop: 30,
  maxWidth: 620,
  color: "#aaa79f",
  fontSize: 18,
  lineHeight: 1.75,
};

const heroActions = {
  display: "flex",
  gap: 14,
  marginTop: 38,
  flexWrap: "wrap",
};

const primaryButton = {
  border: "1px solid #c6a45a",
  background: "#c6a45a",
  color: "#080808",
  padding: "15px 25px",
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 15,
  cursor: "pointer",
};

const secondaryButton = {
  border: "1px solid rgba(198,164,90,0.55)",
  background: "transparent",
  color: "#f5f2ea",
  padding: "15px 25px",
  borderRadius: 8,
  fontWeight: 600,
  fontSize: 15,
  cursor: "pointer",
};

const heroVisual = {
  display: "flex",
  justifyContent: "center",
};

const restaurantCard = {
  width: "min(390px, 80vw)",
  minHeight: 460,
  padding: 38,
  borderRadius: 24,
  background:
    "linear-gradient(145deg, rgba(198,164,90,0.13), rgba(255,255,255,0.025))",
  border: "1px solid rgba(198,164,90,0.35)",
  boxShadow: "0 30px 100px rgba(0,0,0,0.55)",
  display: "flex",
  flexDirection: "column",
  justifyContent: "flex-end",
};

const symbol = {
  width: 58,
  height: 58,
  borderRadius: "50%",
  border: "1px solid #c6a45a",
  color: "#c6a45a",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 28,
  marginBottom: "auto",
};

const cardLabel = {
  fontSize: 11,
  letterSpacing: "0.25em",
  color: "#8e8b84",
  marginBottom: 18,
};

const cardTitle = {
  fontSize: 35,
  lineHeight: 1.08,
  fontWeight: 600,
};

const cardLine = {
  width: "100%",
  height: 1,
  background: "rgba(198,164,90,0.3)",
  margin: "30px 0 20px",
};

const cardBottom = {
  display: "flex",
  justifyContent: "space-between",
  color: "#9b9891",
  fontSize: 13,
};

/* =========================
   GENERAL SECTION
========================= */

const section = {
  padding: "120px 9vw",
  background: "#080808",
};

const sectionHeader = {
  maxWidth: 720,
};

const sectionTitle = {
  fontSize: "clamp(38px, 5vw, 64px)",
  lineHeight: 1.05,
  letterSpacing: "-0.04em",
  margin: 0,
};

const sectionDescription = {
  color: "#98958e",
  fontSize: 17,
  lineHeight: 1.7,
  marginTop: 25,
  maxWidth: 650,
};

/* =========================
   BENEFITS
========================= */

const benefitGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 1fr)",
  gap: 20,
  marginTop: 70,
};

const benefitCard = {
  minHeight: 240,
  padding: 30,
  border: "1px solid rgba(255,255,255,0.09)",
  borderRadius: 16,
  background: "#0d0d0d",
};

const numberStyle = {
  color: "#c6a45a",
  fontSize: 12,
  letterSpacing: "0.15em",
  marginBottom: 50,
};

const cardTitleSmall = {
  fontSize: 21,
  margin: 0,
  fontWeight: 600,
};

const cardText = {
  color: "#85827b",
  lineHeight: 1.65,
  fontSize: 14,
  marginTop: 13,
};

/* =========================
   HOW IT WORKS
========================= */

const darkSection = {
  padding: "120px 9vw",
  background: "#050505",
  borderTop: "1px solid rgba(255,255,255,0.05)",
  borderBottom: "1px solid rgba(255,255,255,0.05)",
};

const steps = {
  display: "grid",
  gridTemplateColumns: "repeat(2, 1fr)",
  gap: 1,
  marginTop: 70,
  borderTop: "1px solid rgba(198,164,90,0.2)",
};

const step = {
  display: "flex",
  gap: 28,
  padding: "35px 20px",
  borderBottom: "1px solid rgba(255,255,255,0.08)",
};

const stepNumber = {
  color: "#c6a45a",
  fontSize: 13,
  minWidth: 35,
};

const stepTitle = {
  margin: 0,
  fontSize: 20,
  fontWeight: 600,
};

const stepText = {
  marginTop: 10,
  color: "#85827b",
  lineHeight: 1.6,
  fontSize: 14,
  maxWidth: 430,
};

/* =========================
   PARTNER CTA
========================= */

const partnerSection = {
  padding: "100px 9vw",
  background: "#080808",
};

const partnerBox = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 40,
  padding: "55px",
  borderRadius: 20,
  border: "1px solid rgba(198,164,90,0.25)",
  background:
    "linear-gradient(120deg, rgba(198,164,90,0.09), rgba(255,255,255,0.02))",
};

const partnerTitle = {
  fontSize: "clamp(32px, 4vw, 52px)",
  lineHeight: 1.05,
  margin: 0,
};

const partnerText = {
  maxWidth: 600,
  color: "#8e8b84",
  lineHeight: 1.7,
  marginTop: 20,
};

/* =========================
   FINAL
========================= */

const finalSection = {
  padding: "130px 20px",
  textAlign: "center",
  background: "#050505",
};

const finalTitle = {
  fontSize: "clamp(45px, 6vw, 75px)",
  lineHeight: 1,
  letterSpacing: "-0.04em",
  margin: "0 0 35px",
};