import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

export default function Verify() {
  const { state } = useLocation();
  const { verify } = useAuth();
  const navigate = useNavigate();
  const email = state?.email;
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!email) return <Navigate to="/register" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await verify(email, code.trim());
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Cannot connect to server");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError("");
    setInfo("");
    try {
      await api.post("/auth/resend", { email });
      setInfo("A new code is on its way.");
      setWait(60);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the email");
    }
  };

  return (
    <AuthShell
      title="Check your email 📬"
      subtitle={`We sent a 6-digit code to ${email}. It can take a minute, and may land in spam.`}
    >
      {error && <p className="error">{error}</p>}
      {info && <p className="set-ok">{info}</p>}
      <form onSubmit={submit}>
        <div className="form-group">
          <label>Verification code</label>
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
        <button type="submit" disabled={loading || code.length !== 6} className="auth-submit">
          {loading ? "Checking..." : "Verify and continue  →"}
        </button>
      </form>

      <p className="auth-link">
        Did not get it?{" "}
        <button className="link-btn" disabled={wait > 0} onClick={resend}>
          {wait > 0 ? `Resend in ${wait}s` : "Send a new code"}
        </button>
      </p>
    </AuthShell>
  );
}