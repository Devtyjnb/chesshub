import mongoose from "mongoose";

const gameSchema = new mongoose.Schema(
  {
    white: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    black: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    whiteName: String,
    blackName: String,
    outcome: { type: String, enum: ["w", "b", "draw"], required: true },
    result: String,
    moves: [String],
    whiteRatingBefore: Number,
    blackRatingBefore: Number,
    whiteRatingAfter: Number,
    blackRatingAfter: Number,
    vsBot: { type: Boolean, default: false },
    botAvatar: String,
  },
  { timestamps: true }
);

export default mongoose.model("Game", gameSchema);