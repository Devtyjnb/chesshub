import { BOT_AVATARS } from "../utils/bots";

export const AVATARS = {
  knight: { icon: "♞", bg: "#2f6fed" },
  queen: { icon: "♛", bg: "#c2410c" },
  king: { icon: "♚", bg: "#b8860b" },
  rook: { icon: "♜", bg: "#6d28d9" },
  bishop: { icon: "♝", bg: "#0f766e" },
  pawn: { icon: "♟\uFE0E", bg: "#be185d" },
  fox: { icon: "🦊", bg: "#ea580c" },
  robot: { icon: "🤖", bg: "#475569" },
  dragon: { icon: "🐉", bg: "#15803d" },
  owl: { icon: "🦉", bg: "#7c3aed" },
  lion: { icon: "🦁", bg: "#ca8a04" },
  wolf: { icon: "🐺", bg: "#334155" },
};

export default function Avatar({ name = "knight", size = 40, ring }) {
  const a = AVATARS[name] || BOT_AVATARS[name] || AVATARS.knight;
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.55,
        background: `linear-gradient(135deg, ${a.bg}, color-mix(in srgb, ${a.bg} 55%, #000))`,
        boxShadow: ring ? `0 0 0 2px var(--bg), 0 0 0 4px ${ring}` : "none",
      }}
    >
      {a.icon}
    </span>
  );
}