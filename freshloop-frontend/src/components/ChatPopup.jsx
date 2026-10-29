import { useState } from "react";

export default function ChatPopup() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");

  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "Hi 👋 Welcome to NightBite Support.",
    },
  ]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const message = input.trim();

    setMessages((prev) => [
      ...prev,
      {
        from: "user",
        text: message,
      },
    ]);

    setInput("");

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/chat`,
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
          from: "bot",
          text: data.reply || "I couldn't process that request.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text: "Server error. Please try again.",
        },
      ]);
    }
  };

  return (
    <>
      <button
        style={floatingBtn}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open NightBite support"
      >
        💬
      </button>

      {open && (
        <div style={chatBox}>
          <div style={header}>
            <span>NightBite Support</span>

            <button
              style={close}
              onClick={() => setOpen(false)}
              aria-label="Close support"
            >
              ✕
            </button>
          </div>

          <div style={messagesBox}>
            {messages.map((message, index) => (
              <div
                key={index}
                style={
                  message.from === "user"
                    ? userMessage
                    : botMessage
                }
              >
                {message.text}
              </div>
            ))}
          </div>

          <div style={inputBar}>
            <input
              style={inputStyle}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  sendMessage();
                }
              }}
            />

            <button
              style={sendButton}
              onClick={sendMessage}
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

const floatingBtn = {
  position: "fixed",
  bottom: 24,
  right: 24,
  width: 58,
  height: 58,
  borderRadius: "50%",
  border: "1px solid rgba(198,164,90,0.6)",
  background: "#0d0d0d",
  color: "#c6a45a",
  fontSize: 23,
  cursor: "pointer",
  boxShadow: "0 12px 35px rgba(0,0,0,0.5)",
  zIndex: 9999,
};

const chatBox = {
  position: "fixed",
  bottom: 95,
  right: 24,
  width: 330,
  height: 430,
  background: "#0c0c0c",
  borderRadius: 18,
  display: "flex",
  flexDirection: "column",
  border: "1px solid rgba(198,164,90,0.28)",
  boxShadow: "0 25px 70px rgba(0,0,0,0.7)",
  overflow: "hidden",
  zIndex: 9999,
};

const header = {
  padding: 16,
  background: "#15130f",
  color: "#d8bb77",
  fontWeight: 700,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  borderBottom: "1px solid rgba(198,164,90,0.18)",
};

const close = {
  border: "none",
  background: "transparent",
  color: "#aaa",
  cursor: "pointer",
  fontSize: 16,
};

const messagesBox = {
  flex: 1,
  padding: 14,
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

const userMessage = {
  alignSelf: "flex-end",
  background: "#c6a45a",
  color: "#080808",
  padding: "10px 12px",
  borderRadius: 12,
  maxWidth: "80%",
  fontSize: 14,
};

const botMessage = {
  alignSelf: "flex-start",
  background: "#202020",
  color: "#eee",
  padding: "10px 12px",
  borderRadius: 12,
  maxWidth: "80%",
  fontSize: 14,
};

const inputBar = {
  display: "flex",
  padding: 10,
  borderTop: "1px solid #292929",
  gap: 8,
};

const inputStyle = {
  flex: 1,
  padding: "10px 12px",
  borderRadius: 8,
  border: "1px solid #292929",
  outline: "none",
  background: "#171717",
  color: "#fff",
};

const sendButton = {
  width: 44,
  borderRadius: 8,
  border: "1px solid rgba(198,164,90,0.5)",
  background: "#c6a45a",
  color: "#080808",
  cursor: "pointer",
  fontWeight: 800,
};