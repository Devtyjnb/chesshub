import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Game from "../models/Game.js";

const router = express.Router();

const requireAuth = (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const decoded = jwt.verify(header.replace("Bearer ", ""), process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: "Please login again" });
  }
};

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("rating openings");
    if (!user) return res.status(404).json({ message: "User not found" });

    const games = await Game.find({
      $or: [{ white: user._id }, { black: user._id }],
    }).sort({ createdAt: 1 });

    // One record per game, from this player's point of view
    const mine = games.map((g) => {
      const isWhite = String(g.white) === String(user._id);
      const won = g.outcome !== "draw" && (g.outcome === "w") === isWhite;
      const oppName = isWhite ? g.blackName : g.whiteName;
      const m = /\((\d+)\)\s*$/.exec(oppName || "");
      return {
        won,
        drew: g.outcome === "draw",
        bot: !!g.vsBot,
        botRating: g.vsBot && m ? Number(m[1]) : 0,
        mate: won && /^Checkmate/.test(g.result || ""),
        plies: (g.moves || []).length,
      };
    });

    const human = mine.filter((x) => !x.bot);
    const wins = mine.filter((x) => x.won).length;
    const humanWins = human.filter((x) => x.won).length;
    const botWins = mine.filter((x) => x.bot && x.won).length;

    // Longest run of consecutive wins in real games
    let streak = 0;
    let bestStreak = 0;
    human.forEach((x) => {
      streak = x.won ? streak + 1 : 0;
      bestStreak = Math.max(bestStreak, streak);
    });

    const quickMate = mine.some((x) => x.mate && x.plies <= 38);
    const hardBot = mine.some((x) => x.won && x.bot && x.botRating >= 1600);
    const maxBot = mine.some((x) => x.won && x.bot && x.botRating >= 3200);

    const op = user.openings || {};
    const masteredOpenings = Object.entries(op).filter(
      ([k, v]) => !k.startsWith("trap") && v.clean >= 3
    ).length;
    const trapsSprung = Object.entries(op).filter(
      ([k, v]) => k.startsWith("trap-") && v.clean >= 1
    ).length;
    const trapsAvoided = Object.entries(op).filter(
      ([k, v]) => k.startsWith("trapd-") && v.clean >= 1
    ).length;

    const list = [
      ["first-game", "🎮", "First Steps", "Finish your first game", mine.length, 1],
      ["ten-games", "🔟", "Regular", "Finish 10 games", mine.length, 10],
      ["first-win", "🏆", "First Blood", "Win your first game", wins, 1],
      ["five-wins", "🥉", "Getting Good", "Win 5 games", wins, 5],
      ["twenty-wins", "🥇", "Winner", "Win 20 games", wins, 20],
      ["duel", "⚔️", "Duelist", "Beat a real player", humanWins, 1],
      ["streak3", "🔥", "On Fire", "Win 3 games in a row against players", bestStreak, 3],
      ["streak5", "🌋", "Unstoppable", "Win 5 games in a row against players", bestStreak, 5],
      ["quick", "⚡", "Lightning Mate", "Checkmate in 19 moves or fewer", quickMate ? 1 : 0, 1],
      ["draw", "🤝", "Peacemaker", "Finish a game in a draw", mine.filter((x) => x.drew).length, 1],
      ["botwin", "🤖", "Bot Basher", "Beat a computer opponent", botWins, 1],
      ["hardbot", "🧠", "Brain Power", "Beat a bot rated 1600 or higher", hardBot ? 1 : 0, 1],
      ["maxbot", "👑", "Giant Slayer", "Beat Max (3200)", maxBot ? 1 : 0, 1],
      ["r1300", "📈", "Rising Star", "Reach a rating of 1300", user.rating, 1300],
      ["r1500", "🚀", "Rocket", "Reach a rating of 1500", user.rating, 1500],
      ["opening", "📖", "Bookworm", "Master an opening (3 clean runs)", masteredOpenings, 1],
      ["trap", "🪤", "Trapper", "Spring a trap with no mistakes", trapsSprung, 1],
      ["avoid", "🛡️", "Careful", "Avoid a trap in Defend mode", trapsAvoided, 1],
    ];

    res.json(
      list.map(([key, icon, title, desc, have, need]) => ({
        key,
        icon,
        title,
        desc,
        have: Math.min(have, need),
        need,
        unlocked: have >= need,
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;