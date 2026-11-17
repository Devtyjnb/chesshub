import { useMemo } from "react";

const CONFETTI_COLORS = [
  "var(--accent)",
  "#ffd24a",
  "#ff6b6b",
  "#5aa9ff",
  "#ffffff",
  "#b07cff",
];

const CONTENT = {
  win: {
    icon: "🏆",
    title: "Victory!",
    text: "Brilliant play. You outplayed your opponent.",
  },
  loss: {
    icon: "♚",
    title: "Defeat",
    text: "Good fight! Every loss makes you stronger.",
  },
  draw: {
    icon: "🤝",
    title: "Draw",
    text: "Evenly matched. Nobody could break through.",
  },
};

export default function GameOverModal({ outcome, detail, onClose, children }) {
  const c = CONTENT[outcome];

  // Confetti pieces are generated once per popup
  const pieces = useMemo(
    () =>
      outcome === "win"
        ? Array.from({ length: 70 }, () => ({
            left: Math.random() * 100,
            delay: Math.random() * 2.5,
            dur: 3 + Math.random() * 3,
            size: 6 + Math.random() * 8,
            color:
              CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            drift: (Math.random() - 0.5) * 160,
            round: Math.random() > 0.5,
          }))
        : [],
    [outcome]
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.6}px`,
            background: p.color,
            borderRadius: p.round ? "50%" : "2px",
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            "--drift": `${p.drift}px`,
          }}
        />
      ))}

      <div
        className={`modal-card ${outcome}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-icon">{c.icon}</div>
        <h2>{c.title}</h2>
        <p className="modal-text">{c.text}</p>
        {detail && <p className="modal-detail">{detail}</p>}
        <div className="btn-row modal-actions">{children}</div>
      </div>
    </div>
  );
}