import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import api from "../services/api";
import { useTheme } from "../context/ThemeContext";
import { OPENINGS, sameMove } from "../utils/openings";
import { TRAPS } from "../utils/traps";
import { buildSquareStyles, targetsFor } from "../utils/boardStyles";
import { playSound } from "../utils/sounds";
import { useSearchParams } from "react-router-dom";

// Keep only lines whose every move is legal
function usable(items) {
  return items.filter((o) => {
    try {
      const c = new Chess();
      o.moves.forEach((m) => c.move(m));
      return true;
    } catch {
      return false;
    }
  });
}

function mastery(p) {
  if (!p || !p.runs) return { text: "New", cls: "op-new" };
  if (p.clean >= 3) return { text: "Mastered", cls: "op-done" };
  return { text: "Learning", cls: "op-mid" };
}

const progressKey = (item, mode) =>
  item.trap ? (mode === "defend" ? "trapd-" : "trap-") + item.key : item.key;

export default function Openings() {
  const { board } = useTheme();
  const openings = useMemo(() => usable(OPENINGS), []);
  const traps = useMemo(
    () => usable(TRAPS.map((t) => ({ ...t, trap: true }))),
    []
  );
  const [all, setAll] = useState({});
    const [params] = useSearchParams();
  const [tab, setTab] = useState(
    params.get("tab") === "traps" ? "traps" : "openings"
  );

  // Follow the link when you switch between Openings and Traps in the navbar
  useEffect(() => {
    setTab(params.get("tab") === "traps" ? "traps" : "openings");
    setSel(null);
    setSide("all");
    // eslint-disable-next-line
  }, [params]);
  const [sel, setSel] = useState(null);
  const [mode, setMode] = useState("learn");
  const [side, setSide] = useState("all");

  useEffect(() => {
    api
      .get("/openings/progress")
      .then((res) => setAll(res.data || {}))
      .catch(() => {});
  }, []);

  if (sel) {
    return (
      <Study
        key={sel.key + mode}
        item={sel}
        mode={mode}
        board={board}
        all={all}
        setAll={setAll}
        setMode={setMode}
        onBack={() => setSel(null)}
      />
    );
  }

  const isTraps = tab === "traps";
  const list = isTraps ? traps : openings;
  const shown = list.filter((o) => side === "all" || o.side === side);
  const masteredCount = list.filter(
    (o) => mastery(all[progressKey(o, "practice")]).cls === "op-done"
  ).length;

  return (
    <div className="container">
      <h1>📖 Opening Trainer</h1>
      <p className="subtitle">
        {isTraps
          ? "Spring famous traps on your opponent, or learn to avoid them. "
          : "Learn the first moves of famous openings, then practise them from memory. "}
        Mastered {masteredCount} of {list.length}.
      </p>

      <div className="pz-tabs" style={{ marginBottom: 12 }}>
        <button
          className={`pz-tab ${tab === "openings" ? "on" : ""}`}
          onClick={() => { setTab("openings"); setSide("all"); }}
        >
          📖 Openings
        </button>
        <button
          className={`pz-tab ${tab === "traps" ? "on" : ""}`}
          onClick={() => { setTab("traps"); setSide("all"); }}
        >
          🪤 Traps
        </button>
      </div>

      <div className="pz-tabs" style={{ marginBottom: 18 }}>
        {[["all", "All"], ["white", isTraps ? "Set as White" : "As White"], ["black", isTraps ? "Set as Black" : "As Black"]].map(([k, l]) => (
          <button key={k} className={`pz-tab ${side === k ? "on" : ""}`} onClick={() => setSide(k)}>
            {l}
          </button>
        ))}
      </div>

      <div className="op-grid">
        {shown.map((o) => {
          const m = mastery(all[progressKey(o, "practice")]);
          const d = mastery(all[progressKey(o, "defend")]);
          return (
            <div key={o.key} className="op-card">
              <div className="op-top">
                <span className="op-side">{o.side === "white" ? "♔ White" : "♚ Black"}</span>
                <span className="op-badges">
                  <span className={`op-badge ${m.cls}`}>{isTraps ? "Spring: " : ""}{m.text}</span>
                  {isTraps && <span className={`op-badge ${d.cls}`}>Defend: {d.text}</span>}
                </span>
              </div>
              <h3>{o.name}</h3>
              <p className="muted">{o.idea}</p>
              <p className="op-level">{o.level} · {Math.ceil(o.moves.length / 2)} moves</p>
              <div className="btn-row" style={{ flexWrap: "wrap" }}>
                <button onClick={() => { setMode("learn"); setSel(o); }}>📖 Learn</button>
                <button onClick={() => { setMode("practice"); setSel(o); }}>
                  {isTraps ? "🪤 Spring it" : "🎯 Practice"}
                </button>
                {isTraps && (
                  <button onClick={() => { setMode("defend"); setSel(o); }}>🛡 Defend</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Study({ item, mode, board, all, setAll, setMode, onBack }) {
  const { moves, notes, side } = item;
  const isTrap = !!item.trap;
  // In Defend mode you play the victim, the opposite side to the trapper
  const mySide = mode === "defend" ? (side === "white" ? "black" : "white") : side;
  const pkey = progressKey(item, mode);
  const m = mastery(all[pkey]);

  // ---------- Learn ----------
  const positions = useMemo(() => {
    const c = new Chess();
    const out = [{ fen: c.fen(), from: null, to: null }];
    moves.forEach((mv) => {
      const r = c.move(mv);
      out.push({ fen: c.fen(), from: r.from, to: r.to });
    });
    return out;
  }, [moves]);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (mode !== "learn") return;
    const onKey = (e) => {
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
      if (e.key === "ArrowRight") setStep((s) => Math.min(moves.length, s + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, moves.length]);

  // ---------- Practice and Defend ----------
  const gameRef = useRef(new Chess());
  const savedRef = useRef(false);
  const [fen, setFen] = useState(gameRef.current.fen());
  const [ply, setPly] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [ended, setEnded] = useState(null); // null | "fell" | "avoided"
  const [hint, setHint] = useState(null);
  const [targets, setTargets] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [msg, setMsg] = useState("Your move");
  const [tone, setTone] = useState("info");

  const finished = ply >= moves.length || ended === "avoided";
  const botTurn =
    !finished && !ended && (ply % 2 === 0 ? mySide === "black" : mySide === "white");

  const restart = () => {
    gameRef.current = new Chess();
    savedRef.current = false;
    setFen(gameRef.current.fen());
    setPly(0);
    setMistakes(0);
    setEnded(null);
    setHint(null);
    setTargets([]);
    setLastMove(null);
    setMsg("Your move");
    setTone("info");
  };

  const playBook = () => {
    const mv = gameRef.current.move(moves[ply]);
    setFen(gameRef.current.fen());
    setLastMove({ from: mv.from, to: mv.to });
    playSound(mv.captured ? "capture" : "move");
    return mv;
  };

  // The computer plays the book reply
  useEffect(() => {
    if (mode === "learn" || !botTurn) return;
    const t = setTimeout(() => {
      playBook();
      if (isTrap && ply === item.blunder) {
        setTone("good");
        setMsg(notes[ply + 1] || "The opponent fell for the trap!");
      }
      setPly(ply + 1);
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [mode, botTurn, ply]);

  // After you fall for a trap, the rest of the line plays out
  useEffect(() => {
    if (mode !== "defend" || ended !== "fell" || ply >= moves.length) return;
    const t = setTimeout(() => {
      playBook();
      setPly(ply + 1);
    }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [mode, ended, ply]);

  // Save the run when it is finished
  useEffect(() => {
    if (mode === "learn" || !finished || savedRef.current) return;
    savedRef.current = true;
    playSound("end");
    const total = mistakes + (ended === "fell" ? 1 : 0);
    if (ended === "fell") {
      setTone("bad");
      setMsg("You fell for the trap!");
    } else if (ended === "avoided") {
      setTone("good");
      setMsg("You avoided the trap! 🛡");
    } else {
      setTone("good");
      setMsg(total === 0 ? (isTrap ? "Trap sprung! 🎉" : "Perfect run! 🎉") : `Line complete with ${total} mistake${total > 1 ? "s" : ""}`);
    }
    api
      .put(`/openings/progress/${pkey}`, { mistakes: total })
      .then((res) => setAll(res.data))
      .catch(() => {});
    // eslint-disable-next-line
  }, [finished]);

  const onDragBegin = (piece, square) => {
    if (finished || botTurn || ended) return;
    if (piece[0] !== (mySide === "white" ? "w" : "b")) return;
    setTargets(targetsFor(gameRef.current.fen(), square));
  };

  const onDrop = (from, to) => {
    setTargets([]);
    setHint(null);
    if (finished || botTurn || ended) return false;

    const test = new Chess(gameRef.current.fen());
    let tried;
    try {
      tried = test.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    const isBook = sameMove(tried.san, moves[ply]);

    // Defend mode: at the poisoned move you may play anything
    if (mode === "defend" && ply === item.blunder) {
      if (isBook) {
        playBook();
        setEnded("fell");
        setTone("bad");
        setMsg(notes[ply + 1] || "You fell for the trap!");
      } else {
        const mv = gameRef.current.move({ from, to, promotion: "q" });
        setFen(gameRef.current.fen());
        setLastMove({ from: mv.from, to: mv.to });
        playSound(mv.captured ? "capture" : "move");
        setEnded("avoided");
      }
      setPly(ply + 1);
      return true;
    }

    if (!isBook) {
      const expected = new Chess(gameRef.current.fen()).move(moves[ply]);
      setMistakes((x) => x + 1);
      setHint(expected.from);
      setTone("bad");
      setMsg(
        mode === "defend"
          ? "Play the book move to reach the trap. Look at the highlighted piece."
          : "Not the book move. Look at the highlighted piece."
      );
      return false;
    }

    playBook();
    setTone("good");
    setMsg(notes[ply + 1] || "Correct!");
    setPly(ply + 1);
    return true;
  };

  // ---------- Learn view ----------
  if (mode === "learn") {
    const cur = positions[step];
    const styles = buildSquareStyles({
      fen: cur.fen,
      lastMove: cur.from ? { from: cur.from, to: cur.to } : null,
      targets: [],
    });
    const atBlunder = isTrap && step === item.blunder + 1;
    return (
      <div className="container">
        <h2>{isTrap ? "🪤" : "📖"} {item.name}</h2>
        <p className="subtitle" style={{ marginTop: 0 }}>{item.idea}</p>
        <div className="board-layout">
          <div className="board-col">
            <div className="board-wrap">
              <Chessboard
                position={cur.fen}
                arePiecesDraggable={false}
                boardOrientation={side}
                customSquareStyles={styles}
                customLightSquareStyle={{ backgroundColor: board.light }}
                customDarkSquareStyle={{ backgroundColor: board.dark }}
              />
            </div>
          </div>
          <div className="side-panel">
            <span className={`op-badge ${m.cls}`}>{m.text}</span>
            <h3 className="status" style={{ marginTop: 12 }}>
              {step === 0 ? "Starting position" : `${Math.ceil(step / 2)}${step % 2 ? "." : "..."} ${moves[step - 1]}`}
            </h3>
            <div className={`pz-msg ${atBlunder ? "bad" : "info"}`}>
              {step === 0
                ? `You play ${side === "white" ? "White" : "Black"}. Press ▶ to start.`
                : atBlunder
                ? "⚠ " + (notes[step] || "This is the mistake.")
                : notes[step] || "A natural developing move."}
            </div>
            {isTrap && step === moves.length && (
              <div className="pz-solved">
                <p>{item.punish}</p>
              </div>
            )}
            <div className="btn-row" style={{ marginBottom: 14 }}>
              <button onClick={() => setStep(0)}>⏮</button>
              <button onClick={() => setStep((s) => Math.max(0, s - 1))}>◀</button>
              <button onClick={() => setStep((s) => Math.min(moves.length, s + 1))}>▶</button>
              <button onClick={() => setStep(moves.length)}>⏭</button>
            </div>
            <div className="move-list">
              {moves.map((mv, i) =>
                i % 2 === 0 ? (
                  <div key={i} className="move-row">
                    <span className="move-no">{i / 2 + 1}.</span>
                    {[i, i + 1].map((k) =>
                      moves[k] ? (
                        <span key={k} className={step === k + 1 ? "win" : ""} style={{ cursor: "pointer" }} onClick={() => setStep(k + 1)}>
                          {moves[k]}
                        </span>
                      ) : (
                        <span key={k} />
                      )
                    )}
                  </div>
                ) : null
              )}
            </div>
            <div className="btn-row" style={{ flexWrap: "wrap" }}>
              <button onClick={() => setMode("practice")}>{isTrap ? "🪤 Spring it" : "🎯 Practice"}</button>
              {isTrap && <button onClick={() => setMode("defend")}>🛡 Defend</button>}
              <button className="danger" onClick={onBack}>Back</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Practice and Defend view ----------
  const styles = buildSquareStyles({ fen, lastMove, targets });
  if (hint) {
    styles[hint] = {
      ...(styles[hint] || {}),
      boxShadow: "inset 0 0 0 5px rgba(255, 210, 74, 0.95)",
    };
  }
  const title =
    mode === "defend"
      ? `🛡 Defend: ${item.name}`
      : `${isTrap ? "🪤" : "🎯"} ${item.name}`;
  const help =
    mode === "defend"
      ? `You play ${mySide === "white" ? "White" : "Black"}. Follow the book, but do not take the poisoned move!`
      : `Play the ${mySide === "white" ? "White" : "Black"} moves from memory.`;

  return (
    <div className="container">
      <h2>{title}</h2>
      <p className="subtitle" style={{ marginTop: 0 }}>{help}</p>
      <div className="board-layout">
        <div className="board-col">
          <div className="board-wrap">
            <Chessboard
              position={fen}
              onPieceDrop={onDrop}
              onPieceDragBegin={onDragBegin}
              onPieceDragEnd={() => setTargets([])}
              customSquareStyles={styles}
              boardOrientation={mySide}
              arePiecesDraggable={!finished && !botTurn && !ended}
              customLightSquareStyle={{ backgroundColor: board.light }}
              customDarkSquareStyle={{ backgroundColor: board.dark }}
            />
          </div>
        </div>
        <div className="side-panel">
          <span className={`op-badge ${m.cls}`}>{m.text}</span>
          <p className="muted" style={{ margin: "10px 0" }}>
            Progress: {Math.min(ply, moves.length)} of {moves.length} moves ·{" "}
            Mistakes: <strong>{mistakes}</strong>
          </p>
          <div className={`pz-msg ${tone}`}>
            {botTurn ? "Opponent is playing..." : msg}
          </div>

          {finished && (
            <div className="pz-solved">
              {isTrap && <p>{item.punish}</p>}
              <p>
                {mode === "defend"
                  ? ended === "avoided"
                    ? "Three clean runs make you a master of defending this trap."
                    : "Try again and pick a different move at the poisoned moment."
                  : mistakes === 0
                  ? "Clean run! Three clean runs make you a master."
                  : "Try again for a clean run with no mistakes."}
              </p>
              <button onClick={restart}>Play again</button>
            </div>
          )}

          <div className="btn-row" style={{ marginTop: 12, flexWrap: "wrap" }}>
            <button onClick={restart}>Restart</button>
            <button onClick={() => setMode("learn")}>📖 Learn</button>
            <button className="danger" onClick={onBack}>Back</button>
          </div>
        </div>
      </div>
    </div>
  );
}