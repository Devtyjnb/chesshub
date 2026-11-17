// fen = position, moves = solution in UCI ("e2e4"), starting with YOUR move.
// With 3 moves: your move, the computer's reply, your mating move.
// Any move that gives checkmate is accepted on your last move.
// rating = difficulty. The page drops any puzzle that does not end in mate.
export const PUZZLES = [
  // ---------- Mate in 1 ----------
  { title: "Back-rank rook", level: "Mate in 1", rating: 500, fen: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", moves: ["a1a8"] },
  { title: "Queen finishes", level: "Mate in 1", rating: 500, fen: "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1", moves: ["f7g7"] },
  { title: "Corner rook", level: "Mate in 1", rating: 550, fen: "7k/8/6K1/8/8/8/8/R7 w - - 0 1", moves: ["a1a8"] },
  { title: "Back-rank queen", level: "Mate in 1", rating: 550, fen: "6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1", moves: ["d1d8"] },
  { title: "Edge rook", level: "Mate in 1", rating: 550, fen: "k7/8/K7/8/8/8/8/7R w - - 0 1", moves: ["h1h8"] },
  { title: "King helps rook", level: "Mate in 1", rating: 600, fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1", moves: ["h1h8"] },
  { title: "Lone queen", level: "Mate in 1", rating: 600, fen: "7k/8/6K1/8/8/8/8/3Q4 w - - 0 1", moves: ["d1d8"] },
  { title: "Black back rank", level: "Mate in 1", rating: 600, fen: "r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1", moves: ["a8a1"] },
  { title: "Two rooks", level: "Mate in 1", rating: 650, fen: "7k/R7/8/8/8/8/8/1R4K1 w - - 0 1", moves: ["b1b8"] },
  { title: "Fool's mate", level: "Mate in 1", rating: 650, fen: "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2", moves: ["d8h4"] },
  { title: "Scholar's finish", level: "Mate in 1", rating: 700, fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", moves: ["h5f7"] },
  { title: "Queen takes g7", level: "Mate in 1", rating: 750, fen: "7k/6pp/8/8/8/8/1B6/6QK w - - 0 1", moves: ["g1g7"] },
  { title: "Arabian mate", level: "Mate in 1", rating: 800, fen: "7k/8/5N2/8/8/8/8/K6R w - - 0 1", moves: ["h1h7"] },
  { title: "Smothered mate", level: "Mate in 1", rating: 900, fen: "6rk/6pp/8/6N1/8/8/8/7K w - - 0 1", moves: ["g5f7"] },
  { title: "Queen and king", level: "Mate in 1", rating: 900, fen: "8/8/8/8/8/5k2/q7/7K b - - 0 1", moves: ["a2g2"] },

  // ---------- Mate in 2 ----------
  { title: "Rook ladder", level: "Mate in 2", rating: 1000, fen: "6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1", moves: ["a2a7", "g8h8", "b1b8"] },
  { title: "Ladder in the corner", level: "Mate in 2", rating: 1050, fen: "7k/8/8/8/8/8/R7/1R5K w - - 0 1", moves: ["a2a7", "h8g8", "b1b8"] },
  { title: "Black ladder", level: "Mate in 2", rating: 1100, fen: "1r5k/r7/8/8/8/8/8/7K b - - 0 1", moves: ["a7a2", "h1g1", "b8b1"] },
];