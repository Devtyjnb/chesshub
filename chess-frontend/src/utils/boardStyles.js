import { Chess } from "chess.js";

const LAST_MOVE = { backgroundColor: "rgba(255, 215, 0, 0.38)" };
const DOT = {
  backgroundImage:
    "radial-gradient(circle, rgba(0,0,0,0.28) 22%, transparent 24%)",
};
const RING = {
  backgroundImage:
    "radial-gradient(circle, transparent 55%, rgba(0,0,0,0.3) 57%, rgba(0,0,0,0.3) 70%, transparent 72%)",
};
const CHECK = {
  backgroundImage:
    "radial-gradient(circle, rgba(255,0,0,0.95) 0%, rgba(231,0,0,0.6) 35%, rgba(169,0,0,0) 75%)",
};

// Works out the last move from a list of SAN moves
export function lastMoveOf(history) {
  const chess = new Chess();
  let last = null;
  for (const san of history) {
    try {
      last = chess.move(san);
    } catch {
      break;
    }
  }
  return last ? { from: last.from, to: last.to } : null;
}

// Squares a piece on `square` can move to
export function targetsFor(fen, square) {
  const chess = new Chess(fen);
  return chess
    .moves({ square, verbose: true })
    .map((m) => ({ to: m.to, capture: !!m.captured }));
}

// Builds the customSquareStyles object for react-chessboard
export function buildSquareStyles({ fen, lastMove, targets = [] }) {
  const styles = {};
  const add = (sq, st) => {
    styles[sq] = { ...(styles[sq] || {}), ...st };
  };

  if (lastMove) {
    add(lastMove.from, LAST_MOVE);
    add(lastMove.to, LAST_MOVE);
  }

  const chess = new Chess(fen);
  if (chess.inCheck()) {
    const turn = chess.turn();
    chess.board().forEach((row) =>
      row.forEach((p) => {
        if (p && p.type === "k" && p.color === turn) add(p.square, CHECK);
      })
    );
  }

  targets.forEach((t) => add(t.to, t.capture ? RING : DOT));
  return styles;
}