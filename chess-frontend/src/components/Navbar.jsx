import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useTheme, THEMES, BOARDS } from "../context/ThemeContext";
import { getRank } from "../utils/ranks";
import Avatar from "./Avatar";

const Icon = ({ d }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const ICONS = {
  play: "M5 3l14 9-14 9V3z",
  puzzle: "M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5",
  trap: "M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6l9-4zM9 12l2 2 4-4",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",
  palette: "M12 2a10 10 0 1 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3c3 0 5-2 5-5 0-4.4-4.5-8.4-10.3-8.4z",
};

// [path, label, icon, isActive(pathname, search)]
const LINKS = [
  ["/", "Play", "play", (p) => p === "/"],
  ["/puzzles", "Puzzles", "puzzle", (p) => p.startsWith("/puzzles")],
  ["/openings", "Openings", "book", (p, s) => p.startsWith("/openings") && !s.includes("tab=traps")],
  ["/openings?tab=traps", "Traps", "trap", (p, s) => p.startsWith("/openings") && s.includes("tab=traps")],
  ["/friends", "Friends", "users", (p) => p.startsWith("/friends")],
  ["/leaderboard", "Ranks", "trophy", (p) => p.startsWith("/leaderboard")],
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { reqCount } = useSocket();
  const { theme, setTheme, boardKey, setBoardKey } = useTheme();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(null); // "look" | "user" | "mobile"
  const [me, setMe] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Fresh rating and record for the profile card
  useEffect(() => {
    if (!user) return setMe(null);
    api.get("/profile/me").then((r) => setMe(r.data.user)).catch(() => {});
  }, [user, pathname]);

  useEffect(() => setMenu(null), [pathname, search]);
  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const toggle = (name) => setMenu((m) => (m === name ? null : name));

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const rating = me ? me.rating : user?.rating || 1200;
  const rank = getRank(rating);

  return (
    <header className={`nav ${scrolled ? "scrolled" : ""}`} ref={ref}>
      <div className="nav-inner">
        <Link to="/" className="nav-logo">
          <span className="nav-mark">♟</span>
          <span>ChessHub</span>
        </Link>

        {user && (
          <nav className={`nav-links2 ${menu === "mobile" ? "open" : ""}`}>
            {LINKS.map(([to, label, icon, isActive]) => (
              <Link
                key={to}
                to={to}
                className={`nav-pill ${isActive(pathname, search) ? "active" : ""}`}
              >
                <Icon d={ICONS[icon]} />
                {label}
                {to === "/friends" && reqCount > 0 && (
                  <span className="nav-badge">{reqCount}</span>
                )}
              </Link>
            ))}
          </nav>
        )}

        <div className="nav-right">
          <div className="nav-menu-wrap">
            <button className="nav-icon-btn" onClick={() => toggle("look")} title="Appearance">
              <Icon d={ICONS.palette} />
              <span className="hide-sm">Theme</span>
            </button>
            {menu === "look" && (
              <div className="nav-pop wide">
                <h4>Theme</h4>
                <div className="theme-grid">
                  {Object.entries(THEMES).map(([key, t]) => (
                    <button
                      key={key}
                      className={`theme-opt ${theme === key ? "on" : ""}`}
                      onClick={() => setTheme(key)}
                    >
                      <span className="swatch">
                        <i style={{ background: t.light }} />
                        <i style={{ background: t.dark }} />
                      </span>
                      {t.label}
                    </button>
                  ))}
                </div>
                <h4>Chess board</h4>
                <select
                  className="theme-select full"
                  value={boardKey}
                  onChange={(e) => setBoardKey(e.target.value)}
                >
                  {Object.entries(BOARDS).map(([key, b]) => (
                    <option key={key} value={key}>{b.label}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {user ? (
            <div className="nav-menu-wrap">
              <button className="nav-user-btn" onClick={() => toggle("user")}>
                <Avatar name={user.avatar} size={32} />
                <span className="hide-sm nav-user-text">
                  <b>{user.username}</b>
                  <small style={{ color: rank.color }}>
                    {rank.icon} {rating}
                  </small>
                </span>
                <span className="caret">▾</span>
              </button>

              {menu === "user" && (
                <div className="nav-pop profile-pop">
                  <div className="pp-head">
                    <Avatar name={user.avatar} size={54} />
                    <div>
                      <strong>{user.username}</strong>
                      <span className="pp-rank" style={{ color: rank.color }}>
                        {rank.icon} {rank.name} · {rating}
                      </span>
                    </div>
                  </div>

                  <div className="pp-stats">
                    <div><b className="win">{me ? me.wins : 0}</b><span>Wins</span></div>
                    <div><b className="loss">{me ? me.losses : 0}</b><span>Losses</span></div>
                    <div><b>{me ? me.draws : 0}</b><span>Draws</span></div>
                  </div>

                  <Link to="/profile" className="pop-item">👤 My profile</Link>
                  <Link to="/daily" className="pop-item">📅 Daily challenge</Link>
                  <Link to="/bot" className="pop-item">🤖 Play the computer</Link>
                  <Link to="/friends" className="pop-item">👥 Friends</Link>
                                    {(me?.isAdmin || user.isAdmin) && (
                    <Link to="/admin" className="pop-item">🛡 Admin panel</Link>
                  )}
                  <button className="pop-item danger-item" onClick={handleLogout}>
                    ⎋ Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="nav-pill">Log in</Link>
              <Link to="/register" className="nav-cta">Sign up</Link>
            </div>
          )}

          {user && (
            <button className="nav-icon-btn burger" onClick={() => toggle("mobile")} aria-label="Menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}