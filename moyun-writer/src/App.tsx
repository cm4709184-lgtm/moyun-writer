import { HashRouter as Router, Routes, Route } from "react-router-dom";
import Workspace from "@/pages/Workspace";
import Settings from "@/pages/Settings";
import History from "@/pages/History";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Workspace />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/history/:projectId" element={<History />} />
      </Routes>
    </Router>
  );
}
