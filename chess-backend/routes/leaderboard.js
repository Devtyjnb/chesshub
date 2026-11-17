import express from "express";
import User from "../models/User.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const users = await User.find()
      .select("username rating wins losses draws avatar")
      .sort({ rating: -1, wins: -1 })
      .limit(50);

    res.json(
      users.map((u, i) => ({
        rank: i + 1,
        username: u.username,
        rating: u.rating,
        wins: u.wins,
        losses: u.losses,
        draws: u.draws,
        avatar: u.avatar || "knight",
        games: u.wins + u.losses + u.draws,
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;