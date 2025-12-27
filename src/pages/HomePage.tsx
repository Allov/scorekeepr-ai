import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import CreateGameForm from '../components/home/CreateGameForm';
import { createGame, getRecentActiveGames, type GameSummary } from '../firebase/firestore';
import { getViewerUrl, getAdminUrl } from '../utils/urlGenerator';
import {
  trackGameCreated,
  trackLinkCopied,
  trackRecentGameClicked,
  trackCreateAnotherGame,
} from '../firebase/analytics';
import './HomePage.css';

interface CreatedGame {
  gameId: string;
  adminToken: string;
  viewerUrl: string;
  adminUrl: string;
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'just now';
  if (diffMins === 1) return '1 min ago';
  if (diffMins < 60) return `${diffMins} mins ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours === 1) return '1 hour ago';
  return `${diffHours} hours ago`;
}

export default function HomePage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdGame, setCreatedGame] = useState<CreatedGame | null>(null);
  const [recentGames, setRecentGames] = useState<GameSummary[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    async function loadRecentGames() {
      try {
        const games = await getRecentActiveGames();
        setRecentGames(games);
      } catch (err) {
        console.error('Failed to load recent games:', err);
      } finally {
        setLoadingRecent(false);
      }
    }
    loadRecentGames();
  }, []);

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
      trackGameCreated(playerNames.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create game');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, linkType: 'viewer' | 'admin') => {
    try {
      await navigator.clipboard.writeText(text);
      trackLinkCopied(linkType);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      trackLinkCopied(linkType);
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
                  onClick={() => copyToClipboard(createdGame.viewerUrl, 'viewer')}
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
                  onClick={() => copyToClipboard(createdGame.adminUrl, 'admin')}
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
              onClick={() => {
                setCreatedGame(null);
                trackCreateAnotherGame();
              }}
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

        {!loadingRecent && recentGames.length > 0 && (
          <section className="recent-games">
            <h2>Recent Games</h2>
            <p className="recent-games-subtitle">Active in the last hour</p>
            <ul className="recent-games-list">
              {recentGames.map((game) => (
                <li key={game.id} className="recent-game-item">
                  <Link to={`/game/${game.id}`} className="recent-game-link" onClick={() => trackRecentGameClicked()}>
                    <span className="recent-game-name">{game.name}</span>
                    <span className="recent-game-meta">
                      {game.playerCount} player{game.playerCount !== 1 ? 's' : ''} · {formatRelativeTime(game.lastActivityAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
