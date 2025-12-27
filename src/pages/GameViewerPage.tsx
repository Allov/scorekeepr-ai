import { useParams, Link } from 'react-router-dom';
import { useGameRealtime } from '../hooks/useGameRealtime';
import GameHeader from '../components/game/GameHeader';
import AnimatedPlayerList from '../components/game/AnimatedPlayerList';
import ScoreGraph from '../components/game/ScoreGraph';
import HistoryFeed from '../components/game/HistoryFeed';
import './GamePage.css';

export default function GameViewerPage() {
  const { gameId } = useParams<{ gameId: string }>();
  const { game, sortedPlayers, loading, error } = useGameRealtime(gameId);

  const viewerUrl = gameId ? `${window.location.origin}/game/${gameId}` : '';
  const canShare = typeof navigator.share === 'function';

  const handleQuickCopy = async () => {
    try {
      await navigator.clipboard.writeText(viewerUrl);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleShare = async () => {
    if (canShare && game) {
      try {
        await navigator.share({
          title: game.name,
          text: `Follow the scores for ${game.name}`,
          url: viewerUrl,
        });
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
            <p>Loading game...</p>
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
            <h2>Error</h2>
            <p>{error.message}</p>
            <Link to="/" className="back-link">Create a new game</Link>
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
            <h2>Game Not Found</h2>
            <p>This game may have expired or doesn't exist.</p>
            <Link to="/" className="back-link">Create a new game</Link>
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
          <span className="viewer-indicator">Viewing live scores</span>
        </footer>
      </div>
    </div>
  );
}
