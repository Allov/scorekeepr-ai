import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GameViewerPage from './pages/GameViewerPage';
import GameAdminPage from './pages/GameAdminPage';
import ClaimPage from './pages/ClaimPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/claim/:tokenId" element={<ClaimPage />} />
        <Route path="/game/:gameId" element={<GameViewerPage />} />
        <Route path="/game/:gameId/edit/:adminToken" element={<GameAdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}
