import { useNavigate } from "react-router-dom";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="container notfound">
      <div className="nf-piece">♞</div>
      <h1>404</h1>
      <p className="subtitle">This square is empty. The page you wanted does not exist.</p>
      <button onClick={() => navigate("/")}>Back to the board</button>
    </div>
  );
}