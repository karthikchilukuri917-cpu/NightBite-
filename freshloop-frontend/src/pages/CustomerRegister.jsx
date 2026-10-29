import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

export default function CustomerRegister() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    if (!password) {
      setError("Please enter a password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch(
        `${API_URL}/customer/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,

            user_type: "student",
            student_id: "TEMP",
            college_name: "TEMP",
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(
          data.detail ||
            "Registration failed."
        );

        return;
      }

      /*
       * The backend now automatically logs
       * the newly registered customer in.
       *
       * Store the JWT immediately.
       */
      if (!data.access_token) {
        setError(
          "Registration succeeded, but authentication token was not received."
        );

        return;
      }

      localStorage.setItem(
        "token",
        data.access_token
      );

      /*
       * Store basic customer information
       * for the frontend UI.
       */
      const user = {
        role: "customer",
        name: name.trim(),
        email: email.trim(),
      };

      localStorage.setItem(
        "user",
        JSON.stringify(user)
      );

      /*
       * IMPORTANT:
       * Do NOT navigate to /login.
       *
       * The user is already authenticated.
       */
      navigate("/restaurants");
    } catch (err) {
      console.error(
        "Registration error:",
        err
      );

      setError(
        "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={box}>
      <h2>Create Account</h2>

      {error && (
        <div style={errorBox}>
          {error}
        </div>
      )}

      <form
        onSubmit={handleRegister}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <input
          placeholder="Name"
          value={name}
          onChange={(e) =>
            setName(e.target.value)
          }
        />

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
        />

        <button
          type="submit"
          style={btn}
          disabled={loading}
        >
          {loading
            ? "Creating Account..."
            : "Register"}
        </button>
      </form>
    </div>
  );
}

const box = {
  padding: 40,
  maxWidth: 400,
  margin: "auto",
};

const btn = {
  padding: 12,
  background: "#00ff88",
  border: "none",
  cursor: "pointer",
  fontWeight: "bold",
};

const errorBox = {
  marginBottom: 15,
  padding: 10,
  borderRadius: 8,
  background: "rgba(255, 50, 50, 0.15)",
  border: "1px solid rgba(255, 80, 80, 0.6)",
  color: "#ff8080",
};