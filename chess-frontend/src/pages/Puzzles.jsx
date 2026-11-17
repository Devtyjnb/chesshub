import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { useTheme } from "../context/ThemeContext";
import { PUZZLES } from "../utils/puzzles";
import { analyse } from "../utils/stockfish";
import { makePuzzle } from "../utils/puzzleGen";
import { buildSquareStyles, targetsFor } from "../utils/boardStyles";
import { playSound } from "../utils/sounds";

const KEY = "puzzleStats";
const BANK = "puzzleBank";
const RUSH_TIME = 180;
const DEFAULT = { rating: 800, streak: 0, best: 0, solved: [], rushBest: 0 };

function loadStats() {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULT;
  }
}

function loadBank() {
  try {
    return JSON.parse(localStorage.getItem(BANK) || "[]");
  } catch {
    return [];
  }
}

function saveBank(list) {
  try {
    localStorage.setItem(BANK, JSON.stringify(list.slice(-200)));
  } catch {
    // ignore
  }
}

// The hand-made puzzles, checked so each one really ends in mate
function seedPuzzles() {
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
  }).map((p) => ({
    id: p.fen,
    fen: p.fen,
    mateIn: (p.moves.length + 1) / 2,
    pv: p.moves,
    rating: p.rating,
  }));
}

const mmss = (s) =>
  `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

export default function Puzzles() {
  const { board } = useTheme();
  const seeds = useMemo(seedPuzzles, []);
  const [bank, setBank] = useState(loadBank);
  const [want, setWant] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [stats, setStats] = useState(loadStats);
  const [mode, setMode] = useState("train");
  const [filter, setFilter] = useState(0);
  const [puzzle, setPuzzle] = useState(null);
  const [fen, setFen] = useState("start");
  const [status, setStatus] = useState("play"); // play | wait | solved
  const [message, setMessage] = useState("Your move");
  const [tone, setTone] = useState("info");
  const [targets, setTargets] = useState([]);
  const [hint, setHint] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [failed, setFailed] = useState(false);
  const [delta, setDelta] = useState(null);
  const [orient, setOrient] = useState("white");
  const [left, setLeft] = useState(RUSH_TIME);
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [rushOver, setRushOver] = useState(false);

  const gameRef = useRef(new Chess());
  const pvRef = useRef(null);
  const idxRef = useRef(0);
  const remainRef = useRef(1);
  const busyRef = useRef(false);
  const loadId = useRef(0);

  const pool = useMemo(() => [...seeds, ...bank], [seeds, bank]);
  const filtered = pool.filter((p) => filter === 0 || p.mateIn === filter);

  const updateStats = (fn) =>
    setStats((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

  // Picks another puzzle, preferring ones not solved yet
  const pickNext = (exclude, onlyEasy) => {
    let c = (onlyEasy ? pool.filter((p) => p.mateIn <= 2) : filtered).filter(
      (p) => !exclude || p.id !== exclude.id
    );
    if (!c.length) c = pool;
    const fresh = c.filter((p) => !stats.solved.includes(p.id));
    const from = !onlyEasy && fresh.length ? fresh : c;
    return from[Math.floor(Math.random() * from.length)];
  };

  const load = (p) => {
    const g = new Chess(p.fen);
    gameRef.current = g;
    pvRef.current = p.pv;
    idxRef.current = 0;
    remainRef.current = p.mateIn;
    busyRef.current = false;
    loadId.current += 1;
    setPuzzle(p);
    setFen(p.fen);
    setStatus("play");
    setMessage("Your move");
    setTone("info");
    setTargets([]);
    setHint(null);
    setLastMove(null);
    setFailed(false);
    setDelta(null);
    setOrient(g.turn() === "b" ? "black" : "white");
  };

  useEffect(() => {
    load(pickNext(null, false));
    // eslint-disable-next-line
  }, []);

  // Make new puzzles in the background
  useEffect(() => {
    let stop = false;
    (async () => {
      let cur = loadBank();
      while (!stop && cur.length < want) {
        setGenerating(true);
        let p = null;
        try {
          p = await makePuzzle(() => stop);
        } catch {
          break;
        }
        if (stop) break;
        if (p && !cur.some((x) => x.id === p.id)) {
          cur = [...cur, p];
          saveBank(cur);
          setBank(cur);
        }
      }
      if (!stop) setGenerating(false);
    })();
    return () => {
      stop = true;
    };
  }, [want]);

  // Rush clock
  useEffect(() => {
    if (mode !== "rush" || rushOver) return;
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
  }, [mode, rushOver]);

  useEffect(() => {
    if (mode === "rush" && !rushOver && (left <= 0 || strikes >= 3)) {
      setRushOver(true);
      updateStats((s) => ({ ...s, rushBest: Math.max(s.rushBest, score) }));
      playSound("end");
    }
    // eslint-disable-next-line
  }, [left, strikes]);

  if (!puzzle) {
    return (
      <div className="container">
        <p className="muted">Loading puzzles...</p>
      </div>
    );
  }

  const ratingDelta = (win) => {
    const exp = 1 / (1 + Math.pow(10, (puzzle.rating - stats.rating) / 400));
    const d = Math.round(24 * ((win ? 1 : 0) - exp));
    return win ? Math.max(1, d) : Math.min(-1, d);
  };

  const nextSoon = (ms) => {
    const id = loadId.current;
    setTimeout(() => {
      if (id === loadId.current) load(pickNext(puzzle, true));
    }, ms);
  };

  const wrong = () => {
    setTone("bad");
    if (mode === "rush") {
      setStrikes((s) => s + 1);
      setMessage("Strike! Next puzzle...");
      setStatus("wait");
      nextSoon(700);
      return;
    }
    setMessage("Not quite. Try again!");
    if (!failed) {
      const d = ratingDelta(false);
      setFailed(true);
      setDelta(d);
      updateStats((s) => ({
        ...s,
        rating: Math.max(100, s.rating + d),
        streak: 0,
      }));
    }
  };

  const solvedNow = () => {
    playSound("end");
    setTone("good");
    if (mode === "rush") {
      setScore((s) => s + 1);
      setMessage("Correct!");
      setStatus("wait");
      nextSoon(450);
      return;
    }
    const clean = !failed;
    const d = clean ? ratingDelta(true) : 0;
    setDelta(clean ? d : null);
    setStatus("solved");
    setMessage("Puzzle solved! 🎉");
    updateStats((s) => {
      const streak = clean ? s.streak + 1 : s.streak;
      return {
        ...s,
        rating: s.rating + d,
        streak,
        best: Math.max(s.best, streak),
        solved: s.solved.includes(puzzle.id) ? s.solved : [...s.solved, puzzle.id],
      };
    });
  };

  // The opponent answers, then it is your turn again
  const reply = (uci) => {
    setStatus("wait");
    setTone("good");
    setMessage("Good move...");
    const id = loadId.current;
    setTimeout(() => {
      if (id !== loadId.current) return;
      try {
        const g = gameRef.current;
        const mv = g.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        });
        setFen(g.fen());
        setLastMove({ from: mv.from, to: mv.to });
        playSound(mv.captured ? "capture" : "move");
      } catch {
        // ignore
      }
      setStatus("play");
      setTone("info");
      setMessage("Your move");
    }, 500);
  };

  const onDragBegin = (piece, square) => {
    if (status !== "play" || rushOver) return;
    if (piece[0] !== gameRef.current.turn()) return;
    setTargets(targetsFor(gameRef.current.fen(), square));
  };

  const onDrop = (from, to) => {
    setTargets([]);
    setHint(null);
    if (status !== "play" || rushOver || busyRef.current) return false;

    const g = gameRef.current;
    let mv;
    try {
      mv = g.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    setFen(g.fen());
    setLastMove({ from: mv.from, to: mv.to });
    playSound(mv.san.includes("#") ? "check" : mv.captured ? "capture" : "move");

    // Checkmate solves the puzzle, whichever mating move you found
    if (mv.san.includes("#")) {
      solvedNow();
      return true;
    }

    // Out of moves and no mate: wrong
    if (remainRef.current <= 1) {
      g.undo();
      setFen(g.fen());
      setLastMove(null);
      wrong();
      return false;
    }

    const uci = mv.from + mv.to + (mv.promotion || "");
    const pv = pvRef.current;

    // Fast path: you played the stored move
    if (pv && pv[idxRef.current] === uci) {
      const answer = pv[idxRef.current + 1];
      idxRef.current += 2;
      remainRef.current -= 1;
      reply(answer);
      return true;
    }

    // Another move: ask Stockfish whether mate is still forced
    busyRef.current = true;
    setStatus("wait");
    setTone("info");
    setMessage("Checking your move...");
    const id = loadId.current;
    const remaining = remainRef.current;
    analyse(g.fen(), { depth: 10 })
      .then((r) => {
        if (id !== loadId.current) return;
        busyRef.current = false;
        if (r.mate !== null && r.mate < 0 && -r.mate <= remaining - 1 && r.best) {
          pvRef.current = null;
          remainRef.current -= 1;
          reply(r.best);
        } else {
          g.undo();
          setFen(g.fen());
          setLastMove(null);
          setStatus("play");
          wrong();
        }
      })
      .catch(() => {
        busyRef.current = false;
        g.undo();
        setFen(g.fen());
        setStatus("play");
        wrong();
      });
    return true;
  };

  const showHint = () => {
    if (status !== "play") return;
    const pv = pvRef.current;
    if (pv && pv[idxRef.current]) {
      setHint(pv[idxRef.current].slice(0, 2));
      setFailed(true); // a hint means no rating gain
    } else {
      setMessage("No hint for this line. Keep looking for the mate!");
    }
  };

  const startRush = () => {
    setMode("rush");
    setLeft(RUSH_TIME);
    setScore(0);
    setStrikes(0);
    setRushOver(false);
    load(pickNext(null, true));
  };

  const backToTraining = () => {
    setMode("train");
    setRushOver(false);
    load(pickNext(puzzle, false));
  };

  const squareStyles = buildSquareStyles({ fen, lastMove, targets });
  if (hint) {
    squareStyles[hint] = {
      ...(squareStyles[hint] || {}),
      boxShadow: "inset 0 0 0 5px rgba(255, 210, 74, 0.95)",
    };
  }

  const turn = gameRef.current.turn();
  const solvedCount = pool.filter((p) => stats.solved.includes(p.id)).length;
  const pct = pool.length ? Math.round((solvedCount / pool.length) * 100) : 0;
  const lvClass = `pz-l${Math.min(puzzle.mateIn, 3)}`;

  return (
    <div className="container">
      {rushOver && (
        <div className="modal-overlay">
          <div className={`modal-card ${score >= 5 ? "win" : ""}`}>
            <div className="modal-icon">⚡</div>
            <h2>{strikes >= 3 ? "Out of strikes" : "Time's up!"}</h2>
            <p className="modal-text">You solved</p>
            <div className="rush-score">{score}</div>
            <p className="modal-detail">Best: {Math.max(stats.rushBest, score)}</p>
            <div className="btn-row modal-actions">
              <button onClick={startRush}>Play Again</button>
              <button className="danger" onClick={backToTraining}>
                Training
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="pz-head">
        <h1>🧩 Puzzles</h1>
        <div className="pz-tabs">
          <button
            className={`pz-tab ${mode === "train" ? "on" : ""}`}
            onClick={backToTraining}
          >
            🎯 Training
          </button>
          <button
            className={`pz-tab ${mode === "rush" ? "on" : ""}`}
            onClick={startRush}
          >
            ⚡ Puzzle Rush
          </button>
        </div>
      </div>

      <div className="pz-stats">
        <div className="pz-stat">
          <span>🏅</span>
          <strong>{stats.rating}</strong>
          <small>Puzzle rating</small>
        </div>
        <div className="pz-stat">
          <span>🔥</span>
          <strong>{stats.streak}</strong>
          <small>Streak (best {stats.best})</small>
        </div>
        <div className="pz-stat">
          <span>✅</span>
          <strong>
            {solvedCount}/{pool.length}
          </strong>
          <small>Solved</small>
        </div>
        <div className="pz-stat">
          <span>⚡</span>
          <strong>{stats.rushBest}</strong>
          <small>Rush best</small>
        </div>
      </div>

      {mode === "train" && (
        <>
          <div className="pz-bar">
            <div className="pz-bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="pz-tabs" style={{ marginBottom: 16 }}>
            {[[0, "All"], [1, "Mate in 1"], [2, "Mate in 2"], [3, "Mate in 3"]].map(
              ([k, l]) => (
                <button
                  key={k}
                  className={`pz-tab ${filter === k ? "on" : ""}`}
                  onClick={() => setFilter(k)}
                >
                  {l}
                </button>
              )
            )}
          </div>
        </>
      )}

      <div className="board-layout">
        <div className="board-col">
          {mode === "rush" && (
            <div className="rush-top">
              <div className="rush-time">⏱ {mmss(left)}</div>
              <div className="rush-strikes">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={i < strikes ? "hit" : ""}>
                    ✖
                  </span>
                ))}
              </div>
              <div className="rush-pts">Score {score}</div>
              <div
                className="rush-bar"
                style={{ width: `${(Math.max(0, left) / RUSH_TIME) * 100}%` }}
              />
            </div>
          )}
          <div className="board-wrap">
            <Chessboard
              position={fen}
              onPieceDrop={onDrop}
              onPieceDragBegin={onDragBegin}
              onPieceDragEnd={() => setTargets([])}
              customSquareStyles={squareStyles}
              boardOrientation={orient}
              arePiecesDraggable={status === "play" && !rushOver}
              customLightSquareStyle={{ backgroundColor: board.light }}
              customDarkSquareStyle={{ backgroundColor: board.dark }}
            />
          </div>
        </div>

        <div className="side-panel">
          <div className="pz-title">
            <h3>Find the checkmate</h3>
            <span className={`pz-level ${lvClass}`}>Mate in {puzzle.mateIn}</span>
          </div>
          <p className="muted" style={{ marginBottom: 12 }}>
            Puzzle rating {puzzle.rating} ·{" "}
            <strong>{turn === "w" ? "White" : "Black"}</strong> to move
          </p>

          <div className={`pz-msg ${tone}`}>
            <span>{message}</span>
            {mode === "train" && delta !== null && (
              <b className={delta >= 0 ? "win" : "loss"}>
                {delta > 0 ? "+" : ""}
                {delta}
              </b>
            )}
          </div>

          {mode === "train" && status === "solved" && (
            <div className="pz-solved">
              <p>
                {delta !== null
                  ? `+${delta} rating. Streak ${stats.streak} 🔥`
                  : "Solved, but no rating gain this time."}
              </p>
              <button onClick={() => load(pickNext(puzzle, false))}>
                Next Puzzle →
              </button>
            </div>
          )}

          {mode === "train" && status !== "solved" && (
            <div className="btn-row" style={{ marginBottom: 16 }}>
              <button onClick={showHint} disabled={status !== "play"}>
                💡 Hint
              </button>
              <button
                className="danger"
                onClick={() => load(pickNext(puzzle, false))}
              >
                Skip
              </button>
            </div>
          )}

          {mode === "rush" && (
            <p className="muted">
              Find the mate. A wrong move costs a strike and moves to the next
              puzzle. Three strikes ends the run.
            </p>
          )}

          {mode === "train" && (
            <div className="gen-note">
              {generating ? (
                <span>⚙ Making new puzzles... ({bank.length} ready)</span>
              ) : (
                <span>{bank.length} generated puzzles ready</span>
              )}
              <button
                disabled={generating}
                onClick={() => setWant(bank.length + 20)}
              >
                + 20 more
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}