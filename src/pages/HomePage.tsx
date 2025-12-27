import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CreateGameForm from '../components/home/CreateGameForm';
import LanguageSelector from '../components/LanguageSelector';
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

function useFormatRelativeTime() {
  const { t } = useTranslation();

  return (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return t('relativeTime.justNow');
    if (diffMins === 1) return t('relativeTime.oneMinAgo');
    if (diffMins < 60) return t('relativeTime.minsAgo', { count: diffMins });

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours === 1) return t('relativeTime.oneHourAgo');
    return t('relativeTime.hoursAgoLong', { count: diffHours });
  };
}

export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const formatRelativeTime = useFormatRelativeTime();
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
            <h1>{t('home.gameCreated')}</h1>

            <div className="url-section">
              <h2>{t('home.shareWithViewers')}</h2>
              <p className="url-description">{t('home.viewerLinkDescription')}</p>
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
                  {t('common.copy')}
                </button>
              </div>
            </div>

            <div className="url-section">
              <h2>{t('home.adminLink')}</h2>
              <p className="url-description">{t('home.adminLinkDescription')}</p>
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
                  {t('common.copy')}
                </button>
              </div>
            </div>

            <button className="start-btn" onClick={goToAdmin}>
              {t('home.startKeepingScore')}
            </button>

            <button
              className="new-game-btn"
              onClick={() => {
                setCreatedGame(null);
                trackCreateAnotherGame();
              }}
            >
              {t('home.createAnotherGame')}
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
          <div className="home-header-top">
            <h1>{t('home.title')}</h1>
            <LanguageSelector />
          </div>
          <p>{t('home.subtitle')}</p>
        </header>

        {error && (
          <div className="error-banner">
            {error}
          </div>
        )}

        <CreateGameForm onSubmit={handleCreateGame} isLoading={isLoading} />

        {!loadingRecent && recentGames.length > 0 && (
          <section className="recent-games">
            <h2>{t('home.recentGames')}</h2>
            <p className="recent-games-subtitle">{t('home.recentGamesSubtitle')}</p>
            <ul className="recent-games-list">
              {recentGames.map((game) => (
                <li key={game.id} className="recent-game-item">
                  <Link to={`/game/${game.id}`} className="recent-game-link" onClick={() => trackRecentGameClicked()}>
                    <span className="recent-game-name">{game.name}</span>
                    <span className="recent-game-meta">
                      {t('home.player', { count: game.playerCount })} · {formatRelativeTime(game.lastActivityAt)}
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
