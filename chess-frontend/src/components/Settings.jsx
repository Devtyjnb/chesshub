import { useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Settings({ onRenamed }) {
  const { user, updateUser } = useAuth();
  const [open, setOpen] = useState(false);

  const [name, setName] = useState("");
  const [nameMsg, setNameMsg] = useState(null);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [passMsg, setPassMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    setNameMsg(null);
    const v = name.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(v)) {
      return setNameMsg({ bad: true, text: "Use 3 to 20 letters, numbers or _" });
    }
    setBusy(true);
    try {
      const res = await api.put("/profile/username", { username: v });
      // The token holds the name, so replace it
      localStorage.setItem("token", res.data.token);
      updateUser({ username: res.data.username });
      if (onRenamed) onRenamed(res.data.username);
      setNameMsg({ text: `Your username is now ${res.data.username}` });
      setName("");
    } catch (err) {
      setNameMsg({ bad: true, text: err.response?.data?.message || "Could not change the username" });
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPassMsg(null);
    if (next.length < 6) {
      return setPassMsg({ bad: true, text: "New password must be at least 6 characters" });
    }
    if (next !== again) {
      return setPassMsg({ bad: true, text: "The two new passwords do not match" });
    }
    setBusy(true);
    try {
      await api.put("/profile/password", { current, next });
      setPassMsg({ text: "Password changed successfully" });
      setCurrent("");
      setNext("");
      setAgain("");
    } catch (err) {
      setPassMsg({ bad: true, text: err.response?.data?.message || "Could not change the password" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fr-box" style={{ marginTop: 24 }}>
      <div className="fr-head">
        <h3>⚙ Account settings</h3>
        <button onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button>
      </div>

      {open && (
        <div className="set-grid">
          <form onSubmit={saveName} className="set-form">
            <h4>Change username</h4>
            <p className="muted" style={{ marginBottom: 10 }}>
              Current: <strong>{user.username}</strong>
            </p>
            <div className="form-group">
              <label>New username</label>
              <input
                type="text"
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            {nameMsg && (
              <p className={nameMsg.bad ? "error" : "set-ok"}>{nameMsg.text}</p>
            )}
            <button type="submit" disabled={busy}>Save username</button>
          </form>

          <form onSubmit={savePassword} className="set-form">
            <h4>Change password</h4>
            <div className="form-group">
              <label>Current password</label>
              <input
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>New password</label>
              <input
                type="password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Repeat new password</label>
              <input
                type="password"
                value={again}
                onChange={(e) => setAgain(e.target.value)}
                required
              />
            </div>
            {passMsg && (
              <p className={passMsg.bad ? "error" : "set-ok"}>{passMsg.text}</p>
            )}
            <button type="submit" disabled={busy}>Save password</button>
          </form>
        </div>
      )}
    </div>
  );
}