import { useEffect, useState } from "react";
import api from "../services/api";

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
};

// Badges that depend on puzzles and the daily challenge (stored in the browser)
function localBadges() {
  const p = read("puzzleStats");
  const d = read("dailyStats");
  const solved = (p.solved || []).length;
  const days = (d.done || []).length;
  const best = d.best || 0;
  const mk = (key, icon, title, desc, have, need) => ({
    key, icon, title, desc,
    have: Math.min(have, need), need, unlocked: have >= need,
  });
  return [
    mk("pz1", "🧩", "Puzzle Solver", "Solve your first puzzle", solved, 1),
    mk("pz25", "🧠", "Puzzle Master", "Solve 25 puzzles", solved, 25),
    mk("pzr", "📊", "Sharp Eye", "Reach a puzzle rating of 1000", p.rating || 800, 1000),
    mk("rush", "⚡", "Rush Hour", "Score 5 in Puzzle Rush", p.rushBest || 0, 5),
    mk("d1", "📅", "Daily Starter", "Complete a daily challenge", days, 1),
    mk("d3", "🔥", "Habit", "Reach a 3 day daily streak", best, 3),
    mk("d7", "🗓️", "Week Warrior", "Reach a 7 day daily streak", best, 7),
  ];
}

export default function Achievements() {
  const [server, setServer] = useState(null);

  useEffect(() => {
    api
      .get("/achievements")
      .then((res) => setServer(res.data))
      .catch(() => setServer([]));
  }, []);

  if (!server) return null;
  const list = [...server, ...localBadges()];
  const got = list.filter((a) => a.unlocked).length;

  return (
    <div style={{ marginTop: 30 }}>
      <h3 style={{ marginBottom: 12 }}>
        🏅 Achievements{" "}
        <span className="muted">
          {got} of {list.length} unlocked
        </span>
      </h3>
      <div className="ach-grid">
        {list.map((a) => (
          <div key={a.key} className={`ach ${a.unlocked ? "on" : ""}`}>
            <div className="ach-icon">{a.icon}</div>
            <strong>{a.title}</strong>
            <small>{a.desc}</small>
            {!a.unlocked && (
              <div className="ach-bar">
                <div style={{ width: `${(a.have / a.need) * 100}%` }} />
              </div>
            )}
            <span className="ach-state">
              {a.unlocked ? "✓ Unlocked" : `${a.have} / ${a.need}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}