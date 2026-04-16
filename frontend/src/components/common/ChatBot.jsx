import { useState, useRef, useEffect } from "react";
import axios from "axios";

const RAG_URL = process.env.REACT_APP_RAG_URL || "http://localhost:8000";

const styles = {
  wrapper: {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    zIndex: 9999,
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "12px",
  },
  panel: {
    width: "360px",
    height: "480px",
    background: "#fff",
    borderRadius: "16px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    border: "1px solid #e0e0e0",
  },
  header: {
    background: "#232f3e",
    color: "#fff",
    padding: "14px 18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexShrink: 0,
  },
  headerTitle: {
    margin: 0,
    fontSize: "15px",
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  closeBtn: {
    background: "none",
    border: "none",
    color: "#fff",
    cursor: "pointer",
    fontSize: "18px",
    padding: "0 4px",
    lineHeight: 1,
  },
  messages: {
    flex: 1,
    overflowY: "auto",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  userBubble: {
    alignSelf: "flex-end",
    background: "#ff9900",
    color: "#111",
    borderRadius: "14px 14px 2px 14px",
    padding: "9px 14px",
    maxWidth: "80%",
    fontSize: "14px",
    lineHeight: 1.45,
    wordBreak: "break-word",
  },
  botBubble: {
    alignSelf: "flex-start",
    background: "#f4f4f4",
    color: "#111",
    borderRadius: "14px 14px 14px 2px",
    padding: "9px 14px",
    maxWidth: "85%",
    fontSize: "14px",
    lineHeight: 1.45,
    wordBreak: "break-word",
  },
  citations: {
    marginTop: "6px",
    fontSize: "11px",
    color: "#666",
    borderTop: "1px solid #ddd",
    paddingTop: "5px",
  },
  loading: {
    alignSelf: "flex-start",
    color: "#888",
    fontSize: "13px",
    padding: "4px 0",
  },
  inputRow: {
    display: "flex",
    borderTop: "1px solid #e0e0e0",
    padding: "10px 12px",
    gap: "8px",
    flexShrink: 0,
    background: "#fafafa",
  },
  input: {
    flex: 1,
    border: "1px solid #ccc",
    borderRadius: "20px",
    padding: "8px 14px",
    fontSize: "14px",
    outline: "none",
    resize: "none",
    fontFamily: "inherit",
  },
  sendBtn: {
    background: "#ff9900",
    border: "none",
    borderRadius: "50%",
    width: "38px",
    height: "38px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    flexShrink: 0,
    transition: "background 0.2s",
  },
  toggleBtn: {
    width: "52px",
    height: "52px",
    borderRadius: "50%",
    background: "#232f3e",
    border: "none",
    color: "#ff9900",
    fontSize: "22px",
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.2s",
  },
};

const WELCOME = "Hi! I'm your food assistant. Ask me about our menu, ingredients, specials, or anything about our restaurant!";

const ChatBot = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: "bot", text: WELCOME }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const query = input.trim();
    if (!query || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: query }]);
    setLoading(true);
    try {
      const { data } = await axios.post(`${RAG_URL}/answer`, { query, top_k: 5 });
      setMessages(prev => [...prev, { role: "bot", text: data.text, citations: data.citations }]);
    } catch {
      setMessages(prev => [
        ...prev,
        { role: "bot", text: "Sorry, I couldn't reach the assistant right now. Please try again shortly." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div style={styles.wrapper}>
      {open && (
        <div style={styles.panel}>
          <div style={styles.header}>
            <span style={styles.headerTitle}>
              <span>🍽️</span> Food Assistant
            </span>
            <button style={styles.closeBtn} onClick={() => setOpen(false)}>✕</button>
          </div>

          <div style={styles.messages}>
            {messages.map((msg, i) => (
              <div key={i} style={msg.role === "user" ? styles.userBubble : styles.botBubble}>
                <span>{msg.text}</span>
                {msg.citations && msg.citations.length > 0 && (
                  <div style={styles.citations}>
                    Sources: {msg.citations.map((c, j) => (
                      <span key={j}>{j > 0 ? ", " : ""}{c.source || c}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={styles.loading}>Thinking...</div>}
            <div ref={bottomRef} />
          </div>

          <div style={styles.inputRow}>
            <textarea
              style={styles.input}
              rows={1}
              placeholder="Ask about our menu..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
            />
            <button style={styles.sendBtn} onClick={send} disabled={loading}>
              ➤
            </button>
          </div>
        </div>
      )}

      <button style={styles.toggleBtn} onClick={() => setOpen(o => !o)} title="Chat with Food Assistant">
        {open ? "✕" : "💬"}
      </button>
    </div>
  );
};

export default ChatBot;
