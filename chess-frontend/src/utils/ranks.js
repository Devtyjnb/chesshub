export const RANKS = [
  { min: 1900, name: "King", icon: "♚", color: "#ffd24a" },
  { min: 1700, name: "Queen", icon: "♛", color: "#ff9a3c" },
  { min: 1500, name: "Rook", icon: "♜", color: "#b07cff" },
  { min: 1300, name: "Bishop", icon: "♝", color: "#5aa9ff" },
  { min: 1100, name: "Knight", icon: "♞", color: "#6fcf7f" },
  { min: 0, name: "Pawn", icon: "♟\uFE0E", color: "#d99a62" },
];

export function getRank(rating) {
  return RANKS.find((r) => rating >= r.min) || RANKS[RANKS.length - 1];
}