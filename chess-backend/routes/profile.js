import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Chess } from "chess.js";
import User from "../models/User.js";
import Game from "../models/Game.js";

const router = express.Router();

const AVATARS = [
  "knight", "queen", "king", "rook", "bishop", "pawn",
  "fox", "robot", "dragon", "owl", "lion", "wolf",
];

const makeToken = (user) =>
  jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// Reads the JWT from the Authorization header
const requireAuth = (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.replace("Bearer ", "");
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: "Please login again" });
  }
};

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const games = await Game.find({
      $or: [{ white: user._id }, { black: user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      user: {
        username: user.username,
        email: user.email,
        rating: user.rating,
        wins: user.wins,
        losses: user.losses,
        draws: user.draws,
        avatar: user.avatar || "knight",
        isAdmin: !!user.isAdmin,
        joined: user.createdAt,
      },
      games: games.map((g) => {
        const isWhite = String(g.white) === String(user._id);
        const outcomeForMe =
          g.outcome === "draw" ? "draw" : (g.outcome === "w") === isWhite ? "win" : "loss";
        return {
          id: g._id,
          opponent: isWhite ? g.blackName : g.whiteName,
          color: isWhite ? "White" : "Black",
          outcome: outcomeForMe,
          result: g.result,
          ratingChange: g.vsBot
            ? 0
            : isWhite
            ? g.whiteRatingAfter - g.whiteRatingBefore
            : g.blackRatingAfter - g.blackRatingBefore,
          moves: g.moves.length,
          moveList: g.moves,
          vsBot: !!g.vsBot,
          date: g.createdAt,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.put("/avatar", requireAuth, async (req, res) => {
  try {
    const { avatar } = req.body;
    if (!AVATARS.includes(avatar)) {
      return res.status(400).json({ message: "Invalid avatar" });
    }
    await User.findByIdAndUpdate(req.userId, { avatar });
    res.json({ avatar });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Change the username. Returns a new token, because the token holds the name.
router.put("/username", requireAuth, async (req, res) => {
  try {
    const name = String(req.body.username || "").trim();

    if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) {
      return res.status(400).json({
        message: "Username must be 3 to 20 characters: letters, numbers or _",
      });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.username === name) {
      return res.status(400).json({ message: "That is already your username" });
    }

    // Case-insensitive check, so "Dev" and "dev" cannot both exist
    const taken = await User.findOne({
      username: new RegExp(`^${name}$`, "i"),
      _id: { $ne: user._id },
    });
    if (taken) {
      return res.status(400).json({ message: "That username is already taken" });
    }

    user.username = name;
    await user.save();
    res.json({ token: makeToken(user), username: user.username });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Change the password (the current one must be correct)
router.put("/password", requireAuth, async (req, res) => {
  try {
    const { current, next } = req.body;

    if (!current || !next) {
      return res.status(400).json({ message: "Fill in both passwords" });
    }
    if (String(next).length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const ok = await bcrypt.compare(String(current), user.password);
    if (!ok) {
      return res.status(400).json({ message: "Your current password is wrong" });
    }
    if (current === next) {
      return res.status(400).json({ message: "The new password must be different" });
    }

    user.password = await bcrypt.hash(String(next), 10);
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Saves a finished game against the computer (no rating change)
router.post("/bot-game", requireAuth, async (req, res) => {
  try {
    const { moves, color, resigned, botName, botRating, botAvatar } = req.body;

    if (!Array.isArray(moves) || moves.length < 1 || moves.length > 600) {
      return res.status(400).json({ message: "Invalid moves" });
    }
    if (color !== "w" && color !== "b") {
      return res.status(400).json({ message: "Invalid colour" });
    }

    // Replay the game on the server, so a fake game cannot be saved
    const chess = new Chess();
    for (const m of moves) {
      try {
        chess.move(String(m));
      } catch {
        return res.status(400).json({ message: "Illegal move in game" });
      }
    }

    let winner = null; // "w", "b" or null for a draw
    let result;
    if (chess.isCheckmate()) {
      winner = chess.turn() === "w" ? "b" : "w";
      result = `Checkmate! ${winner === "w" ? "White" : "Black"} wins`;
    } else if (chess.isDraw()) {
      result = "Draw";
    } else if (resigned) {
      winner = color === "w" ? "b" : "w";
      result = `${color === "w" ? "White" : "Black"} resigned. ${
        winner === "w" ? "White" : "Black"
      } wins`;
    } else {
      return res.status(400).json({ message: "Game is not finished" });
    }

    const user = await User.findById(req.userId).select("username");
    if (!user) return res.status(404).json({ message: "User not found" });

    const name = `${String(botName || "Computer").slice(0, 30)} (${Number(botRating) || 0})`;
    const userIsWhite = color === "w";

    await Game.create({
      white: userIsWhite ? user._id : null,
      black: userIsWhite ? null : user._id,
      whiteName: userIsWhite ? user.username : name,
      blackName: userIsWhite ? name : user.username,
      outcome: winner || "draw",
      result,
      moves,
      whiteRatingBefore: 0,
      blackRatingBefore: 0,
      whiteRatingAfter: 0,
      blackRatingAfter: 0,
      vsBot: true,
      botAvatar: String(botAvatar || "").slice(0, 30),
    });

    res.status(201).json({ saved: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;