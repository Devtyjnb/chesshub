import { useLocation } from "react-router-dom";

// size (px), left (%), duration (s), delay (s), opacity, spin (deg)
const PIECES = [
  { g: "♞", size: 90, left: 5, dur: 32, delay: 0, o: 0.16, spin: 40 },
  { g: "♜", size: 70, left: 14, dur: 40, delay: 8, o: 0.12, spin: -30 },
  { g: "♛", size: 110, left: 24, dur: 36, delay: 3, o: 0.14, spin: 25 },
  { g: "♝", size: 80, left: 34, dur: 44, delay: 15, o: 0.12, spin: -45 },
  { g: "♟\uFE0E", size: 60, left: 44, dur: 30, delay: 6, o: 0.16, spin: 60 },
  { g: "♚", size: 120, left: 53, dur: 42, delay: 1, o: 0.13, spin: -20 },
  { g: "♞", size: 65, left: 62, dur: 34, delay: 12, o: 0.15, spin: 50 },
  { g: "♜", size: 100, left: 71, dur: 46, delay: 5, o: 0.12, spin: -35 },
  { g: "♛", size: 75, left: 80, dur: 38, delay: 18, o: 0.15, spin: 30 },
  { g: "♝", size: 95, left: 88, dur: 41, delay: 9, o: 0.13, spin: -55 },
  { g: "♟\uFE0E", size: 70, left: 94, dur: 33, delay: 21, o: 0.16, spin: 45 },
  { g: "♚", size: 85, left: 19, dur: 48, delay: 25, o: 0.11, spin: 35 },
];

export default function Background() {
  const { pathname } = useLocation();

  // fainter on pages where the board needs attention
  const dim =
    pathname.startsWith("/game") ||
    pathname.startsWith("/bot") ||
    pathname.startsWith("/replay") ||
    pathname.startsWith("/analysis");

  return (
    <div className={`bg-pieces ${dim ? "dim" : ""}`} aria-hidden="true">
      <div className="bg-glow" />
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="bg-piece"
          style={{
            left: `${p.left}%`,
            fontSize: `${p.size}px`,
            animationDuration: `${p.dur}s`,
            animationDelay: `-${p.delay}s`,
            "--o": Math.min(0.5, p.o * 2.6),
            "--spin": `${p.spin}deg`,
          }}
        >
          {p.g}
        </span>
      ))}
    </div>
  );
}