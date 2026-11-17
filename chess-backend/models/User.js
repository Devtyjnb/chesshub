import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    rating: { type: Number, default: 1200 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    avatar: { type: String, default: "knight" },
    openings: { type: mongoose.Schema.Types.Mixed, default: {} },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    requests: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isAdmin: { type: Boolean, default: false },
    banned: { type: Boolean, default: false },
    // true for old accounts, new sign-ups start as false until the code is entered
    verified: { type: Boolean, default: true },
    codeHash: String,
    codeKind: String,
    codeExpires: Date,
    codeSentAt: Date,
    codeTries: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);