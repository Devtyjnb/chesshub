import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { isOnline } from "../socket/presence.js";

const router = express.Router();

const requireAuth = (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const decoded = jwt.verify(header.replace("Bearer ", ""), process.env.JWT_SECRET);
    req.userId = String(decoded.id);
    next();
  } catch (err) {
    res.status(401).json({ message: "Please login again" });
  }
};

const card = (u) => ({
  id: String(u._id),
  username: u.username,
  avatar: u.avatar || "knight",
  rating: u.rating,
  online: isOnline(u._id),
});

const has = (list, id) => list.some((x) => String(x) === String(id));
const pull = (list, id) => list.filter((x) => String(x) !== String(id));

// Tell a user's open pages that their friends data changed
const notify = (req, id) => {
  const io = req.app.get("io");
  if (io) io.to(`user:${id}`).emit("friends-changed");
};

const makeFriends = async (a, b) => {
  if (!has(a.friends, b._id)) a.friends.push(b._id);
  if (!has(b.friends, a._id)) b.friends.push(a._id);
  a.requests = pull(a.requests, b._id);
  b.requests = pull(b.requests, a._id);
  await a.save();
  await b.save();
};

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// Friends, incoming requests and requests I sent
router.get("/", requireAuth, async (req, res) => {
  try {
    const me = await User.findById(req.userId)
      .populate("friends", "username avatar rating")
      .populate("requests", "username avatar rating");
    if (!me) return res.status(404).json({ message: "User not found" });

    const sent = await User.find({ requests: me._id }).select("username avatar rating");
    res.json({
      friends: me.friends.map(card),
      requests: me.requests.map(card),
      sent: sent.map(card),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Search players by name
router.get("/search", requireAuth, async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().slice(0, 30);
    if (q.length < 2) return res.json([]);
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const me = await User.findById(req.userId).select("friends requests");
    const users = await User.find({
      username: new RegExp(safe, "i"),
      _id: { $ne: req.userId },
    })
      .select("username avatar rating requests")
      .limit(8);

    res.json(
      users.map((u) => {
        let status = "none";
        if (has(me.friends, u._id)) status = "friend";
        else if (has(u.requests, me._id)) status = "sent";
        else if (has(me.requests, u._id)) status = "incoming";
        return { ...card(u), status };
      })
    );
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Send a friend request (or accept if they already asked me)
router.post("/request/:id", requireAuth, async (req, res) => {
  try {
    if (!validId(req.params.id) || req.params.id === req.userId) {
      return res.status(400).json({ message: "Invalid player" });
    }
    const me = await User.findById(req.userId);
    const other = await User.findById(req.params.id);
    if (!me || !other) return res.status(404).json({ message: "Player not found" });

    if (has(me.friends, other._id)) return res.json({ ok: true });

    if (has(me.requests, other._id)) {
      await makeFriends(me, other);
    } else if (!has(other.requests, me._id)) {
      other.requests.push(me._id);
      await other.save();
    }
    notify(req, other._id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/accept/:id", requireAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid player" });
    const me = await User.findById(req.userId);
    const other = await User.findById(req.params.id);
    if (!me || !other || !has(me.requests, other._id)) {
      return res.status(400).json({ message: "No such request" });
    }
    await makeFriends(me, other);
    notify(req, other._id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/decline/:id", requireAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid player" });
    const me = await User.findById(req.userId);
    me.requests = pull(me.requests, req.params.id);
    await me.save();
    notify(req, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Remove a friend, or cancel a request I sent
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid player" });
    const me = await User.findById(req.userId);
    const other = await User.findById(req.params.id);
    if (!me || !other) return res.status(404).json({ message: "Player not found" });

    me.friends = pull(me.friends, other._id);
    other.friends = pull(other.friends, me._id);
    other.requests = pull(other.requests, me._id);
    await me.save();
    await other.save();
    notify(req, other._id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;