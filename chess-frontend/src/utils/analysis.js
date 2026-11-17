import { Chess } from "chess.js";
import { analyse } from "./stockfish";

const DEPTH = 10;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

export const LABELS = {
  brilliant: { text: "Brilliant", icon: "!!", color: "#1baca6" },
  great: { text: "Great", icon: "!", color: "#5c8bb0" },
  best: { text: "Best", icon: "★", color: "#96bc4b" },
  excellent: { text: "Excellent", icon: "✓", color: "#96bc4b" },
  good: { text: "Good", icon: "✓", color: "#8aa86a" },
  book: { text: "Book", icon: "📖", color: "#a88865" },
  inaccuracy: { text: "Inaccuracy", icon: "?!", color: "#f7c631" },
  mistake: { text: "Mistake", icon: "?", color: "#e58f2a" },
  blunder: { text: "Blunder", icon: "??", color: "#ca3431" },
};

// Chance of winning (0 to 100) from a centipawn score
export const winPct = (cp) =>
  50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

// Score from White's point of view
function whiteCp(fen, r) {
  const turn = fen.split(" ")[1];
  let v = r.cp;
  if (r.mate !== null) v = (r.mate > 0 ? 1 : -1) * (10000 - Math.abs(r.mate) * 10);
  return turn === "w" ? v : -v;
}

async function evalPosition(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { cp: c.turn() === "w" ? -10000 : 10000, best: null };
  if (c.isGameOver()) return { cp: 0, best: null };
  const r = await analyse(fen, { depth: DEPTH });
  return { cp: whiteCp(fen, r), best: r.best };
}

export function evalText(cp) {
  if (Math.abs(cp) >= 9000) {
    const n = Math.ceil((10000 - Math.abs(cp)) / 10);
    return (cp > 0 ? "+M" : "-M") + n;
  }
  return (cp > 0 ? "+" : "") + (cp / 100).toFixed(1);
}

// Turns an engine move ("e2e4") into notation ("e4") in a given position
function sanOf(fen, uci) {
  if (!uci) return null;
  try {
    const m = new Chess(fen).move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    return { san: m.san, captured: m.captured || null };
  } catch {
    return null;
  }
}

// A short, plain-English reason for the label
function explain(f) {
  const { label, info, loss, bestSan, bestCap, replySan, replyCap, missedMate, allowsMate } = f;

  switch (label) {
    case "brilliant":
      return `Brilliant! You give up your ${NAME[info.piece]}, but the position stays strong and the engine confirms the sacrifice works.`;
    case "great":
      return `Great move! Your opponent just slipped, and ${info.san} is exactly the right way to punish it.`;
    case "book":
      return "A standard opening move that follows well-known theory.";
    case "best":
      if (info.san.includes("#")) return "Checkmate! The game ends here.";
      if (info.promotion) return "The best move: promoting the pawn gives you a powerful new piece.";
      if (info.san.includes("+") && info.captured)
        return `The best move: it wins a ${NAME[info.captured]} with check.`;
      if (info.san.includes("+")) return "The best move: it gives check and keeps the initiative.";
      if (info.captured)
        return `The best move: you win a ${NAME[info.captured]} and keep the position under control.`;
      if (info.san.startsWith("O-O"))
        return "The best move: castling keeps your king safe and brings the rook into play.";
      return "This is the engine's top choice for the position.";
    case "excellent":
      return `An excellent move, almost as strong as the best one${bestSan ? ` (${bestSan})` : ""}.`;
    case "good":
      return `A decent move, but ${bestSan || "another move"} was a little stronger.`;
    default: {
      const head =
        label === "blunder"
          ? `A blunder (about ${Math.round(loss)}% less chance of winning). `
          : label === "mistake"
          ? `A mistake (about ${Math.round(loss)}% less chance of winning). `
          : `A small inaccuracy (about ${Math.round(loss)}% less chance of winning). `;

      let why;
      if (allowsMate) {
        why = "This lets your opponent force checkmate.";
      } else if (missedMate && bestSan) {
        why = `You missed a forced checkmate: ${bestSan} wins the game.`;
      } else if (replyCap && replySan && loss >= 5) {
        why = `It lets your opponent play ${replySan}, winning your ${NAME[replyCap]}.`;
      } else if (bestCap && bestSan) {
        why = `You missed a chance to win a ${NAME[bestCap]} with ${bestSan}.`;
      } else {
        why = `It hands your opponent a better position${bestSan ? `, and ${bestSan} was stronger` : ""}.`;
      }
      return head + why;
    }
  }
}

// Analyses a whole game. Returns null if cancelled.
export async function runAnalysis(moves, onProgress, isCancelled) {
  const chess = new Chess();
  const fens = [chess.fen()];
  const infos = [];

  for (const san of moves) {
    try {
      const m = chess.move(san);
      infos.push({
        san: m.san,
        from: m.from,
        to: m.to,
        color: m.color,
        piece: m.piece,
        captured: m.captured,
        promotion: m.promotion,
        uci: m.from + m.to + (m.promotion || ""),
      });
      fens.push(chess.fen());
    } catch {
      break;
    }
  }

  const evals = [];
  for (let i = 0; i < fens.length; i++) {
    if (isCancelled()) return null;
    evals.push(await evalPosition(fens[i]));
    onProgress(i + 1, fens.length);
  }

  const summary = {
    w: { acc: [], counts: {} },
    b: { acc: [], counts: {} },
  };

  infos.forEach((info, i) => {
    const wb = winPct(evals[i].cp);
    const wa = winPct(evals[i + 1].cp);
    const mb = info.color === "w" ? wb : 100 - wb;
    const ma = info.color === "w" ? wa : 100 - wa;
    const loss = Math.max(0, mb - ma);
    const isBest = info.uci === evals[i].best;

    // A sacrifice: a piece moved to a square where it can be captured
    const after = new Chess(fens[i + 1]);
    const attackers = after
      .moves({ verbose: true })
      .filter((m) => m.to === info.to && m.captured);
    const gain = info.captured ? VAL[info.captured] : 0;
    const sacrifice =
      !info.promotion &&
      VAL[info.piece] >= 3 &&
      attackers.length > 0 &&
      VAL[info.piece] - gain >= 2;

    const prev = i > 0 ? infos[i - 1].label : null;
    const opponentErred = prev === "mistake" || prev === "blunder";

    let label;
    if (i < 8 && loss < 5) label = "book";
    else if (sacrifice && loss <= 2 && mb <= 85 && ma >= 45) label = "brilliant";
    else if (opponentErred && (isBest || loss <= 1) && ma >= 40) label = "great";
    else if (isBest || loss <= 0.5) label = "best";
    else if (loss <= 2) label = "excellent";
    else if (loss <= 5) label = "good";
    else if (loss <= 10) label = "inaccuracy";
    else if (loss <= 20) label = "mistake";
    else label = "blunder";

    info.label = label;
    info.loss = loss;

    // What the engine would have played here, and how the opponent can reply
    const best = sanOf(fens[i], evals[i].best);
    const reply = sanOf(fens[i + 1], evals[i + 1].best);
    const sign = info.color === "w" ? 1 : -1;
    const before = evals[i].cp * sign;
    const afterScore = evals[i + 1].cp * sign;

    info.bestUci = evals[i].best;
    info.bestSan = best ? best.san : null;
    info.bestEval = evals[i].cp;
    info.playedEval = evals[i + 1].cp;
    // Show the alternative only when the move was clearly weaker
    info.alt = !isBest && loss > 2 && best ? best.san : null;

    info.explain = explain({
      label,
      info,
      loss,
      bestSan: best ? best.san : null,
      bestCap: best ? best.captured : null,
      replySan: reply ? reply.san : null,
      replyCap: reply ? reply.captured : null,
      missedMate: before >= 9000 && afterScore < 9000,
      allowsMate: afterScore <= -9000 && before > -9000,
    });

    const acc = Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.09 * loss) - 3.1669));
    const s = summary[info.color];
    s.acc.push(acc);
    s.counts[label] = (s.counts[label] || 0) + 1;
  });

  // Mix of the plain average and the worst moves, so mistakes really hurt
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const score = (a) => {
    if (!a.length) return 0;
    const worst = [...a].sort((x, y) => x - y).slice(0, Math.max(1, Math.ceil(a.length / 4)));
    return avg(a) * 0.5 + avg(worst) * 0.5;
  };
  summary.w.accuracy = score(summary.w.acc);
  summary.b.accuracy = score(summary.b.acc);

  return { fens, infos, evals, summary };
}