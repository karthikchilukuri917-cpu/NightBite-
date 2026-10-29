import { useState } from "react";

export default function SupportChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");

  const [messages, setMessages] = useState([
    {
      text: "👋 Hi! How can I help you?",
      from: "bot",
    },
  ]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const message = input.trim();

    setMessages((prev) => [
      ...prev,
      {
        text: message,
        from: "user",
      },
    ]);

    setInput("");

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/chat/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message,
          }),
        }
      );

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          text: data.reply || "I couldn't process that request.",
          from: "bot",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          text: "⚠️ Server error",
          from: "bot",
        },
      ]);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((prev) => !prev)}
        style={chatBtn}
      >
        💬
      </button>

      {open && (
        <div style={box}>
          <div style={header}>
            <span>NightBite Support</span>

            <button
              onClick={() => setOpen(false)}
              style={close}
            >
              ✕
            </button>
          </div>

          <div style={messagesBox}>
            {messages.map((message, index) => (
              <div
                key={index}
                style={{
                  ...msg,
                  alignSelf:
                    message.from === "user"
                      ? "flex-end"
                      : "flex-start",
                  background:
                    message.from === "user"
                      ? "#c6a45a"
                      : "#222",
                  color:
                    message.from === "user"
                      ? "#080808"
                      : "#fff",
                }}
              >
                {message.text}
              </div>
            ))}
          </div>

          <div style={inputArea}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  sendMessage();
                }
              }}
              placeholder="Type a message..."
              style={inputStyle}
            />

            <button
              onClick={sendMessage}
              style={send}
            >
              →
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* =========================
   STYLES
========================= */

const chatBtn = {
  position: "fixed",
  bottom: 20,
  right: 90,
  width: 55,
  height: 55,
  borderRadius: "50%",
  border: "1px solid rgba(198,164,90,0.55)",
  fontSize: 23,
  background: "#0d0d0d",
  color: "#c6a45a",
  cursor: "pointer",
  boxShadow: "0 12px 30px rgba(0,0,0,0.55)",
  zIndex: 1000,
};

const box = {
  position: "fixed",
  bottom: 90,
  right: 20,
  width: 320,
  height: 420,
  background: "#111",
  borderRadius: 16,
  display: "flex",
  flexDirection: "column",
  border: "1px solid rgba(198,164,90,0.3)",
  boxShadow: "0 20px 60px rgba(0,0,0,0.7)",
  overflow: "hidden",
  zIndex: 1000,
};

const header = {
  padding: 14,
  background: "#15130f",
  color: "#d8bb77",
  fontWeight: "bold",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const close = {
  border: "none",
  background: "transparent",
  color: "#aaa",
  cursor: "pointer",
};

const messagesBox = {
  flex: 1,
  padding: 12,
  display: "flex",
  flexDirection: "column",
  gap: 8,
  overflowY: "auto",
};

const msg = {
  padding: "8px 12px",
  borderRadius: 12,
  maxWidth: "75%",
};

const inputArea = {
  display: "flex",
  padding: 10,
  borderTop: "1px solid #333",
};

const inputStyle = {
  flex: 1,
  padding: 8,
  borderRadius: 8,
  border: "1px solid #333",
  background: "#1a1a1a",
  color: "white",
  outline: "none",
};

const send = {
  marginLeft: 8,
  background: "#c6a45a",
  color: "#080808",
  border: "none",
  padding: "8px 14px",
  borderRadius: 8,
  cursor: "pointer",
  fontWeight: "bold",
};