import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Game from "../models/Game.js";
import { onlineCount } from "../socket/presence.js";

const router = express.Router();
const validId = (id) => mongoose.Types.ObjectId.isValid(id);
const DAY = 86400000;

// Checks the database on every request, not just the token
const requireAdmin = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const decoded = jwt.verify(header.replace("Bearer ", ""), process.env.JWT_SECRET);
    const me = await User.findById(decoded.id).select("isAdmin banned");
    if (!me || me.banned) return res.status(401).json({ message: "Please login again" });
    if (!me.isAdmin) return res.status(403).json({ message: "Admins only" });
    req.adminId = String(me._id);
    next();
  } catch (err) {
    res.status(401).json({ message: "Please login again" });
  }
};

router.use(requireAdmin);

router.get("/stats", async (req, res) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const [users, newUsers, banned, games, botGames, today, top] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * DAY) } }),
      User.countDocuments({ banned: true }),
      Game.countDocuments(),
      Game.countDocuments({ vsBot: true }),
      Game.countDocuments({ createdAt: { $gte: start } }),
      User.findOne().sort({ rating: -1 }).select("username rating"),
    ]);

    // Games per day for the last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const from = new Date(start.getTime() - i * DAY);
      const to = new Date(from.getTime() + DAY);
      const count = await Game.countDocuments({ createdAt: { $gte: from, $lt: to } });
      days.push({ label: from.toLocaleDateString("en", { weekday: "short" }), count });
    }

    res.json({
      users, newUsers, banned, games, botGames, today,
      online: onlineCount(),
      top: top ? { username: top.username, rating: top.rating } : null,
      days,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/users", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().slice(0, 30);
    const filter = q
      ? {
          $or: [
            { username: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
            { email: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
          ],
        }
      : {};
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .limit(60)
      .select("username email rating wins losses draws avatar isAdmin banned createdAt");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.put("/users/:id/ban", async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ message: "Invalid user" });
    if (id === req.adminId) return res.status(400).json({ message: "You cannot suspend yourself" });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.isAdmin) return res.status(400).json({ message: "You cannot suspend an admin" });

    user.banned = !!req.body.banned;
    await user.save();

    // Kick them out of any open connection right now
    if (user.banned) {
      const io = req.app.get("io");
      if (io) io.in(`user:${id}`).disconnectSockets(true);
    }
    res.json({ banned: user.banned });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ message: "Invalid user" });
    if (id === req.adminId) return res.status(400).json({ message: "You cannot delete yourself" });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.isAdmin) return res.status(400).json({ message: "You cannot delete an admin" });

    await Game.deleteMany({ $or: [{ white: id }, { black: id }] });
    await User.updateMany({}, { $pull: { friends: user._id, requests: user._id } });
    await User.deleteOne({ _id: id });

    const io = req.app.get("io");
    if (io) io.in(`user:${id}`).disconnectSockets(true);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/games", async (req, res) => {
  try {
    const games = await Game.find()
      .sort({ createdAt: -1 })
      .limit(60)
      .select("whiteName blackName result outcome vsBot moves createdAt");
    res.json(
      games.map((g) => ({
        id: g._id,
        white: g.whiteName,
        black: g.blackName,
        result: g.result,
        vsBot: !!g.vsBot,
        moves: (g.moves || []).length,
        date: g.createdAt,
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/games/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid game" });
    await Game.deleteOne({ _id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;