import { Link, useLocation } from "react-router-dom";

export default function Footer() {
  const { pathname } = useLocation();
  // Keep the board pages clean
  if (pathname.startsWith("/game") || pathname.startsWith("/bot")) return null;

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="nav-mark">♟</span> ChessHub
          </div>
          <p>Play, learn and improve your chess.</p>
        </div>

        <div className="footer-cols">
          <div>
            <h5>Play</h5>
            <Link to="/">Play online</Link>
            <Link to="/bot">Computer</Link>
            <Link to="/friends">Friends</Link>
          </div>
          <div>
            <h5>Learn</h5>
            <Link to="/puzzles">Puzzles</Link>
            <Link to="/daily">Daily challenge</Link>
            <Link to="/openings">Openings</Link>
          </div>
          <div>
            <h5>Community</h5>
            <Link to="/leaderboard">Leaderboard</Link>
            <Link to="/profile">Profile</Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} ChessHub. All rights reserved.</span>
        <span>
          Powered by{" "}
          <a href="https://stockfishchess.org" target="_blank" rel="noreferrer">
            Stockfish
          </a>
        </span>
      </div>
    </footer>
  );
}