// skill: Stockfish skill level (0-20), ms: thinking time,
// random: chance of playing a random legal move (makes weak bots weak)
export const BOTS = [
  { key: "bot-pip", name: "Pip", rating: 200, icon: "🐣", color: "#f59e0b", skill: 0, ms: 50, random: 0.9, quote: "Which one is the horsey again?" },
  { key: "bot-waddles", name: "Waddles", rating: 400, icon: "🐧", color: "#0ea5e9", skill: 0, ms: 50, random: 0.7, quote: "I just slide my pieces around!" },
  { key: "bot-shelly", name: "Shelly", rating: 600, icon: "🐢", color: "#16a34a", skill: 0, ms: 80, random: 0.5, quote: "Slow and steady, I think..." },
  { key: "bot-milo", name: "Milo", rating: 800, icon: "🐵", color: "#a16207", skill: 0, ms: 100, random: 0.35, quote: "Bananas for the winner!" },
  { key: "bot-luna", name: "Luna", rating: 1000, icon: "🐱", color: "#7c3aed", skill: 1, ms: 120, random: 0.22, quote: "Purr-fect, let's play." },
  { key: "bot-rex", name: "Rex", rating: 1200, icon: "🐶", color: "#ea580c", skill: 3, ms: 150, random: 0.12, quote: "Fetch me a checkmate!" },
  { key: "bot-nova", name: "Nova", rating: 1400, icon: "🚀", color: "#2563eb", skill: 5, ms: 200, random: 0.05, quote: "Preparing for launch." },
  { key: "bot-blaze", name: "Blaze", rating: 1600, icon: "🔥", color: "#dc2626", skill: 8, ms: 300, random: 0.02, quote: "I attack first, ask later." },
  { key: "bot-merlin", name: "Merlin", rating: 1800, icon: "🧙", color: "#6d28d9", skill: 11, ms: 400, random: 0, quote: "Some call it magic. It's tactics." },
  { key: "bot-talon", name: "Talon", rating: 2000, icon: "🦅", color: "#0f766e", skill: 13, ms: 500, random: 0, quote: "I see every mistake from above." },
  { key: "bot-viper", name: "Viper", rating: 2200, icon: "🐍", color: "#15803d", skill: 15, ms: 600, random: 0, quote: "One slip and I strike." },
  { key: "bot-titan", name: "Titan", rating: 2400, icon: "🗿", color: "#475569", skill: 17, ms: 700, random: 0, quote: "Solid as stone." },
  { key: "bot-phantom", name: "Phantom", rating: 2600, icon: "👻", color: "#334155", skill: 19, ms: 800, random: 0, quote: "You won't see it coming." },
  { key: "bot-oracle", name: "Oracle", rating: 2800, icon: "🔮", color: "#9333ea", skill: 20, ms: 1000, random: 0, quote: "I already know how this ends." },
  { key: "bot-apex", name: "Apex", rating: 3000, icon: "👑", color: "#ca8a04", skill: 20, ms: 1400, random: 0, quote: "Bow to the king of the board." },
  { key: "bot-max", name: "Max", rating: 3200, icon: "🤖", color: "#e11d48", skill: 20, ms: 2000, random: 0, quote: "Resistance is futile." },
];

// Used by the Avatar component to draw bot avatars
export const BOT_AVATARS = Object.fromEntries(
  BOTS.map((b) => [b.key, { icon: b.icon, bg: b.color }])
);