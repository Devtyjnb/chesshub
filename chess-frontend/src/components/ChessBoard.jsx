import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { useTheme } from "../context/ThemeContext";
import GameOverModal from "./GameOverModal";
import Avatar from "./Avatar";
import RankBadge from "./RankBadge";
import {
  buildSquareStyles,
  lastMoveOf,
  targetsFor,
} from "../utils/boardStyles";
import { capturedInfo } from "../utils/captured";
import { playSound, isMuted, setMuted } from "../utils/sounds";

function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function PlayerCard({ name, avatar, rating, time, active, captured, lead }) {
  return (
    <div className={`player-card ${active ? "active" : ""}`}>
      <Avatar name={avatar || "knight"} size={42} />
      <div className="player-info">
        <div className="player-name">
          {name || "Waiting for opponent..."}
          {name && rating != null && (
            <span className="player-rating">({rating})</span>
          )}
        </div>
        <div className="player-sub">
          {name && rating != null && <RankBadge rating={rating} small />}
          <span className="captured">
            {captured.join("")}
            {lead > 0 && <span className="lead"> +{lead}</span>}
          </span>
        </div>
      </div>
            <div className={`player-clock ${time < 10000 && time > 0 ? "low" : ""}`}>
        {formatTime(time)}
      </div>
    </div>
  );
}

export default function ChessBoard({
  state,
  color,
  roomId,
  onMove,
  onResign,
  onOfferDraw,
  onRespondDraw,
  onRematch,
}) {
  const {
    fen,
    history,
    turn,
    white,
    black,
    whiteAvatar,
    blackAvatar,
    whiteRating,
    blackRating,
    gameOver,
    result,
    drawOffer,
    rematch,
    whiteTime,
    blackTime,
    clockRunning,
  } = state;

  const navigate = useNavigate();
  const { board } = useTheme();
  const [targets, setTargets] = useState([]);
  const [dismissed, setDismissed] = useState(false);
  const [muted, setMutedState] = useState(isMuted());

  // Show the popup again for the next game
  useEffect(() => {
    if (!gameOver) setDismissed(false);
  }, [gameOver]);

  // Sounds for moves, captures and checks (not on the first load)
  const prevLen = useRef(history.length);
  useEffect(() => {
    if (history.length > prevLen.current) {
      const san = history[history.length - 1] || "";
            if (san.includes("+") || san.includes("#")) playSound("check");
      else if (san.startsWith("O-O")) playSound("castle");
      else if (san.includes("x")) playSound("capture");
      else playSound("move");
    }
    prevLen.current = history.length;
  }, [history]);

  // Sound when the game ends
  const wasOver = useRef(gameOver);
  useEffect(() => {
        if (gameOver && !wasOver.current) {
      playSound(outcome === "win" ? "win" : outcome === "loss" ? "lose" : "end");
    }
    wasOver.current = gameOver;
  }, [gameOver]);

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  // Local countdown between server updates
  const [now, setNow] = useState(Date.now());
  const [receivedAt, setReceivedAt] = useState(Date.now());

  useEffect(() => {
    setReceivedAt(Date.now());
  }, [state]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const lastMove = useMemo(() => lastMoveOf(history), [history]);
  const squareStyles = useMemo(
    () => buildSquareStyles({ fen, lastMove, targets }),
    [fen, lastMove, targets]
  );
  const cap = useMemo(() => capturedInfo(fen), [fen]);

  const elapsed = clockRunning ? now - receivedAt : 0;
  const wTime = whiteTime - (turn === "w" ? elapsed : 0);
  const bTime = blackTime - (turn === "b" ? elapsed : 0);

  const isPlayer = color === "w" || color === "b";
  const bothHere = white && black;

  // Win, loss or draw from this player's point of view
  let outcome = "draw";
  if (result.includes("White wins")) outcome = color === "w" ? "win" : "loss";
  else if (result.includes("Black wins")) outcome = color === "b" ? "win" : "loss";

  const getStatus = () => {
    if (gameOver) return result;
    if (!bothHere) return "Waiting for opponent...";
    const name = turn === "w" ? white : black;
    const side = turn === "w" ? "White" : "Black";
    return `${side} to move (${name})`;
  };

  // Open the analysis page with this game's moves
  const goAnalysis = () =>
    navigate("/analysis", {
      state: {
        moves: history,
        result,
        white,
        black,
        myColor: color === "b" ? "Black" : "White",
        backTo: `/game/${roomId}`,
        backLabel: "Back to Game",
      },
    });

  // Show legal-move dots when you pick up one of your pieces
  const onDragBegin = (piece, square) => {
    if (gameOver || !bothHere || color !== turn || piece[0] !== color) return;
    setTargets(targetsFor(fen, square));
  };

  const onDrop = (from, to, piece) => {
    setTargets([]);
    if (gameOver || !bothHere) return false;
    if (color !== turn) return false;

    // Check the move is legal (queen is only used for this test)
    const test = new Chess(fen);
    try {
      test.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }

    // A promotion: return true so the piece picker opens.
    // The move is sent from onPromotionSelect below.
    const isPromotion =
      piece && piece[1] === "P" && (to.endsWith("8") || to.endsWith("1"));
    if (isPromotion) return true;

    onMove(from, to);
    return true;
  };

  // Called when the player picks a piece in the promotion popup
  const onPromotionSelect = (piece, from, to) => {
    if (!piece || !from || !to) return false;
    onMove(from, to, piece[1].toLowerCase());
    return true;
  };

  const youAre =
    color === "w" ? "White" : color === "b" ? "Black" : "Spectator";

  const iOfferedDraw = drawOffer === color;
  const opponentOfferedDraw = drawOffer && drawOffer !== color;

  const whiteCard = {
    name: white,
    avatar: whiteAvatar,
    rating: whiteRating,
    time: wTime,
    active: turn === "w" && !gameOver && bothHere,
    captured: cap.byWhite,
    lead: cap.whiteLead,
  };
  const blackCard = {
    name: black,
    avatar: blackAvatar,
    rating: blackRating,
    time: bTime,
    active: turn === "b" && !gameOver && bothHere,
    captured: cap.byBlack,
    lead: cap.blackLead,
  };

  // Your own card is at the bottom, the opponent's on top
  const topCard = color === "b" ? whiteCard : blackCard;
  const bottomCard = color === "b" ? blackCard : whiteCard;

  return (
    <div className="board-layout">
      {gameOver && isPlayer && !dismissed && (
        <GameOverModal
          outcome={outcome}
          detail={result}
          onClose={() => setDismissed(true)}
        >
          <button
            onClick={() => {
              onRematch();
              setDismissed(true);
            }}
          >
            Rematch
          </button>
          <button onClick={goAnalysis}>Analysis</button>
        </GameOverModal>
      )}

      <div className="board-col">
        <PlayerCard {...topCard} />
        <div className="board-wrap">
          <Chessboard
            position={fen}
           animationDuration={180}
            onPieceDrop={onDrop}
            onPromotionPieceSelect={onPromotionSelect}
            onPieceDragBegin={onDragBegin}
            onPieceDragEnd={() => setTargets([])}
            customSquareStyles={squareStyles}
            boardOrientation={color === "b" ? "black" : "white"}
            arePiecesDraggable={isPlayer && !gameOver}
            customLightSquareStyle={{ backgroundColor: board.light }}
            customDarkSquareStyle={{ backgroundColor: board.dark }}
          />
        </div>
        <PlayerCard {...bottomCard} />
      </div>

      <div className="side-panel">
        <div className="panel-top">
          <p className="muted">
            You are: <strong>{youAre}</strong>
          </p>
          <button
            className="sound-btn"
            onClick={toggleMute}
            title={muted ? "Sound off" : "Sound on"}
          >
            {muted ? "🔇" : "🔊"}
          </button>
        </div>

        <h3 className="status">{getStatus()}</h3>

        {!bothHere && (
          <p className="muted" style={{ marginBottom: "12px" }}>
            Share this room code with your friend: <strong>{roomId}</strong>
          </p>
        )}

        {opponentOfferedDraw && !gameOver && (
          <div className="notice">
            <p>Your opponent offers a draw.</p>
            <div className="btn-row">
              <button onClick={() => onRespondDraw(true)}>Accept</button>
              <button className="danger" onClick={() => onRespondDraw(false)}>
                Decline
              </button>
            </div>
          </div>
        )}

        {iOfferedDraw && !gameOver && (
          <p className="muted" style={{ marginBottom: "12px" }}>
            Draw offer sent...
          </p>
        )}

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

        {isPlayer && bothHere && !gameOver && (
          <div className="btn-row">
            <button onClick={onOfferDraw} disabled={iOfferedDraw}>
              Offer Draw
            </button>
            <button className="danger" onClick={onResign}>
              Resign
            </button>
          </div>
        )}

        {gameOver && (
          <div>
            <div className="btn-row">
              {isPlayer && <button onClick={onRematch}>Rematch</button>}
              {history.length > 0 && (
                <button onClick={goAnalysis}>Analysis</button>
              )}
            </div>
            {isPlayer && rematch.length === 1 && (
              <p className="muted" style={{ marginTop: "8px" }}>
                Waiting for opponent to accept the rematch...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}