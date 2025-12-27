import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateGameForm from '../components/home/CreateGameForm';
import { createGame } from '../firebase/firestore';
import { getViewerUrl, getAdminUrl } from '../utils/urlGenerator';
import './HomePage.css';

interface CreatedGame {
  gameId: string;
  adminToken: string;
  viewerUrl: string;
  adminUrl: string;
}

export default function HomePage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdGame, setCreatedGame] = useState<CreatedGame | null>(null);

  const handleCreateGame = async (gameName: string, playerNames: string[]) => {
    setIsLoading(true);
    setError(null);

    try {
      const { game, adminToken } = await createGame(gameName, playerNames);
      const viewerUrl = getViewerUrl(game.id);
      const adminUrl = getAdminUrl(game.id, adminToken);

      setCreatedGame({
        gameId: game.id,
        adminToken,
        viewerUrl,
        adminUrl,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create game');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // Could add toast notification here
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  };

  const goToAdmin = () => {
    if (createdGame) {
      navigate(`/game/${createdGame.gameId}/edit/${createdGame.adminToken}`);
    }
  };

  if (createdGame) {
    return (
      <div className="home-page">
        <div className="container">
          <div className="success-card">
            <h1>Game Created!</h1>

            <div className="url-section">
              <h2>Share with viewers</h2>
              <p className="url-description">Anyone with this link can watch the scores</p>
              <div className="url-row">
                <input
                  type="text"
                  value={createdGame.viewerUrl}
                  readOnly
                  className="url-input"
                />
                <button
                  className="copy-btn"
                  onClick={() => copyToClipboard(createdGame.viewerUrl)}
                >
                  Copy
                </button>
              </div>
            </div>

            <div className="url-section">
              <h2>Admin link (keep private!)</h2>
              <p className="url-description">Only you should have this link to edit scores</p>
              <div className="url-row">
                <input
                  type="text"
                  value={createdGame.adminUrl}
                  readOnly
                  className="url-input"
                />
                <button
                  className="copy-btn"
                  onClick={() => copyToClipboard(createdGame.adminUrl)}
                >
                  Copy
                </button>
              </div>
            </div>

            <button className="start-btn" onClick={goToAdmin}>
              Start Keeping Score
            </button>

            <button
              className="new-game-btn"
              onClick={() => setCreatedGame(null)}
            >
              Create Another Game
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="home-page">
      <div className="container">
        <header className="home-header">
          <h1>scorekeepr</h1>
          <p>Simple real-time score tracking for card games</p>
        </header>

        {error && (
          <div className="error-banner">
            {error}
          </div>
        )}

        <CreateGameForm onSubmit={handleCreateGame} isLoading={isLoading} />
      </div>
    </div>
  );
}
