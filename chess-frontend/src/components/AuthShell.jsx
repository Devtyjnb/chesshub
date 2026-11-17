export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-wrap">
      <div className="auth-panel">
        <div className="auth-brand">
          <span className="auth-logo">♟</span>
          <span>ChessHub</span>
        </div>
        <h2>{title}</h2>
        <p className="muted" style={{ marginBottom: 22 }}>
          {subtitle}
        </p>
        {children}
        <p className="auth-tag">
          Live games · 16 bots · Puzzles · Openings · Engine analysis
        </p>
      </div>
    </div>
  );
}