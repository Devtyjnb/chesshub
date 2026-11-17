import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import RankBadge from "../components/RankBadge";

export default function Leaderboard() {
  const { user } = useAuth();
  const [players, setPlayers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/leaderboard")
      .then((res) => setPlayers(res.data))
      .catch(() => setError("Cannot load leaderboard"));
  }, []);

  const medal = (rank) =>
    rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank;

  return (
    <div className="container">
      <h1>Leaderboard</h1>
      <p className="subtitle">Top players by rating</p>

      {error && <p className="error">{error}</p>}
      {!players && !error && <p className="muted">Loading...</p>}

      {players && (
        <div className="history">
          <div className="lb-row history-head">
            <span>Rank</span>
            <span>Player</span>
            <span>Rating</span>
            <span>Wins</span>
            <span>Losses</span>
            <span>Draws</span>
          </div>
          {players.map((p) => (
            <div
              key={p.username}
              className={`lb-row ${
                user && p.username === user.username ? "me" : ""
              }`}
            >
              <span>{medal(p.rank)}</span>
              <span className="lb-player">
                <Avatar name={p.avatar} size={34} />
                <span>
                  {p.username}
                  <br />
                  <RankBadge rating={p.rating} small />
                </span>
              </span>
              <span>
                <strong>{p.rating}</strong>
              </span>
              <span className="win">{p.wins}</span>
              <span className="loss">{p.losses}</span>
              <span>{p.draws}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}