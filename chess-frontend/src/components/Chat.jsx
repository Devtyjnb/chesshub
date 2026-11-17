import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";

const QUICK = ["👍", "😂", "😮", "🤝", "GG"];

export default function Chat({ messages, onSend }) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const listRef = useRef(null);

  // Keep the newest message in view
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const send = (value) => {
    const t = (value ?? text).trim();
    if (!t) return;
    onSend(t);
    setText("");
  };

  return (
    <div className="chat">
      <h3>Chat</h3>

      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && (
          <p className="muted">Say hello to your opponent 👋</p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`chat-msg ${m.user === user.username ? "mine" : ""}`}
          >
            <span className="chat-user">{m.user}</span>
            <span className="chat-text">{m.text}</span>
          </div>
        ))}
      </div>

      <div className="chat-quick">
        {QUICK.map((q) => (
          <button key={q} onClick={() => send(q)}>
            {q}
          </button>
        ))}
      </div>

      <div className="chat-input">
        <input
          type="text"
          placeholder="Type a message..."
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button onClick={() => send()}>Send</button>
      </div>
    </div>
  );
}