import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Background from "./components/Background";
import FactBar from "./components/FactBar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Game from "./pages/Game";
import BotGame from "./pages/BotGame";
import Profile from "./pages/Profile";
import Replay from "./pages/Replay";
import Analysis from "./pages/Analysis";
import Leaderboard from "./pages/Leaderboard";
import Puzzles from "./pages/Puzzles";
import Daily from "./pages/Daily";
import Openings from "./pages/Openings";
import Friends from "./pages/Friends";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import Verify from "./pages/Verify";
import Forgot from "./pages/Forgot";

const P = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;

function App() {
  return (
    <>
      <Background />
      <Navbar />
      <FactBar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
                <Route path="/verify" element={<Verify />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/" element={<P><Home /></P>} />
        <Route path="/game/:roomId" element={<P><Game /></P>} />
        <Route path="/bot" element={<P><BotGame /></P>} />
        <Route path="/puzzles" element={<P><Puzzles /></P>} />
        <Route path="/daily" element={<P><Daily /></P>} />
        <Route path="/openings" element={<P><Openings /></P>} />
        <Route path="/friends" element={<P><Friends /></P>} />
        <Route path="/profile" element={<P><Profile /></P>} />
        <Route path="/replay" element={<P><Replay /></P>} />
        <Route path="/analysis" element={<P><Analysis /></P>} />
        <Route path="/leaderboard" element={<P><Leaderboard /></P>} />
        <Route path="/admin" element={<P><Admin /></P>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;