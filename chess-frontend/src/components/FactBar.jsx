import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { CHESS_FACTS, FACT_CATS } from "../utils/chessFacts";

// Shuffle once, then walk through the list so facts do not repeat
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function FactBar() {
  const { pathname } = useLocation();
  const deck = useMemo(() => shuffle(CHESS_FACTS), []);
  const [pos, setPos] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setPos((p) => (p + 1) % deck.length), 12000);
    return () => clearInterval(id);
  }, [paused, deck.length]);

  // Keep the board and training pages distraction-free
  const hidden = ["/game", "/bot", "/puzzles", "/daily", "/replay", "/analysis"];
  if (hidden.some((p) => pathname.startsWith(p))) return null;

  const fact = deck[pos];
  const cat = FACT_CATS[fact.cat];

  return (
    <div
      className="facts"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <p key={pos} className="facts-line">
        <span className="facts-dot" />
        <span className="facts-cat">{cat.label}</span>
        <span className="facts-text">{fact.text}</span>
      </p>
    </div>
  );
}