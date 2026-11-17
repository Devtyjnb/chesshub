import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import profileRoutes from "./routes/profile.js";
import leaderboardRoutes from "./routes/leaderboard.js";
import openingRoutes from "./routes/openings.js";
import achievementRoutes from "./routes/achievements.js";
import friendRoutes from "./routes/friends.js";
import adminRoutes from "./routes/admin.js";
import setupSocket from "./socket/gameSocket.js";
import setupFriends from "./socket/friendSocket.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

app.use(cors({ origin: true }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/openings", openingRoutes);
app.use("/api/achievements", achievementRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/admin", adminRoutes);

const io = setupSocket(server);
setupFriends(io);
app.set("io", io);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
  });