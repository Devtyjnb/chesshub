const KEY = "dailyStats";
const pad = (n) => String(n).padStart(2, "0");

export const keyOf = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => keyOf(new Date());
export const daysAgoKey = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return keyOf(d);
};

// A number that goes up by one every day (decides today's puzzle)
export const dayNumber = () => {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
};

const DEFAULT = { streak: 0, best: 0, last: null, done: [] };

export function loadDaily() {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULT;
  }
}

export function saveDaily(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

// The streak only counts if you played today or yesterday
export function currentStreak(s) {
  return s.last === todayKey() || s.last === daysAgoKey(1) ? s.streak : 0;
}

export function completeToday(s) {
  const t = todayKey();
  if (s.last === t) return s;
  const streak = s.last === daysAgoKey(1) ? s.streak + 1 : 1;
  return {
    streak,
    best: Math.max(s.best, streak),
    last: t,
    done: [...s.done.filter((d) => d !== t), t].slice(-120),
  };
}

export function untilMidnight() {
  const n = new Date();
  const m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
  const mins = Math.max(0, Math.round((m - n) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}