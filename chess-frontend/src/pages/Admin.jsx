import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Avatar from "../components/Avatar";

const when = (d) => new Date(d).toLocaleDateString();

export default function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [games, setGames] = useState([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);

  const fail = (err) => {
    if (err.response?.status === 403) setDenied(true);
    else setError(err.response?.data?.message || "Something went wrong");
  };

  const loadStats = () =>
    api.get("/admin/stats").then((r) => setStats(r.data)).catch(fail);
  const loadGames = () =>
    api.get("/admin/games").then((r) => setGames(r.data)).catch(fail);

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    if (tab === "games") loadGames();
  }, [tab]);

  useEffect(() => {
    if (tab !== "users") return;
    const t = setTimeout(
      () =>
        api
          .get("/admin/users", { params: { q } })
          .then((r) => setUsers(r.data))
          .catch(fail),
      250
    );
    return () => clearTimeout(t);
  }, [tab, q]);

  const ban = async (u) => {
    setError("");
    try {
      await api.put(`/admin/users/${u._id}/ban`, { banned: !u.banned });
      setUsers((list) =>
        list.map((x) => (x._id === u._id ? { ...x, banned: !u.banned } : x))
      );
      loadStats();
    } catch (err) {
      fail(err);
    }
  };

  const removeUser = async (u) => {
    if (!window.confirm(`Delete ${u.username} and all their games? This cannot be undone.`)) return;
    setError("");
    try {
      await api.delete(`/admin/users/${u._id}`);
      setUsers((list) => list.filter((x) => x._id !== u._id));
      loadStats();
    } catch (err) {
      fail(err);
    }
  };

  const removeGame = async (g) => {
    if (!window.confirm("Delete this game? Ratings are not changed.")) return;
    setError("");
    try {
      await api.delete(`/admin/games/${g.id}`);
      setGames((list) => list.filter((x) => x.id !== g.id));
      loadStats();
    } catch (err) {
      fail(err);
    }
  };

  if (denied) {
    return (
      <div className="container notfound">
        <div className="nf-piece">♚</div>
        <h1>Admins only</h1>
        <p className="subtitle">Your account does not have access to this page.</p>
        <button onClick={() => navigate("/")}>Back to the board</button>
      </div>
    );
  }

  const max = stats ? Math.max(1, ...stats.days.map((d) => d.count)) : 1;

  return (
    <div className="container">
      <h1>🛡 Admin panel</h1>
      <p className="subtitle">Manage players and games.</p>

      <div className="pz-tabs" style={{ marginBottom: 18 }}>
        {[["overview", "Overview"], ["users", "Users"], ["games", "Games"]].map(([k, l]) => (
          <button key={k} className={`pz-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}

      {tab === "overview" && stats && (
        <>
          <div className="ad-stats">
            {[
              ["👥", stats.users, "Users"],
              ["🆕", stats.newUsers, "New this week"],
              ["🟢", stats.online, "Online now"],
              ["♟", stats.games, "Games played"],
              ["📅", stats.today, "Games today"],
              ["🤖", stats.botGames, "Bot games"],
              ["⛔", stats.banned, "Suspended"],
              ["👑", stats.top ? `${stats.top.username} (${stats.top.rating})` : "-", "Top player"],
            ].map(([icon, value, label]) => (
              <div key={label} className="pz-stat">
                <span>{icon}</span>
                <strong className={String(value).length > 8 ? "small" : ""}>{value}</strong>
                <small>{label}</small>
              </div>
            ))}
          </div>

          <div className="fr-box" style={{ marginTop: 20 }}>
            <h3>Games in the last 7 days</h3>
            <div className="ad-chart">
              {stats.days.map((d) => (
                <div key={d.label + d.count} className="ad-bar-col">
                  <span>{d.count}</span>
                  <div className="ad-bar" style={{ height: `${(d.count / max) * 100}%` }} />
                  <small>{d.label}</small>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === "users" && (
        <div className="fr-box">
          <input
            type="text"
            placeholder="Search by username or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="ad-scroll">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Email</th>
                  <th>Rating</th>
                  <th>W / L / D</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <span className="ad-player">
                        <Avatar name={u.avatar} size={30} />
                        {u.username}
                        {u.isAdmin && <span className="ad-tag">admin</span>}
                      </span>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.rating}</td>
                    <td>{u.wins} / {u.losses} / {u.draws}</td>
                    <td>{when(u.createdAt)}</td>
                    <td>
                      {u.banned ? <span className="ad-tag bad">suspended</span> : <span className="ad-tag ok">active</span>}
                    </td>
                    <td className="ad-actions">
                      {!u.isAdmin && (
                        <>
                          <button onClick={() => ban(u)}>{u.banned ? "Reinstate" : "Suspend"}</button>
                          <button className="danger" onClick={() => removeUser(u)}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && <p className="muted" style={{ marginTop: 12 }}>No players found.</p>}
          </div>
        </div>
      )}

      {tab === "games" && (
        <div className="fr-box">
          <div className="ad-scroll">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>White</th>
                  <th>Black</th>
                  <th>Result</th>
                  <th>Moves</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {games.map((g) => (
                  <tr key={g.id}>
                    <td>{g.white}</td>
                    <td>{g.black}</td>
                    <td>{g.result}</td>
                    <td>{g.moves}</td>
                    <td>{g.vsBot ? "Bot" : "Players"}</td>
                    <td>{when(g.date)}</td>
                    <td className="ad-actions">
                      <button className="danger" onClick={() => removeGame(g)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {games.length === 0 && <p className="muted" style={{ marginTop: 12 }}>No games yet.</p>}
          </div>
        </div>
      )}
    </div>
  );
}