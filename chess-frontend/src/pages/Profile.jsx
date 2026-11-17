import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar, { AVATARS } from "../components/Avatar";
import RankBadge from "../components/RankBadge";
import Achievements from "../components/Achievements";
import Settings from "../components/Settings";

export default function Profile() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    api
      .get("/profile/me")
      .then((res) => setData(res.data))
      .catch((err) =>
        setError(err.response?.data?.message || "Cannot load profile")
      );
  }, []);

  const chooseAvatar = async (avatar) => {
    try {
      await api.put("/profile/avatar", { avatar });
      setData((d) => ({ ...d, user: { ...d.user, avatar } }));
      updateUser({ avatar });
      setPicking(false);
    } catch {
      setError("Could not change avatar");
    }
  };

  if (error) {
    return (
      <div className="container">
        <p className="error">{error}</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="container">
        <p className="muted">Loading...</p>
      </div>
    );
  }

  const { user, games } = data;
  const total = user.wins + user.losses + user.draws;

  const gameState = (g) => ({
    moves: g.moveList,
    result: g.result,
    white: g.color === "White" ? user.username : g.opponent,
    black: g.color === "Black" ? user.username : g.opponent,
    myColor: g.color,
  });

  return (
    <div className="container">
      <div className="profile-head">
        <Avatar name={user.avatar} size={84} />
        <div>
          <h1>{user.username}</h1>
          <RankBadge rating={user.rating} />
          <p className="subtitle" style={{ margin: "8px 0 0" }}>
            Member since {new Date(user.joined).toLocaleDateString()}
          </p>
        </div>
        <button onClick={() => setPicking(!picking)}>
          {picking ? "Close" : "Change Avatar"}
        </button>
      </div>

      {picking && (
        <div className="avatar-picker">
          {Object.keys(AVATARS).map((key) => (
            <button
              key={key}
              className={`avatar-choice ${user.avatar === key ? "selected" : ""}`}
              onClick={() => chooseAvatar(key)}
            >
              <Avatar name={key} size={56} />
            </button>
          ))}
        </div>
      )}

      <div className="stat-grid">
        <div className="card stat">
          <h2>{user.rating}</h2>
          <p>Rating</p>
        </div>
        <div className="card stat">
          <h2>{total}</h2>
          <p>Games</p>
        </div>
        <div className="card stat">
          <h2 className="win">{user.wins}</h2>
          <p>Wins</p>
        </div>
        <div className="card stat">
          <h2 className="loss">{user.losses}</h2>
          <p>Losses</p>
        </div>
        <div className="card stat">
          <h2>{user.draws}</h2>
          <p>Draws</p>
        </div>
      </div>
            <Settings
        onRenamed={(username) =>
          setData((d) => ({ ...d, user: { ...d.user, username } }))
        }
      />
      <Achievements />

      <h3 style={{ margin: "30px 0 12px" }}>Game History</h3>
      {games.length === 0 ? (
        <p className="muted">No games played yet.</p>
      ) : (
        <div className="history">
          <div className="history-row history-head">
            <span>Opponent</span>
            <span>Colour</span>
            <span>Result</span>
            <span>Rating</span>
            <span>Moves</span>
            <span>Date</span>
            <span></span>
          </div>
          {games.map((g) => (
            <div
              key={g.id}
              className="history-row clickable"
              onClick={() => navigate("/replay", { state: gameState(g) })}
            >
              <span>
                {g.vsBot ? "🤖 " : ""}
                {g.opponent}
              </span>
              <span>{g.color}</span>
              <span className={g.outcome}>{g.outcome.toUpperCase()}</span>
              <span
                className={g.vsBot ? "" : g.ratingChange >= 0 ? "win" : "loss"}
              >
                {g.vsBot
                  ? "—"
                  : (g.ratingChange >= 0 ? "+" : "") + g.ratingChange}
              </span>
              <span>{g.moves}</span>
              <span>{new Date(g.date).toLocaleDateString()}</span>
              <span>
                <button
                  className="analyze-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/analysis", { state: gameState(g) });
                  }}
                >
                  Analyze
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}