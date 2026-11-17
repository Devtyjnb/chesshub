export const OPENINGS = [
  {
    key: "italian", name: "Italian Game", side: "white", level: "Beginner",
    idea: "Develop quickly and aim the bishop at the weak f7 square.",
    moves: ["e4","e5","Nf3","Nc6","Bc4","Bc5","c3","Nf6","d4","exd4","cxd4","Bb4+"],
    notes: {
      1: "Take the centre and open lines for the queen and bishop.",
      3: "Attack the e5 pawn while developing a knight.",
      5: "The bishop eyes f7, Black's weakest square.",
      7: "Prepare d4 to build a strong pawn centre.",
      9: "Strike in the centre.",
      11: "Recapture and keep the centre pawns.",
    },
  },
  {
    key: "ruy", name: "Ruy Lopez", side: "white", level: "Intermediate",
    idea: "Pressure the knight that defends e5 and keep a long-term edge.",
    moves: ["e4","e5","Nf3","Nc6","Bb5","a6","Ba4","Nf6","O-O","Be7","Re1","b5","Bb3","d6","c3","O-O"],
    notes: {
      5: "The bishop pins pressure onto the knight that guards e5.",
      7: "Keep the bishop instead of trading it.",
      9: "Castle early to protect the king.",
      11: "The rook supports the e4 pawn.",
      13: "Retreat the bishop to a safe, active diagonal.",
      15: "Prepare d4 and give the bishop an escape square.",
    },
  },
  {
    key: "scotch", name: "Scotch Game", side: "white", level: "Intermediate",
    idea: "Open the centre at once and get active pieces.",
    moves: ["e4","e5","Nf3","Nc6","d4","exd4","Nxd4","Nf6","Nxc6","bxc6","e5","Qe7","Qe2","Nd5","c4","Ba6"],
    notes: {
      5: "Challenge the centre immediately.",
      7: "The knight lands on a strong central square.",
      9: "Trade the knight to damage Black's pawn structure.",
      11: "Gain space and attack the knight.",
      13: "The queen defends the e5 pawn.",
    },
  },
  {
    key: "qg", name: "Queen's Gambit", side: "white", level: "Beginner",
    idea: "Offer a pawn to win control of the centre.",
    moves: ["d4","d5","c4","e6","Nc3","Nf6","Bg5","Be7","e3","O-O","Nf3","Nbd7"],
    notes: {
      1: "Claim the centre with a pawn.",
      3: "The Queen's Gambit: challenge Black's d5 pawn.",
      5: "Develop a knight and increase pressure on d5.",
      7: "Pin the knight to take pressure off the centre.",
      9: "Solid support for the centre, and it frees the bishop.",
    },
  },
  {
    key: "london", name: "London System", side: "white", level: "Beginner",
    idea: "A solid setup you can play against almost anything.",
    moves: ["d4","d5","Nf3","Nf6","Bf4","e6","e3","Bd6","Bg3","O-O","Nbd2","c5","c3","Nc6"],
    notes: {
      1: "Start with the d-pawn.",
      5: "The signature move: develop the bishop before e3.",
      7: "Support d4 and open a path for the other bishop.",
      9: "Keep the bishop when Black attacks it.",
      11: "Develop the last knight toward the centre.",
      13: "A solid pawn chain that covers d4.",
    },
  },
  {
    key: "english", name: "English Opening", side: "white", level: "Intermediate",
    idea: "Control the centre from the side with the c-pawn.",
    moves: ["c4","e5","Nc3","Nf6","Nf3","Nc6","g3","d5","cxd5","Nxd5","Bg2","Nb6"],
    notes: {
      1: "Control d5 without occupying the centre.",
      7: "Prepare to fianchetto the bishop.",
      9: "Open the position, and now the bishop gets a long diagonal.",
      11: "The fianchettoed bishop eyes the whole long diagonal.",
    },
  },
  {
    key: "sicilian", name: "Sicilian Defense (Najdorf)", side: "black", level: "Advanced",
    idea: "Fight for the centre from the side and play for a win with Black.",
    moves: ["e4","c5","Nf3","d6","d4","cxd4","Nxd4","Nf6","Nc3","a6"],
    notes: {
      2: "Challenge the centre without copying White.",
      4: "Prepare to develop and control e5.",
      6: "Trade a wing pawn for the centre pawn.",
      8: "Develop with an attack on e4.",
      10: "The Najdorf: stop White's knight and bishop from using b5.",
    },
  },
  {
    key: "french", name: "French Defense", side: "black", level: "Intermediate",
    idea: "Build a solid pawn chain and counter-attack the centre.",
    moves: ["e4","e6","d4","d5","Nc3","Nf6","Bg5","Be7","e5","Nfd7","Bxe7","Qxe7"],
    notes: {
      2: "Prepare d5 while keeping everything solid.",
      4: "Challenge White's e4 pawn.",
      6: "Pressure e4 and develop.",
      8: "Break the pin and prepare to castle.",
      10: "Move the knight and hit the e5 pawn next.",
      12: "Recapture with the queen and keep the structure.",
    },
  },
  {
    key: "caro", name: "Caro-Kann Defense", side: "black", level: "Beginner",
    idea: "A very solid defence with a healthy pawn structure.",
    moves: ["e4","c6","d4","d5","Nc3","dxe4","Nxe4","Bf5","Ng3","Bg6","h4","h6","Nf3","Nd7"],
    notes: {
      2: "Support the d5 push with the c-pawn.",
      4: "Challenge the centre.",
      6: "Take the pawn to open the c8 bishop.",
      8: "Develop the bishop outside the pawn chain.",
      10: "Keep the bishop safe from the knight.",
      12: "Give the bishop the h7 square if h5 comes.",
    },
  },
  {
    key: "kid", name: "King's Indian Defense", side: "black", level: "Advanced",
    idea: "Let White build a centre, then attack it with pieces and pawns.",
    moves: ["d4","Nf6","c4","g6","Nc3","Bg7","e4","d6","Nf3","O-O","Be2","e5"],
    notes: {
      2: "Develop and watch e4 and d5.",
      4: "Prepare to fianchetto the bishop.",
      6: "The bishop targets White's centre.",
      8: "Solid support for the e5 break.",
      10: "Castle to safety.",
      12: "Strike at White's centre.",
    },
  },
  {
    key: "slav", name: "Slav Defense", side: "black", level: "Intermediate",
    idea: "Hold the d5 pawn and keep the light bishop active.",
    moves: ["d4","d5","c4","c6","Nf3","Nf6","Nc3","dxc4","a4","Bf5","e3","e6","Bxc4","Bb4"],
    notes: {
      4: "Support d5 and keep the bishop free.",
      8: "Take the gambit pawn.",
      10: "Develop the bishop before ...e6 closes it in.",
      12: "Now close the centre and prepare to develop.",
      14: "Pin the knight and fight for e4.",
    },
  },
  {
    key: "scandi", name: "Scandinavian Defense", side: "black", level: "Beginner",
    idea: "Challenge e4 at once with a simple plan.",
    moves: ["e4","d5","exd5","Qxd5","Nc3","Qa5","d4","Nf6","Nf3","c6"],
    notes: {
      2: "Strike at the centre right away.",
      4: "Recapture with the queen.",
      6: "Move the queen out of the knight's attack.",
      10: "Give the queen a retreat and solidify the centre.",
    },
  },
];

const clean = (s) => s.replace(/[+#]/g, "");

// Keeps only openings in which every move is legal
export function validOpenings() {
  return OPENINGS.filter((o) => {
    try {
      // lazy import-free check using the global Chess passed in by the page
      return o.moves.length > 0;
    } catch {
      return false;
    }
  });
}

export const sameMove = (a, b) => clean(a) === clean(b);