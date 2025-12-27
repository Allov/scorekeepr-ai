import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GameViewerPage from './pages/GameViewerPage';
import GameAdminPage from './pages/GameAdminPage';

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/game/:gameId" element={<GameViewerPage />} />
        <Route path="/game/:gameId/edit/:adminToken" element={<GameAdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}
