import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { BOTS } from "../utils/bots";
import { getBestMove } from "../utils/botEngine";
import { bestMove } from "../utils/stockfish";
import { buildSquareStyles, targetsFor } from "../utils/boardStyles";
import { capturedInfo } from "../utils/captured";
import { playSound, isMuted, setMuted } from "../utils/sounds";
import GameOverModal from "../components/GameOverModal";
import PlayerCard from "../components/PlayerCard";
import Avatar from "../components/Avatar";

export default function BotGame() {
  const { board } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const gameRef = useRef(new Chess());
  const savedRef = useRef(false);

  const [bot, setBot] = useState(null);
  const [pickColor, setPickColor] = useState("w");
  const [fen, setFen] = useState(gameRef.current.fen());
  const [history, setHistory] = useState([]);
  const [playerColor, setPlayerColor] = useState("w");
  const [gameId, setGameId] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [targets, setTargets] = useState([]);
  const [dismissed, setDismissed] = useState(false);
  const [resigned, setResigned] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [muted, setMutedState] = useState(isMuted());
  const [me, setMe] = useState({
    rating: user.rating || 1200,
    avatar: user.avatar || "knight",
  });

  // Fresh rating and avatar from the server
  useEffect(() => {
    api
      .get("/profile/me")
      .then((res) =>
        setMe({ rating: res.data.user.rating, avatar: res.data.user.avatar })
      )
      .catch(() => {});
  }, []);

  const sync = () => {
    setFen(gameRef.current.fen());
    setHistory(gameRef.current.history());
  };

  const startGame = (b) => {
    const color =
      pickColor === "r" ? (Math.random() < 0.5 ? "w" : "b") : pickColor;
    gameRef.current = new Chess();
    savedRef.current = false;
    setBot(b);
    setPlayerColor(color);
    setResigned(false);
    setSaveMsg("");
    setThinking(false);
    setTargets([]);
    setDismissed(false);
    setGameId((g) => g + 1);
    sync();
  };

  const backToPicker = () => {
    setBot(null);
    setThinking(false);
  };

  // The bot moves whenever it is its turn
  useEffect(() => {
    if (!bot || resigned) return;
    const game = gameRef.current;
    if (game.isGameOver() || game.turn() === playerColor) return;

    let cancelled = false;
    let timer = null;
    setThinking(true);

    const finish = (move) => {
      if (cancelled) return;
      if (move) {
        try {
          game.move(move);
        } catch {
          // ignore an illegal reply
        }
      }
      sync();
      setThinking(false);
    };

    // Weak bots sometimes play a random legal move
    if (Math.random() < bot.random) {
      timer = setTimeout(() => {
        const all = game.moves({ verbose: true });
        const m = all[Math.floor(Math.random() * all.length)];
        finish(m ? { from: m.from, to: m.to, promotion: m.promotion } : null);
      }, 500);
    } else {
      bestMove(game.fen(), { skill: bot.skill, ms: bot.ms })
        .then((r) => {
          if (!r.best) return finish(null);
          finish({
            from: r.best.slice(0, 2),
            to: r.best.slice(2, 4),
            promotion: r.best[4],
          });
        })
        .catch(() => {
          // Fallback: our own minimax engine
          finish(getBestMove(game.fen(), 2));
        });
    }

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [fen, playerColor, gameId, bot, resigned]);

  // Sounds for moves, captures and checks
  const prevLen = useRef(0);
  useEffect(() => {
    if (history.length > prevLen.current) {
      const san = history[history.length - 1] || "";
      if (san.includes("+") || san.includes("#")) playSound("check");
      else if (san.includes("x")) playSound("capture");
      else playSound("move");
    }
    prevLen.current = history.length;
  }, [history]);

  const game = gameRef.current;
  const over = game.isGameOver() || resigned;

  // Sound when the game ends
  const wasOver = useRef(false);
  useEffect(() => {
    if (over && !wasOver.current) playSound("end");
    wasOver.current = over;
  }, [over]);

  // Save the finished game to the user's history (once)
  useEffect(() => {
    if (!bot || !over || savedRef.current) return;
    const moves = gameRef.current.history();
    if (!moves.length) return;
    savedRef.current = true;
    api
      .post("/profile/bot-game", {
        moves,
        color: playerColor,
        resigned,
        botName: bot.name,
        botRating: bot.rating,
        botAvatar: bot.key,
      })
      .then(() => setSaveMsg("Saved to your game history"))
      .catch(() => setSaveMsg("Could not save this game"));
    // eslint-disable-next-line
  }, [over]);

  const cap = useMemo(() => capturedInfo(fen), [fen]);

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  // ---------- Bot picker screen ----------
  if (!bot) {
    return (
      <div className="container">
        <h2>Play vs Computer</h2>
        <p className="subtitle">
          Pick an opponent. Finished games are saved to your history and can be
          analysed. They do not change your rating.
        </p>

        <div className="tc-bar">
          <span className="muted">You play as</span>
          <div className="time-picker" style={{ width: 300 }}>
            {[
              ["w", "White"],
              ["b", "Black"],
              ["r", "Random"],
            ].map(([k, label]) => (
              <button
                key={k}
                className={`time-chip ${pickColor === k ? "selected" : ""}`}
                style={{ gridColumn: k === "r" ? "span 2" : "span 1" }}
                onClick={() => setPickColor(k)}
              >
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        </div>

        <div className="bot-grid">
          {BOTS.map((b) => (
            <button
              key={b.key}
              className="bot-card"
              style={{ "--bot": b.color }}
              onClick={() => startGame(b)}
            >
              <Avatar name={b.key} size={64} />
              <strong className="bot-name">{b.name}</strong>
              <span className="bot-rating">
                {b.rating}
                {b.rating === 3200 ? " · MAX" : ""}
              </span>
              <span className="bot-quote">“{b.quote}”</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------- Game screen ----------
  const onDragBegin = (piece, square) => {
    const g = gameRef.current;
    if (over || thinking || g.turn() !== playerColor) return;
    if (piece[0] !== playerColor) return;
    setTargets(targetsFor(g.fen(), square));
  };

  const onDrop = (from, to, piece) => {
    setTargets([]);
    const g = gameRef.current;
    if (over || thinking || g.turn() !== playerColor) return false;

    // Check the move is legal on a copy (queen is only used for this test)
    const test = new Chess(g.fen());
    try {
      test.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }

    // A promotion: the move is made in onPromotionSelect below
    const isPromotion =
      piece && piece[1] === "P" && (to.endsWith("8") || to.endsWith("1"));
    if (isPromotion) return true;

    g.move({ from, to });
    sync();
    return true;
  };

  const onPromotionSelect = (piece, from, to) => {
    if (!piece || !from || !to) return false;
    try {
      gameRef.current.move({ from, to, promotion: piece[1].toLowerCase() });
    } catch {
      return false;
    }
    sync();
    return true;
  };

  const getStatus = () => {
    if (resigned) return "You resigned";
    if (game.isCheckmate()) {
      return game.turn() === playerColor
        ? `Checkmate! ${bot.name} wins`
        : "Checkmate! You win";
    }
    if (game.isStalemate()) return "Draw by stalemate";
    if (game.isThreefoldRepetition()) return "Draw by repetition";
    if (game.isInsufficientMaterial()) return "Draw: insufficient material";
    if (game.isDraw()) return "Draw";
    if (thinking) return `${bot.name} is thinking...`;
    return game.inCheck() ? "Your move (Check!)" : "Your move";
  };

  const botLabel = `${bot.name} (${bot.rating})`;
  const goAnalysis = () =>
    navigate("/analysis", {
      state: {
        moves: game.history(),
        result: getStatus(),
        white: playerColor === "w" ? user.username : botLabel,
        black: playerColor === "b" ? user.username : botLabel,
        myColor: playerColor === "w" ? "White" : "Black",
        backTo: "/bot",
        backLabel: "Back to Computer game",
      },
    });

  let outcome = "draw";
  if (resigned) outcome = "loss";
  else if (game.isCheckmate()) {
    outcome = game.turn() === playerColor ? "loss" : "win";
  }

  const verbose = game.history({ verbose: true });
  const lastMove = verbose.length ? verbose[verbose.length - 1] : null;
  const squareStyles = buildSquareStyles({ fen, lastMove, targets });

  const turn = game.turn();
  const playerCard = {
    name: user.username,
    avatar: me.avatar,
    rating: me.rating,
    active: !over && turn === playerColor,
    captured: playerColor === "w" ? cap.byWhite : cap.byBlack,
    lead: playerColor === "w" ? cap.whiteLead : cap.blackLead,
  };
  const botCard = {
    name: bot.name,
    avatar: bot.key,
    rating: bot.rating,
    active: !over && turn !== playerColor,
    captured: playerColor === "w" ? cap.byBlack : cap.byWhite,
    lead: playerColor === "w" ? cap.blackLead : cap.whiteLead,
  };

  return (
    <div className="container">
      {over && !dismissed && (
        <GameOverModal
          outcome={outcome}
          detail={getStatus()}
          onClose={() => setDismissed(true)}
        >
          <button onClick={() => startGame(bot)}>Rematch</button>
          <button onClick={goAnalysis}>Analysis</button>
        </GameOverModal>
      )}

      <h2 style={{ marginBottom: "16px" }}>Play vs {bot.name}</h2>
      <div className="board-layout">
        <div className="board-col">
          <PlayerCard {...botCard} />
          <div className="board-wrap">
            <Chessboard
              position={fen}
              animationDuration={180}
              onPieceDrop={onDrop}
              onPromotionPieceSelect={onPromotionSelect}
              onPieceDragBegin={onDragBegin}
              onPieceDragEnd={() => setTargets([])}
              customSquareStyles={squareStyles}
              boardOrientation={playerColor === "b" ? "black" : "white"}
              customLightSquareStyle={{ backgroundColor: board.light }}
              customDarkSquareStyle={{ backgroundColor: board.dark }}
            />
          </div>
          <PlayerCard {...playerCard} />
        </div>

        <div className="side-panel">
          <div className="panel-top">
            <div className="bot-say" style={{ "--bot": bot.color }}>
              “{bot.quote}”
            </div>
            <button
              className="sound-btn"
              onClick={toggleMute}
              title={muted ? "Sound off" : "Sound on"}
            >
              {muted ? "🔇" : "🔊"}
            </button>
          </div>

          <h3 className="status">{getStatus()}</h3>

          <div className="move-list">
            {history.length === 0 && <p className="muted">No moves yet</p>}
            {history.map((m, i) =>
              i % 2 === 0 ? (
                <div key={i} className="move-row">
                  <span className="move-no">{i / 2 + 1}.</span>
                  <span>{m}</span>
                  <span>{history[i + 1] || ""}</span>
                </div>
              ) : null
            )}
          </div>

          {saveMsg && (
            <p className="muted" style={{ marginBottom: 10 }}>
              {saveMsg}
            </p>
          )}

          <div className="btn-row">
            <button onClick={backToPicker}>Choose Bot</button>
            {!over && history.length > 0 && (
              <button className="danger" onClick={() => setResigned(true)}>
                Resign
              </button>
            )}
            {over && history.length > 0 && (
              <button onClick={goAnalysis}>Analysis</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}