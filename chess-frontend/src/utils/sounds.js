let ctx = null;
let noise = null;

export function isMuted() {
  try {
    return localStorage.getItem("muted") === "1";
  } catch {
    return false;
  }
}

export function setMuted(value) {
  try {
    localStorage.setItem("muted", value ? "1" : "0");
  } catch {
    // ignore
  }
}

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // a short burst of white noise, reused for every tap
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// A soft pitched tone with a quick fade in and a smooth fade out
function tone(freq, start, dur, vol = 0.06, type = "sine") {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

// A wooden "tap": filtered noise
function thock(freq, start, dur, vol = 0.5) {
  const t0 = ctx.currentTime + start;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 1.3;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.03);
}

// kind: move | capture | castle | check | start | end | win | lose | notify
export function playSound(kind) {
  if (isMuted()) return;
  try {
    audio();

    if (kind === "move") {
      thock(1000, 0, 0.06, 0.45);
      tone(170, 0, 0.08, 0.08);
    } else if (kind === "capture") {
      thock(650, 0, 0.11, 0.8);
      tone(120, 0, 0.14, 0.12);
    } else if (kind === "castle") {
      thock(1000, 0, 0.06, 0.45);
      thock(850, 0.1, 0.07, 0.5);
      tone(170, 0.1, 0.08, 0.08);
    } else if (kind === "check") {
      thock(800, 0, 0.07, 0.5);
      tone(880, 0.02, 0.28, 0.05, "triangle");
      tone(1320, 0.02, 0.2, 0.025, "triangle");
    } else if (kind === "start") {
      thock(900, 0, 0.06, 0.4);
      thock(1100, 0.12, 0.06, 0.4);
    } else if (kind === "win") {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, 0.06));
    } else if (kind === "lose") {
      [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.45, 0.055, "triangle"));
    } else if (kind === "notify") {
      tone(784, 0, 0.18, 0.06);
      tone(1047, 0.14, 0.3, 0.06);
    } else {
      // "end" and anything unknown: a gentle chime
      tone(392, 0, 0.3, 0.06);
      tone(494, 0.16, 0.3, 0.06);
      tone(587, 0.32, 0.5, 0.07);
    }
  } catch {
    // sound is optional, never break the game
  }
}