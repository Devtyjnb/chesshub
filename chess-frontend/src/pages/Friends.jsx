import { useEffect, useState } from "react";
import api from "../services/api";
import { useSocket } from "../context/SocketContext";
import Avatar from "../components/Avatar";
import RankBadge from "../components/RankBadge";

function Row({ p, children }) {
  return (
    <div className="fr-row">
      <div className="fr-avatar">
        <Avatar name={p.avatar} size={44} />
        <span className={`online-dot ${p.online ? "on" : ""}`} />
      </div>
      <div className="fr-info">
        <strong>{p.username}</strong>
        <span className="muted">
          {p.rating} · <RankBadge rating={p.rating} small />
        </span>
      </div>
      <div className="btn-row">{children}</div>
    </div>
  );
}

export default function Friends() {
  const { challenge, version, bump } = useSocket();
  const [data, setData] = useState({ friends: [], requests: [], sent: [] });
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [minutes, setMinutes] = useState(5);
  const [error, setError] = useState("");

  const load = () =>
    api
      .get("/friends")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load friends"));

  // Reload on changes, and every 10 seconds to refresh online status
  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [version]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      api
        .get("/friends/search", { params: { q: q.trim() } })
        .then((res) => setResults(res.data))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [q, version]);

  const act = async (fn) => {
    setError("");
    try {
      await fn();
      bump();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    }
  };

  const add = (id) => act(() => api.post(`/friends/request/${id}`));
  const accept = (id) => act(() => api.post(`/friends/accept/${id}`));
  const decline = (id) => act(() => api.post(`/friends/decline/${id}`));
  const remove = (id) => act(() => api.delete(`/friends/${id}`));

  const onlineCount = data.friends.filter((f) => f.online).length;
  const sorted = [...data.friends].sort((a, b) => Number(b.online) - Number(a.online));

  return (
    <div className="container">
      <h1>👥 Friends</h1>
      <p className="subtitle">
        {data.friends.length} friends · {onlineCount} online
      </p>
      {error && <p className="error">{error}</p>}

      <div className="fr-box">
        <h3>Find players</h3>
        <input
          type="text"
          placeholder="Search by username..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q.trim().length >= 2 && results.length === 0 && (
          <p className="muted" style={{ marginTop: 10 }}>No players found.</p>
        )}
        {results.map((p) => (
          <Row key={p.id} p={p}>
            {p.status === "none" && <button onClick={() => add(p.id)}>➕ Add</button>}
            {p.status === "sent" && <span className="muted">Request sent</span>}
            {p.status === "friend" && <span className="muted">✓ Friends</span>}
            {p.status === "incoming" && (
              <button onClick={() => accept(p.id)}>Accept</button>
            )}
          </Row>
        ))}
      </div>

      {data.requests.length > 0 && (
        <div className="fr-box">
          <h3>Friend requests ({data.requests.length})</h3>
          {data.requests.map((p) => (
            <Row key={p.id} p={p}>
              <button onClick={() => accept(p.id)}>Accept</button>
              <button className="danger" onClick={() => decline(p.id)}>Decline</button>
            </Row>
          ))}
        </div>
      )}

      <div className="fr-box">
        <div className="fr-head">
          <h3>My friends</h3>
          <label className="muted">
            Challenge time{" "}
            <select
              className="theme-select"
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            >
              {[1, 3, 5, 10].map((m) => (
                <option key={m} value={m}>{m} min</option>
              ))}
            </select>
          </label>
        </div>
        {sorted.length === 0 && (
          <p className="muted">No friends yet. Search for a player above.</p>
        )}
        {sorted.map((p) => (
          <Row key={p.id} p={p}>
            <button disabled={!p.online} onClick={() => challenge(p, minutes)}>
              ⚔ Challenge
            </button>
            <button className="danger" onClick={() => remove(p.id)}>Remove</button>
          </Row>
        ))}
      </div>

      {data.sent.length > 0 && (
        <div className="fr-box">
          <h3>Requests you sent</h3>
          {data.sent.map((p) => (
            <Row key={p.id} p={p}>
              <button className="danger" onClick={() => remove(p.id)}>Cancel</button>
            </Row>
          ))}
        </div>
      )}
    </div>
  );
}