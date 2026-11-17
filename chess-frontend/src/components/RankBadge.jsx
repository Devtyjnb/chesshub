import { getRank } from "../utils/ranks";

export default function RankBadge({ rating, small }) {
  const r = getRank(rating);
  return (
    <span
      className={`rank-badge ${small ? "small" : ""}`}
      style={{ color: r.color }}
    >
      {r.icon} {r.name}
    </span>
  );
}