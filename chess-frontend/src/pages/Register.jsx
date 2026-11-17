import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

const LABELS = ["Too short", "Weak", "Okay", "Good", "Strong"];

function strength(p) {
  if (p.length < 6) return 0;
  let s = 1;
  if (p.length >= 10) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, s);
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const s = strength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      setError("Username must be 3 to 20 letters, numbers or _");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
           const data = await register(username, email, password);
      navigate("/verify", { state: { email: data.email } });
    } catch (err) {
      setError(err.response?.data?.message || "Cannot connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account ♞"
      subtitle="It is free and takes less than a minute."
    >
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Username</label>
          <div className="field">
            <span className="ico">👤</span>
            <input
              type="text"
              placeholder="Pick a name (3 to 20 characters)"
              value={username}
              maxLength={20}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Email</label>
          <div className="field">
            <span className="ico">✉️</span>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Password</label>
          <div className="field">
            <span className="ico">🔒</span>
            <input
              type={show ? "text" : "password"}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShow(!show)}
              title={show ? "Hide password" : "Show password"}
            >
              {show ? "🙈" : "👁"}
            </button>
          </div>
          {password && (
            <div className="meter">
              <div className="meter-bars">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={i <= s ? `on s${s}` : ""} />
                ))}
              </div>
              <small>{LABELS[s]}</small>
            </div>
          )}
        </div>

        <button type="submit" disabled={loading} className="auth-submit">
          {loading ? "Creating account..." : "Create account  →"}
        </button>
      </form>

      <p className="auth-link">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}