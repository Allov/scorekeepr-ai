import { useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useGameRealtime } from '../hooks/useGameRealtime';
import { useToast } from '../hooks/useToast';
import { trackGameViewed, trackLinkCopied, trackNativeShare } from '../firebase/analytics';
import GameHeader from '../components/game/GameHeader';
import AnimatedPlayerList from '../components/game/AnimatedPlayerList';
import ScoreGraph from '../components/game/ScoreGraph';
import HistoryFeed from '../components/game/HistoryFeed';
import Toast from '../components/Toast';
import LanguageSelector from '../components/LanguageSelector';
import './GamePage.css';

export default function GameViewerPage() {
  const { t } = useTranslation();
  const { gameId } = useParams<{ gameId: string }>();
  const { game, sortedPlayers, loading, error } = useGameRealtime(gameId);
  const hasTrackedView = useRef(false);
  const { message: toastMessage, isVisible: toastVisible, showToast, hideToast } = useToast();

  const viewerUrl = gameId ? `${window.location.origin}/game/${gameId}` : '';
  const canShare = typeof navigator.share === 'function';

  // Track page view once when game loads
  useEffect(() => {
    if (game && gameId && !hasTrackedView.current) {
      trackGameViewed(gameId);
      hasTrackedView.current = true;
    }
  }, [game, gameId]);

  const handleQuickCopy = async () => {
    try {
      await navigator.clipboard.writeText(viewerUrl);
      trackLinkCopied('viewer');
      showToast(t('game.linkCopied'));
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleShare = async () => {
    if (canShare && game) {
      try {
        await navigator.share({
          title: game.name,
          text: t('game.followScores', { gameName: game.name }),
          url: viewerUrl,
        });
        trackNativeShare('viewer');
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Share failed:', err);
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="game-page">
        <div className="container">
          <div className="loading-state">
            <p>{t('game.loadingGame')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="game-page">
        <div className="container">
          <div className="error-state">
            <h2>{t('common.error')}</h2>
            <p>{error.message}</p>
            <Link to="/" className="back-link">{t('game.createNewGame')}</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="game-page">
        <div className="container">
          <div className="not-found-state">
            <h2>{t('game.gameNotFound')}</h2>
            <p>{t('game.gameNotFoundDescription')}</p>
            <Link to="/" className="back-link">{t('game.createNewGame')}</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="game-page">
      <div className="container">
        <GameHeader
          gameName={game.name}
          onQuickCopy={handleQuickCopy}
          onShare={handleShare}
          canShare={canShare}
        />
        <AnimatedPlayerList players={sortedPlayers} />
        <ScoreGraph
          players={sortedPlayers}
          history={game.history}
          sortOrder={game.sortOrder}
        />
        <HistoryFeed history={game.history} />
        <footer className="game-footer">
          <span className="viewer-indicator">{t('game.viewingLiveScores')}</span>
          <LanguageSelector />
        </footer>

        <Toast message={toastMessage} isVisible={toastVisible} onHide={hideToast} />
      </div>
    </div>
  );
}
