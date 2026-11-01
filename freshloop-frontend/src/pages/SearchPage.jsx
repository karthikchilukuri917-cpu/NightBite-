import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function SearchPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const cuisines = [
    {
      name: "Rolls",
      image:
        "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Pizzas",
      image:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Burger",
      image:
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Tea",
      image:
        "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Chinese",
      image:
        "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Cake",
      image:
        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Dessert",
      image:
        "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "North Indian",
      image:
        "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "South Indian",
      image:
        "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Sandwich",
      image:
        "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=200&q=80",
    },
    {
      name: "Ice cream",
      image:
        "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=200&q=80",
    },
  ];

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(
      `/restaurants?search=${encodeURIComponent(query)}`
    );
  };

  const selectCuisine = (name) => {
    setSearch(name);

    navigate(
      `/restaurants?search=${encodeURIComponent(name)}`
    );
  };

  return (
    <div style={page}>
      {/* ==================================================
          NAVBAR
      ================================================== */}

      <header style={navbar}>
        <button
          type="button"
          style={brand}
          onClick={() => navigate("/")}
        >
          <span style={brandSymbol}>◐</span>
          <span>NIGHTBITE</span>
        </button>

        <nav style={nav}>
          <button
            type="button"
            style={navItem}
            onClick={() => navigate("/restaurants")}
          >
            <span style={navSymbol}>✦</span>

            <span>Offers</span>

            <span style={newBadge}>
              NEW
            </span>
          </button>

          <button
            type="button"
            style={navItem}
            onClick={() => alert("Help section coming soon.")}
          >
            <span style={navSymbol}>?</span>
            <span>Help</span>
          </button>

          <button
            type="button"
            style={navItem}
            onClick={() => navigate("/login")}
          >
            <span style={navSymbol}>♙</span>
            <span>Sign In</span>
          </button>

          <button
            type="button"
            style={navItem}
            onClick={() => navigate("/cart")}
          >
            <span style={navSymbol}>◇</span>

            <span>Cart</span>

            <CartCount />
          </button>
        </nav>
      </header>

      {/* ==================================================
          SEARCH CONTENT
      ================================================== */}

      <main style={content}>
        <form
          style={searchBox}
          onSubmit={handleSearch}
        >
          <input
            autoFocus
            type="text"
            placeholder="Search for restaurants and food"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            style={searchInput}
          />

          <button
            type="submit"
            style={searchButton}
          >
            ⌕
          </button>
        </form>

        {/* ==================================================
            POPULAR CUISINES
        ================================================== */}

        <section style={cuisineSection}>
          <h2 style={heading}>
            Popular Cuisines
          </h2>

          <div style={cuisineList}>
            {cuisines.map((cuisine) => (
              <button
                type="button"
                key={cuisine.name}
                style={cuisineItem}
                onClick={() =>
                  selectCuisine(cuisine.name)
                }
              >
                <div style={imageWrapper}>
                  <img
                    src={cuisine.image}
                    alt={cuisine.name}
                    style={cuisineImage}
                  />
                </div>

                <span style={cuisineName}>
                  {cuisine.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}


/* =========================================================
   CART COUNT
========================================================= */

function CartCount() {
  const cart = JSON.parse(
    localStorage.getItem("cart") || "[]"
  );

  const count = Array.isArray(cart)
    ? cart.length
    : 0;

  return (
    <span style={cartCount}>
      {count}
    </span>
  );
}


/* =========================================================
   PAGE
========================================================= */

const page = {
  minHeight: "100vh",
  background:
    "radial-gradient(circle at 50% 0%, rgba(198,164,90,0.07), transparent 35%), #050505",
  color: "#f5f2ea",
};


/* =========================================================
   NAVBAR
========================================================= */

const navbar = {
  height: 78,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0 42px",
  background: "rgba(5,5,5,0.96)",
  borderBottom:
    "1px solid rgba(255,255,255,0.08)",
};

const brand = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  border: "none",
  background: "transparent",
  color: "#f5f2ea",
  fontSize: 17,
  fontWeight: 850,
  letterSpacing: "0.12em",
  cursor: "pointer",
};

const brandSymbol = {
  color: "#c6a45a",
  fontSize: 27,
};

const nav = {
  display: "flex",
  alignItems: "center",
  gap: 30,
};

const navItem = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: 8,
  border: "none",
  background: "transparent",
  color: "#e7e3d9",
  fontSize: 14,
  fontWeight: 650,
  cursor: "pointer",
};

const navSymbol = {
  color: "#c6a45a",
  fontSize: 19,
};

const newBadge = {
  position: "absolute",
  top: -11,
  right: -22,
  fontSize: 7,
  fontWeight: 900,
  color: "#c6a45a",
  letterSpacing: "0.08em",
};

const cartCount = {
  minWidth: 19,
  height: 19,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  marginLeft: 1,
  borderRadius: "50%",
  background: "#c6a45a",
  color: "#080808",
  fontSize: 10,
  fontWeight: 900,
};


/* =========================================================
   CONTENT
========================================================= */

const content = {
  width: "100%",
  maxWidth: 920,
  margin: "0 auto",
  padding: "48px 20px 80px",
};


/* =========================================================
   SEARCH
========================================================= */

const searchBox = {
  width: "100%",
  height: 52,
  display: "flex",
  alignItems: "center",
  border:
    "1px solid rgba(198,164,90,0.32)",
  borderRadius: 5,
  background: "rgba(255,255,255,0.035)",
  boxShadow:
    "0 10px 40px rgba(0,0,0,0.25)",
};

const searchInput = {
  flex: 1,
  height: "100%",
  padding: "0 16px",
  border: "none",
  outline: "none",
  background: "transparent",
  color: "#f5f2ea",
  fontSize: 15,
};

const searchButton = {
  width: 55,
  height: "100%",
  border: "none",
  background: "transparent",
  color: "#c6a45a",
  fontSize: 27,
  cursor: "pointer",
};


/* =========================================================
   CUISINES
========================================================= */

const cuisineSection = {
  marginTop: 45,
};

const heading = {
  margin: "0 0 28px",
  fontSize: 20,
  fontWeight: 750,
  color: "#f5f2ea",
};

const cuisineList = {
  display: "flex",
  alignItems: "flex-start",
  gap: 22,
  overflowX: "auto",
  padding: "0 8px 15px",
  scrollbarWidth: "none",
};

const cuisineItem = {
  flex: "0 0 58px",
  width: 58,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 8,
  padding: 0,
  border: "none",
  background: "transparent",
  color: "#dcd8ce",
  cursor: "pointer",
};

const imageWrapper = {
  width: 55,
  height: 55,
  borderRadius: "50%",
  overflow: "hidden",
  background: "#181818",
  border:
    "1px solid rgba(198,164,90,0.25)",
  boxShadow:
    "0 2px 12px rgba(0,0,0,0.5)",
};

const cuisineImage = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};

const cuisineName = {
  fontSize: 10,
  lineHeight: 1.15,
  textAlign: "center",
  color: "rgba(245,242,234,0.68)",
};