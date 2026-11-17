import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendMail } from "../utils/mailer.js";

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const THROWAWAY = [
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com",
  "yopmail.com", "trashmail.com", "sharklasers.com", "temp-mail.org", "getnada.com",
];

const makeToken = (user) =>
  jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

const publicUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  rating: user.rating,
  avatar: user.avatar || "knight",
  isAdmin: !!user.isAdmin,
});

// ---------- one-time codes ----------
const COOLDOWN = 60 * 1000;

// Emails the user a 6-digit code. Returns false if one was sent a moment ago.
async function issueCode(user, kind) {
  if (user.codeSentAt && Date.now() - user.codeSentAt.getTime() < COOLDOWN) return false;

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const title = kind === "reset" ? "Reset your password" : "Verify your email";
  const text = `Your ChessHub code is ${code}. It expires in 10 minutes. If you did not ask for it, ignore this email.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
      <h2 style="margin:0 0 8px">♟ ChessHub</h2>
      <p style="color:#555">${title}. Enter this code on the site:</p>
      <p style="font-size:34px;letter-spacing:8px;font-weight:700;margin:18px 0">${code}</p>
      <p style="color:#777;font-size:13px">It expires in 10 minutes. If you did not ask for it, you can ignore this email.</p>
    </div>`;

  await sendMail(user.email, `${code} is your ChessHub code`, html, text);

  user.codeHash = await bcrypt.hash(code, 8);
  user.codeKind = kind;
  user.codeExpires = new Date(Date.now() + 10 * 60 * 1000);
  user.codeSentAt = new Date();
  user.codeTries = 0;
  await user.save();
  return true;
}

async function checkCode(user, kind, code) {
  if (!user.codeHash || user.codeKind !== kind || !user.codeExpires || user.codeExpires < new Date()) {
    return "That code has expired. Ask for a new one.";
  }
  if (user.codeTries >= 5) return "Too many wrong tries. Ask for a new code.";
  const ok = await bcrypt.compare(String(code || "").trim(), user.codeHash);
  if (!ok) {
    user.codeTries += 1;
    await user.save();
    return "That code is not correct.";
  }
  return null;
}

const clearCode = (user) => {
  user.codeHash = undefined;
  user.codeKind = undefined;
  user.codeExpires = undefined;
  user.codeTries = 0;
};

// ---------- sign up ----------
router.post("/register", async (req, res) => {
  try {
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!NAME_RE.test(username)) {
      return res.status(400).json({ message: "Username must be 3 to 20 letters, numbers or _" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (THROWAWAY.includes(email.split("@")[1])) {
      return res.status(400).json({ message: "Please use a real email address" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const nameRe = new RegExp(`^${username}$`, "i");
    const taken = await User.findOne({
      verified: { $ne: false },
      $or: [{ email }, { username: nameRe }],
    });
    if (taken) {
      return res.status(400).json({ message: "Username or email already taken" });
    }

    // An earlier sign-up that was never verified is replaced
    await User.deleteMany({ verified: false, $or: [{ email }, { username: nameRe }] });

    const user = await User.create({
      username,
      email,
      password: await bcrypt.hash(password, 10),
      verified: false,
    });

    try {
      await issueCode(user, "verify");
    } catch (err) {
      await User.deleteOne({ _id: user._id });
      return res.status(500).json({ message: "We could not send the email. Try again later." });
    }

    res.status(201).json({ pending: true, email });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/verify", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "No sign-up found for this email" });
    if (user.verified !== false) {
      return res.status(400).json({ message: "This email is already verified. Please log in." });
    }

    const problem = await checkCode(user, "verify", req.body.code);
    if (problem) return res.status(400).json({ message: problem });

    user.verified = true;
    clearCode(user);
    await user.save();
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/resend", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email, verified: false });
    if (user) {
      const sent = await issueCode(user, "verify");
      if (!sent) {
        return res.status(429).json({ message: "Please wait a minute before asking for another code" });
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Could not send the email" });
  }
});

// ---------- log in ----------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: String(email || "").toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const match = await bcrypt.compare(String(password || ""), user.password);
    if (!match) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (user.verified === false) {
      try {
        await issueCode(user, "verify");
      } catch {
        // the page still lets them ask again
      }
      return res.status(403).json({
        message: "Please verify your email first. We sent you a code.",
        needsVerify: true,
        email: user.email,
      });
    }

    if (user.banned) {
      return res.status(403).json({ message: "This account has been suspended" });
    }

    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- forgot password ----------
router.post("/forgot", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email, verified: { $ne: false } });
    if (user) {
      try {
        await issueCode(user, "reset");
      } catch (err) {
        console.error("Reset email failed:", err.message);
      }
    }
    // Same answer whether or not the email exists
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/reset", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (password.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findOne({ email, verified: { $ne: false } });
    if (!user) return res.status(400).json({ message: "That code has expired. Ask for a new one." });

    const problem = await checkCode(user, "reset", req.body.code);
    if (problem) return res.status(400).json({ message: problem });

    user.password = await bcrypt.hash(password, 10);
    clearCode(user);
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;