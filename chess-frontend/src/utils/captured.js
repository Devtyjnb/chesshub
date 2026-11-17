import { Chess } from "chess.js";

const START = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const ORDER = ["q", "r", "b", "n", "p"];

const GLYPH_WHITE = { p: "♙", n: "♘", b: "♗", r: "♖", q: "♕" };
const GLYPH_BLACK = { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛" };

// Pieces each side has captured, plus the material lead
export function capturedInfo(fen) {
  const count = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
  };
  new Chess(fen).board().forEach((row) =>
    row.forEach((p) => {
      if (p && p.type !== "k") count[p.color][p.type] += 1;
    })
  );

  const list = (color) => {
    // pieces of `color` that are missing from the board
    const out = [];
    ORDER.forEach((t) => {
      const missing = Math.max(0, START[t] - count[color][t]);
      for (let i = 0; i < missing; i++) {
        out.push(color === "w" ? GLYPH_WHITE[t] : GLYPH_BLACK[t]);
      }
    });
    return out;
  };

  const material = (color) =>
    ORDER.reduce((sum, t) => sum + count[color][t] * VALUE[t], 0);

  const diff = material("w") - material("b");

  return {
    // pieces White has captured are the missing Black pieces, and vice versa
    byWhite: list("b"),
    byBlack: list("w"),
    whiteLead: diff > 0 ? diff : 0,
    blackLead: diff < 0 ? -diff : 0,
  };
}