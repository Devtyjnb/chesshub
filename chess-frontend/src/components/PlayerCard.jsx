import Avatar from "./Avatar";
import RankBadge from "./RankBadge";

export function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function PlayerCard({
  name,
  avatar,
  rating,
  time,
  active,
  captured = [],
  lead = 0,
}) {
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
      {time != null && <div className="player-clock">{formatTime(time)}</div>}
    </div>
  );
}