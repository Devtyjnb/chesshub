import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { useTheme } from "../context/ThemeContext";
import { PUZZLES } from "../utils/puzzles";
import { buildSquareStyles, targetsFor } from "../utils/boardStyles";
import { playSound } from "../utils/sounds";
import {
  completeToday,
  currentStreak,
  dayNumber,
  daysAgoKey,
  loadDaily,
  saveDaily,
  todayKey,
  untilMidnight,
} from "../utils/daily";

// Only puzzles whose line really ends in checkmate
function seeds() {
  return PUZZLES.filter((p) => {
    try {
      if (p.moves.length % 2 === 0) return false;
      const c = new Chess(p.fen);
      p.moves.forEach((u) =>
        c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
      );
      return c.isCheckmate();
    } catch {
      return false;
    }
  });
}

export default function Daily() {
  const { board } = useTheme();
  const list = useMemo(seeds, []);
  const puzzle = list.length ? list[dayNumber() % list.length] : null;

  const [stats, setStats] = useState(loadDaily);
  const [fen, setFen] = useState(puzzle ? puzzle.fen : "start");
  const [solved, setSolved] = useState(() => loadDaily().last === todayKey());
  const [waiting, setWaiting] = useState(false);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(null);
  const [targets, setTargets] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [message, setMessage] = useState("Your move");
  const [tone, setTone] = useState("info");
  const [, setTick] = useState(0);

  const gameRef = useRef(new Chess(puzzle ? puzzle.fen : undefined));
  const stepRef = useRef(0);
  const wasDone = useRef(solved);

  // Refresh the "next puzzle in" text
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);

  if (!puzzle) {
    return (
      <div className="container">
        <p className="muted">No daily puzzle available.</p>
      </div>
    );
  }

  const reset = () => {
    gameRef.current = new Chess(puzzle.fen);
    stepRef.current = 0;
    setFen(puzzle.fen);
    setSolved(false);
    setWaiting(false);
    setHint(null);
    setTargets([]);
    setLastMove(null);
    setTone("info");
    setMessage("Your move");
  };

  const finish = () => {
    setSolved(true);
    setTone("good");
    playSound("end");
    if (!wasDone.current) {
      const next = completeToday(stats);
      setStats(next);
      saveDaily(next);
      wasDone.current = true;
      setMessage("Daily puzzle solved! 🎉");
    } else {
      setMessage("Solved again. Your streak is already counted today.");
    }
  };

  const onDragBegin = (piece, square) => {
    if (solved || waiting) return;
    if (piece[0] !== gameRef.current.turn()) return;
    setTargets(targetsFor(gameRef.current.fen(), square));
  };

  const onDrop = (from, to) => {
    setTargets([]);
    setHint(null);
    if (solved || waiting) return false;

    const g = gameRef.current;
    let mv;
    try {
      mv = g.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }

    const uci = mv.from + mv.to + (mv.promotion || "");
    const mate = mv.san.includes("#");
    const expected = puzzle.moves[stepRef.current];

    // Any checkmate is accepted, other moves must be the stored line
    if (!mate && uci !== expected) {
      g.undo();
      setTries((t) => t + 1);
      setTone("bad");
      setMessage("Not quite. Try again!");
      return false;
    }

    setFen(g.fen());
    setLastMove({ from: mv.from, to: mv.to });
    playSound(mv.san.includes("#") ? "check" : mv.captured ? "capture" : "move");

    if (mate) {
      finish();
      return true;
    }

    // The opponent answers, then it is your turn again
    const answer = puzzle.moves[stepRef.current + 1];
    stepRef.current += 2;
    setWaiting(true);
    setTone("good");
    setMessage("Good move...");
    setTimeout(() => {
      try {
        const r = g.move({
          from: answer.slice(0, 2),
          to: answer.slice(2, 4),
          promotion: answer[4],
        });
        setFen(g.fen());
        setLastMove({ from: r.from, to: r.to });
        playSound(r.captured ? "capture" : "move");
      } catch {
        // ignore
      }
      setWaiting(false);
      setTone("info");
      setMessage("Your move");
    }, 500);
    return true;
  };

  const showHint = () => {
    if (solved || waiting) return;
    const u = puzzle.moves[stepRef.current];
    if (u) setHint(u.slice(0, 2));
  };

  const squareStyles = buildSquareStyles({ fen, lastMove, targets });
  if (hint) {
    squareStyles[hint] = {
      ...(squareStyles[hint] || {}),
      boxShadow: "inset 0 0 0 5px rgba(255, 210, 74, 0.95)",
    };
  }

  const streak = currentStreak(stats);
  const turn = gameRef.current.turn();
  const mateIn = (puzzle.moves.length + 1) / 2;
  const days = Array.from({ length: 14 }, (_, i) => {
    const key = daysAgoKey(13 - i);
    return { key, done: stats.done.includes(key), today: key === todayKey() };
  });

  return (
    <div className="container">
      <h1>📅 Daily Challenge</h1>
      <p className="subtitle">
        One puzzle a day, the same for everyone. Next puzzle in {untilMidnight()}.
      </p>

      <div className="pz-stats">
        <div className="pz-stat">
          <span>🔥</span>
          <strong>{streak}</strong>
          <small>Day streak</small>
        </div>
        <div className="pz-stat">
          <span>🏆</span>
          <strong>{stats.best}</strong>
          <small>Best streak</small>
        </div>
        <div className="pz-stat">
          <span>✅</span>
          <strong>{stats.done.length}</strong>
          <small>Days completed</small>
        </div>
      </div>

      <div className="day-strip">
        {days.map((d) => (
          <div
            key={d.key}
            className={`day-dot ${d.done ? "done" : ""} ${d.today ? "today" : ""}`}
            title={d.key}
          >
            {d.done ? "✓" : ""}
          </div>
        ))}
      </div>

      <div className="board-layout">
        <div className="board-col">
          <div className="board-wrap">
            <Chessboard
              position={fen}
              onPieceDrop={onDrop}
              onPieceDragBegin={onDragBegin}
              onPieceDragEnd={() => setTargets([])}
              customSquareStyles={squareStyles}
              boardOrientation={puzzle && new Chess(puzzle.fen).turn() === "b" ? "black" : "white"}
              arePiecesDraggable={!solved && !waiting}
              customLightSquareStyle={{ backgroundColor: board.light }}
              customDarkSquareStyle={{ backgroundColor: board.dark }}
            />
          </div>
        </div>

        <div className="side-panel">
          <div className="pz-title">
            <h3>Today's puzzle</h3>
            <span className={`pz-level pz-l${mateIn}`}>Mate in {mateIn}</span>
          </div>
          <p className="muted" style={{ marginBottom: 12 }}>
            <strong>{turn === "w" ? "White" : "Black"}</strong> to move · Wrong
            attempts: {tries}
          </p>

          <div className={`pz-msg ${tone}`}>
            <span>{message}</span>
          </div>

          {solved ? (
            <div className="pz-solved">
              <p>
                {streak > 0
                  ? `🔥 ${streak} day streak! Come back in ${untilMidnight()} for the next puzzle.`
                  : "Come back tomorrow for a new puzzle."}
              </p>
              <button onClick={reset}>Practise it again</button>
            </div>
          ) : (
            <div className="btn-row">
              <button onClick={showHint} disabled={waiting}>
                💡 Hint
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}