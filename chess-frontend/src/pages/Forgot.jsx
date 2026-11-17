import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import AuthShell from "../components/AuthShell";

export default function Forgot() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const sendCode = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/forgot", { email: email.trim() });
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || "Cannot connect to server");
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setError("");
    if (pass.length < 6) return setError("New password must be at least 6 characters");
    if (pass !== again) return setError("The two passwords do not match");
    setLoading(true);
    try {
      await api.post("/auth/reset", { email: email.trim(), code: code.trim(), password: pass });
      setDone(true);
      setTimeout(() => navigate("/login"), 1800);
    } catch (err) {
      setError(err.response?.data?.message || "Cannot connect to server");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell title="Password changed ✅" subtitle="Taking you to the login page...">
        <Link to="/login" className="auth-link">Go to login now</Link>
      </AuthShell>
    );
  }

  if (step === 1) {
    return (
      <AuthShell title="Forgot your password?" subtitle="Enter your email and we will send you a code.">
        {error && <p className="error">{error}</p>}
        <form onSubmit={sendCode}>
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
          <button type="submit" disabled={loading} className="auth-submit">
            {loading ? "Sending..." : "Send me a code  →"}
          </button>
        </form>
        <p className="auth-link">
          Remembered it? <Link to="/login">Log in</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle={`If ${email} has an account, a code is on its way. It expires in 10 minutes.`}
    >
      {error && <p className="error">{error}</p>}
      <form onSubmit={reset}>
        <div className="form-group">
          <label>Code from the email</label>
          <input
            className="code-input"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="······"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            autoFocus
            required
          />
        </div>
        <div className="form-group">
          <label>New password</label>
          <div className="field">
            <input
              type={show ? "text" : "password"}
              placeholder="At least 6 characters"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              required
            />
            <button type="button" className="eye" onClick={() => setShow(!show)}>
              {show ? "🙈" : "👁"}
            </button>
          </div>
        </div>
        <div className="form-group">
          <label>Repeat new password</label>
          <div className="field">
            <input
              type={show ? "text" : "password"}
              value={again}
              onChange={(e) => setAgain(e.target.value)}
              required
            />
          </div>
        </div>
        <button type="submit" disabled={loading || code.length !== 6} className="auth-submit">
          {loading ? "Saving..." : "Change password  →"}
        </button>
      </form>
      <p className="auth-link">
        <button className="link-btn" onClick={() => setStep(1)}>Use a different email</button>
      </p>
    </AuthShell>
  );
}