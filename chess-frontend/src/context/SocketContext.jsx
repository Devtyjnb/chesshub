import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { SERVER_URL } from "../config";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import Avatar from "../components/Avatar";
import { playSound } from "../utils/sounds";

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef(null);
  const [incoming, setIncoming] = useState(null);
  const [outgoing, setOutgoing] = useState(null);
  const [toast, setToast] = useState("");
  const [version, setVersion] = useState(0);
  const [reqCount, setReqCount] = useState(0);

  const uid = user ? user.id : null;

  const flash = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    if (!uid) return;
    const s = io(SERVER_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current = s;

    s.on("challenge-received", (c) => {
      setIncoming(c);
      playSound("check");
    });
    s.on("challenge-sent", ({ id }) =>
      setOutgoing((o) => (o ? { ...o, id } : o))
    );
    s.on("challenge-expired", ({ id }) => {
      setIncoming((c) => (c && c.id === id ? null : c));
      setOutgoing((o) => {
        if (o && o.id === id) flash("The challenge expired");
        return o && o.id === id ? null : o;
      });
    });
    s.on("challenge-declined", () => {
      setOutgoing(null);
      flash("Your challenge was declined");
    });
    s.on("challenge-error", (msg) => {
      setOutgoing(null);
      flash(msg);
    });
    s.on("challenge-accepted", ({ roomId, minutes }) => {
      setIncoming(null);
      setOutgoing(null);
      navigate(`/game/${roomId}?time=${minutes}`);
    });
    s.on("friends-changed", () => setVersion((v) => v + 1));

    return () => {
      s.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line
  }, [uid]);

  // Number of friend requests waiting for me (shown on the navbar)
  useEffect(() => {
    if (!uid) return;
    api
      .get("/friends")
      .then((res) => setReqCount(res.data.requests.length))
      .catch(() => {});
  }, [uid, version]);

  const challenge = (friend, minutes) => {
    if (!socketRef.current) return flash("Not connected");
    setOutgoing({ id: null, name: friend.username, minutes });
    socketRef.current.emit("challenge", { toId: friend.id, minutes });
  };

  const cancelChallenge = () => {
    if (outgoing && outgoing.id && socketRef.current) {
      socketRef.current.emit("challenge-cancel", { id: outgoing.id });
    }
    setOutgoing(null);
  };

  const respond = (accept) => {
    if (!incoming || !socketRef.current) return;
    socketRef.current.emit("challenge-response", { id: incoming.id, accept });
    if (!accept) setIncoming(null);
  };

  const bump = () => setVersion((v) => v + 1);

  return (
    <SocketContext.Provider value={{ challenge, version, bump, reqCount }}>
      {children}

      {incoming && (
        <div className="modal-overlay">
          <div className="modal-card">
            <Avatar name={incoming.from.avatar} size={72} />
            <h2 style={{ marginTop: 12 }}>{incoming.from.username}</h2>
            <p className="modal-text">challenges you to a game</p>
            <p className="modal-detail">⏱ {incoming.minutes} min per player</p>
            <div className="btn-row modal-actions">
              <button onClick={() => respond(true)}>Accept</button>
              <button className="danger" onClick={() => respond(false)}>
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {outgoing && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="spinner" />
            <h2>Challenge sent</h2>
            <p className="modal-text">Waiting for {outgoing.name} to answer...</p>
            <p className="modal-detail">⏱ {outgoing.minutes} min per player</p>
            <div className="btn-row modal-actions">
              <button className="danger" onClick={cancelChallenge}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}