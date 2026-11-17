import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Chessboard } from "react-chessboard";
import { useTheme } from "../context/ThemeContext";
import { buildSquareStyles } from "../utils/boardStyles";
import { runAnalysis, LABELS, winPct, evalText } from "../utils/analysis";

const SHOWN = ["brilliant", "great", "best", "excellent", "good", "book", "inaccuracy", "mistake", "blunder"];

// Round badge on the square the piece moved to
function MoveBadge({ move, flipped }) {
  if (!move) return null;
  const lab = LABELS[move.label];
  const file = move.to.charCodeAt(0) - 97;
  const rank = Number(move.to[1]);
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank - 1 : 8 - rank;
  return (
    <div
      key={move.to + move.label}
      className="move-badge"
      style={{
        left: `${(col + 1) * 12.5}%`,
        top: `${row * 12.5}%`,
        background: lab.color,
      }}
      title={lab.text}
    >
      {lab.icon}
    </div>
  );
}

export default function Analysis() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { board } = useTheme();
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [showAlt, setShowAlt] = useState(false);

  const moves = state?.moves || [];
  const flipped = state?.myColor === "Black";
  const backTo = state?.backTo || "/profile";
  const backLabel = state?.backLabel || "Back to Profile";

  useEffect(() => {
    if (!moves.length) return;
    let cancelled = false;
    runAnalysis(
      moves,
      (done, total) => !cancelled && setProgress({ done, total }),
      () => cancelled
    )
      .then((r) => {
        if (!cancelled && r) setResult(r);
      })
      .catch(() => !cancelled && setError("Could not run the engine."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line
  }, []);

  const last = result ? result.fens.length - 1 : 0;

  // Leave the "better move" view when you step to another move
  useEffect(() => {
    setShowAlt(false);
  }, [step]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
      if (e.key === "ArrowRight") setStep((s) => Math.min(last, s + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  if (!state || !moves.length) {
    return (
      <div className="container">
        <p className="muted">Finish a game and click Analysis.</p>
        <button onClick={() => navigate("/profile")}>Go to Profile</button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <p className="error">{error}</p>
        <button onClick={() => navigate(backTo)}>{backLabel}</button>
      </div>
    );
  }

  if (!result) {
    const pct = Math.round((progress.done / progress.total) * 100);
    return (
      <div className="container">
        <h2>Analysing game...</h2>
        <p className="muted">
          Stockfish is checking every position ({progress.done} of {progress.total}).
        </p>
        <div className="progress">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <p className="muted" style={{ marginTop: 10 }}>{pct}%</p>
      </div>
    );
  }

  const { fens, infos, evals, summary } = result;
  const move = step > 0 ? infos[step - 1] : null;
  const altView = showAlt && move && move.alt;

  // In the "better move" view we go back to the position before the move
  const fen = altView ? fens[step - 1] : fens[step];
  const cp = evals[step].cp;
  const white = winPct(cp);
  const lastMove = move && !altView ? { from: move.from, to: move.to } : null;
  const squareStyles = buildSquareStyles({ fen, lastMove, targets: [] });

  let arrows = [];
  if (altView) {
    arrows = [
      [move.from, move.to, "rgba(220, 38, 38, 0.85)"],
      [move.bestUci.slice(0, 2), move.bestUci.slice(2, 4), "rgba(34, 197, 94, 0.9)"],
    ];
  } else {
    const bestUci = evals[step].best;
    if (bestUci && step < last) {
      arrows = [[bestUci.slice(0, 2), bestUci.slice(2, 4), "rgba(27, 172, 166, 0.85)"]];
    }
  }

  const lab = move ? LABELS[move.label] : null;

  const Row = ({ side, name }) => (
    <div className="sum-col">
      <h4>{name}</h4>
      <div className="sum-acc">{summary[side].accuracy.toFixed(1)}%</div>
      <p className="muted">accuracy</p>
      {SHOWN.filter((k) => summary[side].counts[k]).map((k) => (
        <div key={k} className="sum-line">
          <span style={{ color: LABELS[k].color }}>
            {LABELS[k].icon} {LABELS[k].text}
          </span>
          <strong>{summary[side].counts[k]}</strong>
        </div>
      ))}
    </div>
  );

  return (
    <div className="container">
      <h2 style={{ marginBottom: 4 }}>
        Analysis: {state.white} vs {state.black}
      </h2>
      <p className="subtitle" style={{ marginTop: 0 }}>{state.result}</p>

      <div className="board-layout">
        <div className="analysis-board">
          <div className="eval-bar" title={evalText(cp)}>
            <div
              className="eval-fill"
              style={{
                height: `${white}%`,
                [flipped ? "top" : "bottom"]: 0,
              }}
            />
            <span className="eval-num">{evalText(cp)}</span>
          </div>
          <div className="board-wrap" style={{ position: "relative" }}>
            <Chessboard
              position={fen}
              arePiecesDraggable={false}
              boardOrientation={flipped ? "black" : "white"}
              customSquareStyles={squareStyles}
              customArrows={arrows}
              customLightSquareStyle={{ backgroundColor: board.light }}
              customDarkSquareStyle={{ backgroundColor: board.dark }}
            />
            {!altView && <MoveBadge move={move} flipped={flipped} />}
          </div>
        </div>

        <div className="side-panel">
          <h3 className="status">
            {move ? (
              <>
                {move.san}{" "}
                <span style={{ color: lab.color }}>
                  {lab.icon} {lab.text}
                </span>
              </>
            ) : (
              "Starting position"
            )}
          </h3>

          {move && (
            <div className="explain" style={{ borderColor: lab.color }}>
              <p>{move.explain}</p>

              {move.alt && (
                <div className="explain-alt">
                  <p>
                    You could have played <strong>{move.alt}</strong>{" "}
                    <span className="muted">
                      (engine score {evalText(move.bestEval)} instead of{" "}
                      {evalText(move.playedEval)}, from White's side)
                    </span>
                  </p>
                  <button onClick={() => setShowAlt((s) => !s)}>
                    {altView ? "Back to the game move" : "Show it on the board"}
                  </button>
                  {altView && (
                    <p className="muted" style={{ marginTop: 8 }}>
                      <span style={{ color: "#dc2626" }}>● Red</span> is your move,{" "}
                      <span style={{ color: "#22c55e" }}>● green</span> is the better one.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="btn-row" style={{ marginBottom: 14 }}>
            <button onClick={() => setStep(0)}>⏮</button>
            <button onClick={() => setStep((s) => Math.max(0, s - 1))}>◀</button>
            <button onClick={() => setStep((s) => Math.min(last, s + 1))}>▶</button>
            <button onClick={() => setStep(last)}>⏭</button>
          </div>

          <div className="move-list">
            {infos.map((m, i) =>
              i % 2 === 0 ? (
                <div key={i} className="move-row">
                  <span className="move-no">{i / 2 + 1}.</span>
                  {[infos[i], infos[i + 1]].map((mv, k) =>
                    mv ? (
                      <span
                        key={k}
                        className={step === i + k + 1 ? "win" : ""}
                        style={{ cursor: "pointer" }}
                        onClick={() => setStep(i + k + 1)}
                      >
                        {mv.san}{" "}
                        <b style={{ color: LABELS[mv.label].color }}>
                          {LABELS[mv.label].icon}
                        </b>
                      </span>
                    ) : (
                      <span key={k} />
                    )
                  )}
                </div>
              ) : null
            )}
          </div>

          <button onClick={() => navigate(backTo)}>{backLabel}</button>
        </div>
      </div>

      <div className="summary">
        <Row side="w" name={`White: ${state.white}`} />
        <Row side="b" name={`Black: ${state.black}`} />
      </div>
    </div>
  );
}