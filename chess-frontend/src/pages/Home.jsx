import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../services/api";
import { SERVER_URL } from "../config";
import { useAuth } from "../context/AuthContext";
import { getRank } from "../utils/ranks";
import Avatar from "../components/Avatar";

const TIMES = [
  { minutes: 1, label: "Bullet" },
  { minutes: 3, label: "Blitz" },
  { minutes: 5, label: "Blitz" },
  { minutes: 10, label: "Rapid" },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function Tile({ icon, title, text, children, hue }) {
  return (
    <div className="tile-card">
      <div className="tile-ico" style={{ "--hue": hue }}>
        {icon}
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="tile-actions">{children}</div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState("");
  const [stats, setStats] = useState(null);
  const [minutes, setMinutes] = useState(10);

  // Quick Match state
  const [searching, setSearching] = useState(false);
  const [waited, setWaited] = useState(0);
  const [matchError, setMatchError] = useState("");
  const socketRef = useRef(null);

  useEffect(() => {
    api
      .get("/profile/me")
      .then((res) => setStats(res.data.user))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!searching) return;
    setWaited(0);
    const t = setInterval(() => setWaited((w) => w + 1), 1000);
    return () => clearInterval(t);
  }, [searching]);

  useEffect(() => {
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const rating = stats ? stats.rating : user.rating || 1200;
  const rank = getRank(rating);
  const total = stats ? stats.wins + stats.losses + stats.draws : 0;

  const createRoom = () => {
    const id = Math.floor(100000 + Math.random() * 900000).toString();
    navigate(`/game/${id}?time=${minutes}`);
  };

  const joinRoom = () => {
    if (roomCode.trim()) navigate(`/game/${roomCode.trim()}`);
  };

  const startQuickMatch = () => {
    setMatchError("");
    const socket = io(SERVER_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current = socket;

    socket.on("connect", () => socket.emit("find-match", { minutes }));
    socket.on("searching", () => setSearching(true));
    socket.on("match-found", ({ roomId, minutes: m }) => {
      socket.disconnect();
      socketRef.current = null;
      setSearching(false);
      navigate(`/game/${roomId}?time=${m}`);
    });
    socket.on("connect_error", (err) => {
      setMatchError(err.message);
      setSearching(false);
    });
  };

  const cancelQuickMatch = () => {
    if (socketRef.current) {
      socketRef.current.emit("cancel-match");
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setSearching(false);
  };

  const playComputer = () => {
    cancelQuickMatch();
    navigate("/bot");
  };

  return (
    <div className="container">
      {searching && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="spinner" />
            <h2>Finding opponent...</h2>
            <p className="modal-text">
              {minutes} min game, searching for a player near your rating
            </p>
            <p className="modal-detail">Waiting {waited}s</p>
            {waited >= 15 && (
              <p className="modal-text" style={{ marginTop: "12px" }}>
                Nobody is online right now.
              </p>
            )}
            <div className="btn-row modal-actions">
              {waited >= 15 && (
                <button onClick={playComputer}>Play vs Computer instead</button>
              )}
              <button className="danger" onClick={cancelQuickMatch}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="home-hero">
        <div className="home-hero-left">
          <Avatar name={(stats && stats.avatar) || user.avatar} size={76} />
          <div>
            <p className="muted">{greeting()},</p>
            <h1>{user.username}</h1>
            <span className="rank-badge" style={{ color: rank.color }}>
              {rank.icon} {rank.name}
            </span>
          </div>
        </div>

        <div className="home-stats">
          <div>
            <strong>{rating}</strong>
            <span>Rating</span>
          </div>
          <div>
            <strong className="win">{stats ? stats.wins : 0}</strong>
            <span>Wins</span>
          </div>
          <div>
            <strong className="loss">{stats ? stats.losses : 0}</strong>
            <span>Losses</span>
          </div>
          <div>
            <strong>{total}</strong>
            <span>Games</span>
          </div>
        </div>

        <button className="hero-cta" onClick={startQuickMatch}>
          ⚡ Play now
          <small>{minutes} min · similar rating</small>
        </button>
      </section>

      {matchError && <p className="error">{matchError}</p>}

      <div className="sec-head">
        <h2>Play</h2>
        <div className="tc-inline">
          <span className="muted">Time</span>
          {TIMES.map((t) => (
            <button
              key={t.minutes}
              className={`time-chip ${minutes === t.minutes ? "selected" : ""}`}
              onClick={() => setMinutes(t.minutes)}
            >
              <strong>{t.minutes} min</strong>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="tile-grid">
        <Tile icon="⚡" hue="38" title="Quick Match" text="Get paired with a player of similar rating.">
          <button onClick={startQuickMatch}>Find opponent</button>
        </Tile>

        <Tile icon="♞" hue="210" title="Play a friend" text="Create a room with the chosen time and share the code.">
          <button onClick={createRoom}>Create room</button>
        </Tile>

        <Tile icon="♜" hue="280" title="Join a room" text="Enter the code your friend gave you.">
          <div className="join-row">
            <input
              type="text"
              placeholder="Room code"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && joinRoom()}
            />
            <button onClick={joinRoom}>Join</button>
          </div>
        </Tile>

        <Tile icon="🤖" hue="160" title="Play the computer" text="Choose from 16 bots, rated 200 to 3200.">
          <button onClick={() => navigate("/bot")}>Choose a bot</button>
        </Tile>
      </div>

      <div className="sec-head">
        <h2>Train</h2>
      </div>

      <div className="tile-grid three">
        <Tile icon="🧩" hue="340" title="Puzzles" text="Generated checkmate puzzles and a three minute Puzzle Rush.">
          <button onClick={() => navigate("/puzzles")}>Solve puzzles</button>
        </Tile>

        <Tile icon="📅" hue="20" title="Daily challenge" text="A new puzzle every day. Keep your streak alive.">
          <button onClick={() => navigate("/daily")}>Today's puzzle</button>
        </Tile>

        <Tile icon="📖" hue="190" title="Opening trainer" text="Learn openings, practise them and spring famous traps.">
          <button onClick={() => navigate("/openings")}>Start training</button>
        </Tile>
                <Tile icon="🪤" hue="0" title="Opening traps" text="Spring famous traps on your opponent, or learn to defend against them.">
          <button onClick={() => navigate("/openings?tab=traps")}>Play traps</button>
        </Tile>
      </div>
    </div>
  );
}