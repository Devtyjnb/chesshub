import { Chess } from "chess.js";
import { analyse } from "./stockfish";

const rnd = (n) => Math.floor(Math.random() * n);

// Prefers captures and checks, so the games get tactical
function randomMove(c) {
  const moves = c.moves({ verbose: true });
  if (!moves.length) return null;
  const sharp = moves.filter((m) => m.captured || m.san.includes("+"));
  const pool = sharp.length && Math.random() < 0.55 ? sharp : moves;
  return pool[rnd(pool.length)];
}

// Returns { id, fen, mateIn, pv, rating } or null if none was found
export async function makePuzzle(isCancelled) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const c = new Chess();
    const limit = 36 + rnd(60);

    for (let ply = 0; ply < limit; ply++) {
      if (isCancelled()) return null;
      const m = randomMove(c);
      if (!m) break;
      c.move({ from: m.from, to: m.to, promotion: m.promotion });
      if (c.isGameOver()) break;

      // Look for a forced mate every third move
      if (ply < 18 || ply % 3 !== 0) continue;

      const fen = c.fen();
      const r = await analyse(fen, { depth: 8 });
      if (r.mate === null || r.mate < 1 || r.mate > 3) continue;
      if (r.pv.length < 2 * r.mate - 1) continue;

      // Mate in 1 is too easy, so keep only some of them
      if (r.mate === 1 && Math.random() < 0.7) continue;

      // Replay the line: it must end in checkmate
      const pv = r.pv.slice(0, 2 * r.mate - 1);
      try {
        const t = new Chess(fen);
        pv.forEach((u) =>
          t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
        );
        if (!t.isCheckmate()) continue;
      } catch {
        continue;
      }

      return {
        id: fen,
        fen,
        mateIn: r.mate,
        pv,
        rating: 500 + 350 * (r.mate - 1) + rnd(120),
      };
    }
  }
  return null;
}