// Wrapper around the Stockfish engine running in a Web Worker.
// Files are served from /stockfish/ (copied into the public folder).

let worker = null;
let ready = null;
let listeners = [];
let chain = Promise.resolve();

// Runs engine jobs one after another
function enqueue(job) {
  const p = chain.then(job);
  chain = p.catch(() => {});
  return p;
}

function start() {
  if (ready) return ready;

  ready = new Promise((resolve, reject) => {
    try {
      worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    } catch (err) {
      reject(err);
      return;
    }

    worker.onmessage = (e) => {
      const line = typeof e.data === "string" ? e.data : "";
      listeners.forEach((fn) => fn(line));
    };
    worker.onerror = (e) => reject(e);

    const onReady = (line) => {
      if (line === "uciok") {
        listeners = listeners.filter((fn) => fn !== onReady);
        resolve();
      }
    };
    listeners.push(onReady);
    worker.postMessage("uci");

    setTimeout(() => reject(new Error("Stockfish did not start")), 15000);
  });

  ready.catch(() => {
    ready = null;
  });
  return ready;
}

function send(cmd) {
  worker.postMessage(cmd);
}

// Runs one search and returns { best, cp, mate, depth, pv }.
// cp and mate are from the point of view of the side to move.
function search(fen, goCommand, skill) {
  return new Promise((resolve) => {
    let cp = 0;
    let mate = null;
    let reached = 0;
    let pv = [];

    const onLine = (line) => {
      if (line.startsWith("info") && line.includes(" score ")) {
        const d = line.match(/ depth (\d+)/);
        const c = line.match(/score cp (-?\d+)/);
        const m = line.match(/score mate (-?\d+)/);
        const p = line.match(/ pv (.+)$/);
        if (d) reached = Number(d[1]);
        if (c) {
          cp = Number(c[1]);
          mate = null;
        }
        if (m) mate = Number(m[1]);
        if (p) pv = p[1].trim().split(" ");
      }
      if (line.startsWith("bestmove")) {
        listeners = listeners.filter((fn) => fn !== onLine);
        const best = line.split(" ")[1];
        resolve({
          best: best === "(none)" ? null : best,
          cp,
          mate,
          depth: reached,
          pv,
        });
      }
    };

    listeners.push(onLine);
    send("ucinewgame");
    send(`setoption name Skill Level value ${skill}`);
    send(`position fen ${fen}`);
    send(goCommand);
  });
}

// Fixed-depth analysis (used for game review and puzzles)
export function analyse(fen, { depth = 12, skill = 20 } = {}) {
  return enqueue(async () => {
    await start();
    return search(fen, `go depth ${depth}`, skill);
  });
}

// Time-limited move for the bot. skill is 0 (weakest) to 20 (strongest).
export function bestMove(fen, { skill = 10, ms = 600 } = {}) {
  return enqueue(async () => {
    await start();
    return search(fen, `go movetime ${ms}`, skill);
  });
}

export function stopEngine() {
  if (worker) {
    worker.terminate();
    worker = null;
    ready = null;
    listeners = [];
  }
}