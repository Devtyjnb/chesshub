import { Chess } from "chess.js";

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// Score of the position from White's point of view
function evaluate(chess) {
  let score = 0;
  const rows = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = rows[r][c];
      if (!piece) continue;
      let v = VALUE[piece.type];
      const dist = Math.abs(r - 3.5) + Math.abs(c - 3.5);
      if (piece.type === "p" || piece.type === "n" || piece.type === "b") {
        v += (7 - dist) * 3; // pieces like the centre
      }
      if (piece.type === "p") {
        const advance = piece.color === "w" ? 6 - r : r - 1;
        v += advance * 5; // pawns like to advance
      }
      score += piece.color === "w" ? v : -v;
    }
  }
  return score;
}

function orderedMoves(chess) {
  const moves = chess.moves({ verbose: true });
  // try captures first, which makes pruning much faster
  return moves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));
}

function minimax(chess, depth, alpha, beta, maximizing) {
  if (chess.isCheckmate()) {
    // the side to move has been mated
    return maximizing ? -100000 - depth : 100000 + depth;
  }
  if (chess.isGameOver()) return 0; // draw
  if (depth === 0) return evaluate(chess);

  const moves = orderedMoves(chess);
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move({ from: m.from, to: m.to, promotion: m.promotion });
      best = Math.max(best, minimax(chess, depth - 1, alpha, beta, false));
      chess.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      chess.move({ from: m.from, to: m.to, promotion: m.promotion });
      best = Math.min(best, minimax(chess, depth - 1, alpha, beta, true));
      chess.undo();
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

// level 1 = Easy, 2 = Medium, 3 = Hard
export function getBestMove(fen, level) {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const pick = (m) => ({ from: m.from, to: m.to, promotion: m.promotion });

  // Easy bot plays a random move 35% of the time
  if (level === 1 && Math.random() < 0.35) {
    return pick(moves[Math.floor(Math.random() * moves.length)]);
  }

  const botIsWhite = chess.turn() === "w";
  const shuffled = [...moves].sort(() => Math.random() - 0.5);

  let bestScore = botIsWhite ? -Infinity : Infinity;
  let bestMove = shuffled[0];

  for (const m of shuffled) {
    chess.move(pick(m));
    const score = minimax(chess, level - 1, -Infinity, Infinity, !botIsWhite);
    chess.undo();
    if (botIsWhite ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return pick(bestMove);
}