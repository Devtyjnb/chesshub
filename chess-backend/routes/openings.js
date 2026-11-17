import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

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

router.get("/progress", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("openings");
    res.json((user && user.openings) || {});
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// body: { mistakes: number } for one finished practice run
router.put("/progress/:key", requireAuth, async (req, res) => {
  try {
    const key = String(req.params.key).slice(0, 40);
    const mistakes = Math.max(0, Math.min(99, Number(req.body.mistakes) || 0));

    const user = await User.findById(req.userId).select("openings");
    if (!user) return res.status(404).json({ message: "User not found" });

    const all = { ...(user.openings || {}) };
    const old = all[key] || { runs: 0, clean: 0, best: null };
    all[key] = {
      runs: old.runs + 1,
      clean: old.clean + (mistakes === 0 ? 1 : 0),
      best: old.best === null ? mistakes : Math.min(old.best, mistakes),
    };

    user.openings = all;
    user.markModified("openings");
    await user.save();
    res.json(all);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;