import User from "../models/User.js";
import { goOnline, goOffline, isOnline } from "./presence.js";

// challenge id -> { id, from, to, minutes, roomId }
const pending = new Map();
const ALLOWED = [1, 3, 5, 10];

export default function setupFriends(io) {
  io.on("connection", (socket) => {
    const me = socket.user.id;

    // Every user has a private room, so we can message them directly
    socket.join(`user:${me}`);
    goOnline(me);
    socket.on("disconnect", () => goOffline(me));

    socket.on("challenge", async ({ toId, minutes }) => {
      try {
        const mins = ALLOWED.includes(Number(minutes)) ? Number(minutes) : 10;
        const meUser = await User.findById(me).select("username avatar friends");
        const isFriend =
          meUser && meUser.friends.some((f) => String(f) === String(toId));
        if (!isFriend) {
          return socket.emit("challenge-error", "You can only challenge friends");
        }
        if (!isOnline(toId)) {
          return socket.emit("challenge-error", "Your friend is offline");
        }

        const id = Math.random().toString(36).slice(2, 10);
        const roomId = Math.floor(100000 + Math.random() * 900000).toString();
        pending.set(id, { id, from: me, to: String(toId), minutes: mins, roomId });

        // The challenge disappears after 60 seconds
        setTimeout(() => {
          if (!pending.has(id)) return;
          pending.delete(id);
          io.to(`user:${me}`).emit("challenge-expired", { id });
          io.to(`user:${toId}`).emit("challenge-expired", { id });
        }, 60000);

        io.to(`user:${toId}`).emit("challenge-received", {
          id,
          minutes: mins,
          from: { id: me, username: meUser.username, avatar: meUser.avatar },
        });
        socket.emit("challenge-sent", { id });
      } catch (err) {
        socket.emit("challenge-error", "Could not send the challenge");
      }
    });

    socket.on("challenge-response", ({ id, accept }) => {
      const c = pending.get(id);
      if (!c || c.to !== me) return;
      pending.delete(id);

      if (accept) {
        const payload = { roomId: c.roomId, minutes: c.minutes };
        io.to(`user:${c.from}`).emit("challenge-accepted", payload);
        io.to(`user:${c.to}`).emit("challenge-accepted", payload);
      } else {
        io.to(`user:${c.from}`).emit("challenge-declined", { id });
      }
    });

    socket.on("challenge-cancel", ({ id }) => {
      const c = pending.get(id);
      if (!c || c.from !== me) return;
      pending.delete(id);
      io.to(`user:${c.to}`).emit("challenge-expired", { id });
    });
  });
}