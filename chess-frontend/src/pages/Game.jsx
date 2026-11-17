import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { io } from "socket.io-client";
import { SERVER_URL } from "../config";
import ChessBoard from "../components/ChessBoard";
import Chat from "../components/Chat";

export default function Game() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const minutes = Number(searchParams.get("time")) || 10;
  const socketRef = useRef(null);
  const [state, setState] = useState(null);
  const [color, setColor] = useState(null);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const socket = io(SERVER_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current = socket;

    const join = () => socket.emit("join-room", { roomId, minutes });

    socket.on("connect", () => {
      setError("");
      join();
    });
    socket.on("your-color", (c) => setColor(c));
    socket.on("your-color-changed", join);
    socket.on("room-update", (s) => setState(s));
    socket.on("chat-history", (list) => setMessages(list));
    socket.on("chat-message", (m) => setMessages((prev) => [...prev.slice(-49), m]));
    socket.on("connect_error", (err) => setError(err.message));

    return () => socket.disconnect();
  }, [roomId, minutes]);

  const emit = (event, payload) => socketRef.current.emit(event, payload);

  const copyLink = async () => {
    const link = `${window.location.origin}/game/${roomId}?time=${minutes}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", link);
    }
  };

  return (
    <div className="container">
      <div className="room-head">
        <span className="room-pill">
          Room <strong>{roomId}</strong>
        </span>
        {state && <span className="time-tag">⏱ {state.timeControl} min</span>}
        <button className="copy-btn" onClick={copyLink}>
          {copied ? "✓ Link copied" : "🔗 Copy invite link"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {!state && !error && <p className="muted">Connecting...</p>}
      {state && (
        <>
          <ChessBoard
            state={state}
            color={color}
            roomId={roomId}
            onMove={(from, to, promotion) =>
              emit("move", { roomId, from, to, promotion })
            }
            onResign={() => emit("resign", roomId)}
            onOfferDraw={() => emit("offer-draw", roomId)}
            onRespondDraw={(accept) => emit("respond-draw", { roomId, accept })}
            onRematch={() => emit("rematch", roomId)}
          />
          <Chat
            messages={messages}
            onSend={(text) => emit("chat", { roomId, text })}
          />
        </>
      )}
    </div>
  );
}