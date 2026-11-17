import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { useTheme } from "../context/ThemeContext";
import { buildSquareStyles } from "../utils/boardStyles";

export default function Replay() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { board } = useTheme();
  const [step, setStep] = useState(0);

  const moves = state?.moves || [];

  // Build the position after each move
  const positions = [];
  const moveObjs = [];
  const chess = new Chess();
  positions.push(chess.fen());
  for (const m of moves) {
    try {
      moveObjs.push(chess.move(m));
      positions.push(chess.fen());
    } catch {
      break;
    }
  }
  const last = positions.length - 1;

  // Arrow keys step through the game
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
      if (e.key === "ArrowRight") setStep((s) => Math.min(last, s + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  if (!state) {
    return (
      <div className="container">
        <p className="muted">Open a game from your profile to replay it.</p>
        <button onClick={() => navigate("/profile")}>Go to Profile</button>
      </div>
    );
  }

  const lastMove = step > 0 ? moveObjs[step - 1] : null;
  const squareStyles = buildSquareStyles({
    fen: positions[step],
    lastMove,
    targets: [],
  });

  return (
    <div className="container">
      <h2 style={{ marginBottom: "6px" }}>
        Replay: {state.white} vs {state.black}
      </h2>
      <p className="subtitle" style={{ marginTop: 0 }}>
        {state.result}
      </p>

      <div className="board-layout">
        <div className="board-wrap">
          <Chessboard
            position={positions[step]}
            arePiecesDraggable={false}
            customSquareStyles={squareStyles}
            customLightSquareStyle={{ backgroundColor: board.light }}
            customDarkSquareStyle={{ backgroundColor: board.dark }}
          />
        </div>

        <div className="side-panel">
          <h3 className="status">
            Move {step} of {last}
          </h3>

          <div className="btn-row" style={{ marginBottom: "16px" }}>
            <button onClick={() => setStep(0)}>⏮</button>
            <button onClick={() => setStep((s) => Math.max(0, s - 1))}>◀</button>
            <button onClick={() => setStep((s) => Math.min(last, s + 1))}>▶</button>
            <button onClick={() => setStep(last)}>⏭</button>
          </div>
          <p className="muted" style={{ marginBottom: "12px" }}>
            Tip: use the left and right arrow keys.
          </p>

          <div className="move-list">
            {moves.map((m, i) =>
              i % 2 === 0 ? (
                <div key={i} className="move-row">
                  <span className="move-no">{i / 2 + 1}.</span>
                  <span
                    className={step === i + 1 ? "win" : ""}
                    style={{ cursor: "pointer" }}
                    onClick={() => setStep(i + 1)}
                  >
                    {m}
                  </span>
                  <span
                    className={step === i + 2 ? "win" : ""}
                    style={{ cursor: "pointer" }}
                    onClick={() => moves[i + 1] && setStep(i + 2)}
                  >
                    {moves[i + 1] || ""}
                  </span>
                </div>
              ) : null
            )}
          </div>

          <button onClick={() => navigate("/profile")}>Back to Profile</button>
        </div>
      </div>
    </div>
  );
}