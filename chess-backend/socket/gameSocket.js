import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { Chess } from "chess.js";
import User from "../models/User.js";
import Game from "../models/Game.js";

// All active games are kept in memory: roomId -> room object
const rooms = {};

// Players waiting for a Quick Match
let queue = [];

const ALLOWED_MINUTES = [1, 3, 5, 10];

export default function setupSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: true },
  });

  // Only logged-in users (valid JWT) can connect
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: String(decoded.id), username: decoded.username };
      next();
    } catch (err) {
      next(new Error("Please logout and login again"));
    }
  });

  const getState = (room) => ({
    fen: room.chess.fen(),
    history: room.chess.history(),
    turn: room.chess.turn(),
    white: room.white ? room.white.username : null,
    black: room.black ? room.black.username : null,
    whiteAvatar: room.white ? room.white.avatar : null,
    blackAvatar: room.black ? room.black.avatar : null,
    whiteRating: room.white ? room.white.rating : null,
    blackRating: room.black ? room.black.rating : null,
    gameOver: room.gameOver,
    result: room.result,
    drawOffer: room.drawOffer || null,
    rematch: room.rematch || [],
    whiteTime: room.whiteTime,
    blackTime: room.blackTime,
    clockRunning: !!room.lastMoveAt && !room.gameOver,
    timeControl: room.minutes,
  });

  // Takes the time used since the last move off the player who was to move
  const tickClock = (room) => {
    if (!room.lastMoveAt || room.gameOver) return;
    const now = Date.now();
    const used = now - room.lastMoveAt;
    if (room.chess.turn() === "w") room.whiteTime -= used;
    else room.blackTime -= used;
    room.lastMoveAt = now;
  };

  // Saves the game and updates Elo ratings and stats (runs once per game)
  const finishGame = async (room, outcome) => {
    if (room.saved) return;
    room.saved = true;
    try {
      const [w, b] = await Promise.all([
        User.findById(room.white.id),
        User.findById(room.black.id),
      ]);
      if (!w || !b) return;

      const K = 32;
      const expectedW = 1 / (1 + Math.pow(10, (b.rating - w.rating) / 400));
      const scoreW = outcome === "w" ? 1 : outcome === "b" ? 0 : 0.5;
      const delta = Math.round(K * (scoreW - expectedW));

      const wBefore = w.rating;
      const bBefore = b.rating;
      w.rating += delta;
      b.rating -= delta;

      if (outcome === "w") {
        w.wins += 1;
        b.losses += 1;
      } else if (outcome === "b") {
        b.wins += 1;
        w.losses += 1;
      } else {
        w.draws += 1;
        b.draws += 1;
      }

      await Promise.all([w.save(), b.save()]);

      await Game.create({
        white: w._id,
        black: b._id,
        whiteName: w.username,
        blackName: b.username,
        outcome,
        result: room.result,
        moves: room.chess.history(),
        whiteRatingBefore: wBefore,
        blackRatingBefore: bBefore,
        whiteRatingAfter: w.rating,
        blackRatingAfter: b.rating,
      });

      // Keep the ratings shown in the room up to date
      room.white.rating = w.rating;
      room.black.rating = b.rating;

      console.log(`Game saved: ${w.username} vs ${b.username} (${outcome})`);
    } catch (err) {
      console.error("Could not save game:", err.message);
    }
  };

  // ---------- Matchmaking ----------

  // The longer a player waits, the wider the rating range becomes
  const rangeFor = (entry) =>
    200 + Math.floor((Date.now() - entry.since) / 1000) * 15;

  // Pairs two waiting players if possible. Returns true when a pair was made.
  const tryPair = () => {
    for (let i = 0; i < queue.length; i++) {
      for (let j = i + 1; j < queue.length; j++) {
        const a = queue[i];
        const b = queue[j];
        if (a.minutes !== b.minutes) continue;
        if (a.userId === b.userId) continue;
        const diff = Math.abs(a.rating - b.rating);
        if (diff > Math.max(rangeFor(a), rangeFor(b))) continue;

        queue = queue.filter((q) => q !== a && q !== b);
        const roomId = Math.floor(100000 + Math.random() * 900000).toString();
        const payload = { roomId, minutes: a.minutes };
        io.to(a.socketId).emit("match-found", payload);
        io.to(b.socketId).emit("match-found", payload);
        console.log(`Match: ${a.username} vs ${b.username} -> ${roomId}`);
        return true;
      }
    }
    return false;
  };

  // Re-check every 2 seconds, because ranges widen as players wait
  setInterval(() => {
    while (tryPair()) {
      // keep pairing until nobody more can be paired
    }
  }, 2000);

  // Every second: check whether the player to move has run out of time
  setInterval(() => {
    for (const roomId in rooms) {
      const room = rooms[roomId];
      if (!room.lastMoveAt || room.gameOver) continue;
      tickClock(room);
      const turn = room.chess.turn();
      const left = turn === "w" ? room.whiteTime : room.blackTime;
      if (left <= 0) {
        if (turn === "w") room.whiteTime = 0;
        else room.blackTime = 0;
        const loser = turn === "w" ? "White" : "Black";
        const winner = turn === "w" ? "Black" : "White";
        room.gameOver = true;
        room.result = `${loser} ran out of time. ${winner} wins`;
        finishGame(room, turn === "w" ? "b" : "w");
        io.to(roomId).emit("room-update", getState(room));
      }
    }
  }, 1000);

  io.on("connection", (socket) => {
    // ---------- Quick Match ----------
    socket.on("find-match", async ({ minutes }) => {
      const mins = ALLOWED_MINUTES.includes(Number(minutes)) ? Number(minutes) : 10;

      let profile = null;
      try {
        profile = await User.findById(socket.user.id).select("rating");
      } catch (err) {
        // ignore, default rating is used
      }

      // A player can only wait once
      queue = queue.filter((q) => q.userId !== socket.user.id);
      queue.push({
        socketId: socket.id,
        userId: socket.user.id,
        username: socket.user.username,
        rating: profile ? profile.rating : 1200,
        minutes: mins,
        since: Date.now(),
      });

      socket.emit("searching");
      while (tryPair()) {
        // pair everyone possible right away
      }
    });

    socket.on("cancel-match", () => {
      queue = queue.filter((q) => q.socketId !== socket.id);
    });

    socket.on("disconnect", () => {
      queue = queue.filter((q) => q.socketId !== socket.id);
    });

    // ---------- Game rooms ----------
    // payload: { roomId, minutes }
    socket.on("join-room", async (payload) => {
      const roomId = typeof payload === "object" ? payload.roomId : payload;
      const requested = typeof payload === "object" ? Number(payload.minutes) : 10;
      if (!roomId) return;

      let profile = null;
      try {
        profile = await User.findById(socket.user.id).select("rating avatar");
      } catch (err) {
        // ignore, defaults are used
      }
      const user = {
        ...socket.user,
        avatar: (profile && profile.avatar) || "knight",
        rating: profile ? profile.rating : 1200,
      };

      if (!rooms[roomId]) {
        // The first player to arrive decides the time control
        const minutes = ALLOWED_MINUTES.includes(requested) ? requested : 10;
        rooms[roomId] = {
          chess: new Chess(),
          white: null,
          black: null,
          gameOver: false,
          result: "",
          drawOffer: null,
          rematch: [],
          saved: false,
          chat: [],
          minutes,
          startTime: minutes * 60 * 1000,
          whiteTime: minutes * 60 * 1000,
          blackTime: minutes * 60 * 1000,
          lastMoveAt: null,
        };
      }
      const room = rooms[roomId];

      // Assign a colour: returning players keep theirs
      let color = "spectator";
      if (room.white && room.white.id === user.id) {
        room.white = user;
        color = "w";
      } else if (room.black && room.black.id === user.id) {
        room.black = user;
        color = "b";
      } else if (!room.white) {
        room.white = user;
        color = "w";
      } else if (!room.black) {
        room.black = user;
        color = "b";
      }

      socket.join(roomId);
      socket.emit("your-color", color);
      socket.emit("chat-history", room.chat);
      io.to(roomId).emit("room-update", getState(room));
    });

    // ---------- Chat ----------
    socket.on("chat", ({ roomId, text }) => {
      const room = rooms[roomId];
      // only people who joined this room may chat in it
      if (!room || !socket.rooms.has(roomId)) return;

      const clean = String(text || "").trim().slice(0, 200);
      if (!clean) return;

      // simple spam limit: one message per 400 ms
      const now = Date.now();
      if (socket.lastChat && now - socket.lastChat < 400) return;
      socket.lastChat = now;

      const msg = { user: socket.user.username, text: clean, time: now };
      room.chat.push(msg);
      if (room.chat.length > 50) room.chat.shift();
      io.to(roomId).emit("chat-message", msg);
    });

    socket.on("move", ({ roomId, from, to, promotion }) => {
      const room = rooms[roomId];
      if (!room || room.gameOver) return;
      if (!room.white || !room.black) return;

      // Is it this player's turn?
      const turn = room.chess.turn();
      const player = turn === "w" ? room.white : room.black;
      if (player.id !== socket.user.id) return;

      // Take used time off the mover's clock
      tickClock(room);

      // Server validates the move with chess.js
      try {
        room.chess.move({
          from,
          to,
          promotion: ["q", "r", "b", "n"].includes(promotion) ? promotion : "q",
        });
      } catch (err) {
        io.to(roomId).emit("room-update", getState(room));
        return;
      }

      // Clock starts after White's first move
      if (room.chess.history().length === 1) {
        room.lastMoveAt = Date.now();
      }

      // Check if the game ended
      if (room.chess.isCheckmate()) {
        const winner = room.chess.turn() === "w" ? "Black" : "White";
        room.gameOver = true;
        room.result = `Checkmate! ${winner} wins`;
      } else if (room.chess.isStalemate()) {
        room.gameOver = true;
        room.result = "Draw by stalemate";
      } else if (room.chess.isThreefoldRepetition()) {
        room.gameOver = true;
        room.result = "Draw by repetition";
      } else if (room.chess.isInsufficientMaterial()) {
        room.gameOver = true;
        room.result = "Draw: insufficient material";
      } else if (room.chess.isDraw()) {
        room.gameOver = true;
        room.result = "Draw";
      }

      if (room.gameOver) {
        const outcome = room.chess.isCheckmate()
          ? room.chess.turn() === "w"
            ? "b"
            : "w"
          : "draw";
        finishGame(room, outcome);
      }

      io.to(roomId).emit("room-update", getState(room));
    });

    socket.on("resign", (roomId) => {
      const room = rooms[roomId];
      if (!room || room.gameOver) return;
      const id = socket.user.id;
      let loser = null;
      if (room.white && room.white.id === id) loser = "White";
      else if (room.black && room.black.id === id) loser = "Black";
      if (!loser) return;

      const winner = loser === "White" ? "Black" : "White";
      room.gameOver = true;
      room.result = `${loser} resigned. ${winner} wins`;
      finishGame(room, winner === "White" ? "w" : "b");
      io.to(roomId).emit("room-update", getState(room));
    });

    socket.on("offer-draw", (roomId) => {
      const room = rooms[roomId];
      if (!room || room.gameOver) return;
      const id = socket.user.id;
      if (room.white && room.white.id === id) room.drawOffer = "w";
      else if (room.black && room.black.id === id) room.drawOffer = "b";
      else return;
      io.to(roomId).emit("room-update", getState(room));
    });

    socket.on("respond-draw", ({ roomId, accept }) => {
      const room = rooms[roomId];
      if (!room || room.gameOver || !room.drawOffer) return;
      const id = socket.user.id;
      const isWhite = room.white && room.white.id === id;
      const isBlack = room.black && room.black.id === id;
      // Only the player who did NOT offer can respond
      if (room.drawOffer === "w" && !isBlack) return;
      if (room.drawOffer === "b" && !isWhite) return;

      if (accept) {
        room.gameOver = true;
        room.result = "Draw by agreement";
        finishGame(room, "draw");
      }
      room.drawOffer = null;
      io.to(roomId).emit("room-update", getState(room));
    });

    socket.on("rematch", (roomId) => {
      const room = rooms[roomId];
      if (!room || !room.gameOver) return;
      const id = socket.user.id;
      const isPlayer =
        (room.white && room.white.id === id) ||
        (room.black && room.black.id === id);
      if (!isPlayer) return;

      room.rematch = room.rematch || [];
      if (!room.rematch.includes(id)) room.rematch.push(id);

      if (room.rematch.length === 2) {
        // Swap colours and start a new game with the same time control
        const oldWhite = room.white;
        room.white = room.black;
        room.black = oldWhite;
        room.chess = new Chess();
        room.gameOver = false;
        room.result = "";
        room.drawOffer = null;
        room.saved = false;
        room.rematch = [];
        room.whiteTime = room.startTime;
        room.blackTime = room.startTime;
        room.lastMoveAt = null;
        io.to(roomId).emit("your-color-changed");
      }
      io.to(roomId).emit("room-update", getState(room));
    });
  });

  return io;
}