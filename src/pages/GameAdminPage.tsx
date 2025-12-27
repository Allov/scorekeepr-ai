import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useGameRealtime } from '../hooks/useGameRealtime';
import { updatePlayerScore } from '../firebase/firestore';
import { getViewerUrl } from '../utils/urlGenerator';
import GameHeader from '../components/game/GameHeader';
import PlayerList from '../components/game/PlayerList';
import './GamePage.css';

export default function GameAdminPage() {
  const { gameId, adminToken } = useParams<{ gameId: string; adminToken: string }>();
  const {
    game,
    sortedPlayers,
    loading,
    error,
    pendingUpdates,
    applyOptimisticUpdate,
    rollbackUpdate,
  } = useGameRealtime(gameId);
  const [isValidAdmin, setIsValidAdmin] = useState<boolean | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Validate admin token
  useEffect(() => {
    if (game && adminToken) {
      setIsValidAdmin(game.adminToken === adminToken);
    }
  }, [game, adminToken]);

  const handleScoreUpdate = useCallback(async (playerId: string, newScore: number) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);

    // Apply optimistic update immediately - UI updates instantly
    applyOptimisticUpdate(playerId, newScore);

    // Send to server in the background (don't await)
    updatePlayerScore(gameId, adminToken, playerId, newScore).catch((err) => {
      // Rollback on error - UI reverts to server state
      rollbackUpdate(playerId);
      setUpdateError(err instanceof Error ? err.message : 'Failed to update score');
    });
  }, [gameId, adminToken, applyOptimisticUpdate, rollbackUpdate]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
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

  if (isValidAdmin === false) {
    return (
      <div className="game-page">
        <div className="container">
          <div className="error-state">
            <h2>Invalid Admin Link</h2>
            <p>You don't have permission to edit this game.</p>
            <Link to={`/game/${gameId}`} className="back-link">View as spectator</Link>
          </div>
        </div>
      </div>
    );
  }

  const viewerUrl = gameId ? getViewerUrl(gameId) : '';

  return (
    <div className="game-page">
      <div className="container">
        <GameHeader gameName={game.name} isAdmin />

        {updateError && (
          <div className="error-banner" style={{ marginBottom: '1rem' }}>
            {updateError}
          </div>
        )}

        <PlayerList
          players={sortedPlayers}
          isAdmin={true}
          onScoreUpdate={handleScoreUpdate}
          pendingPlayerIds={new Set(pendingUpdates.keys())}
        />

        <div className="share-section">
          <h3>Share with viewers</h3>
          <div className="share-url-row">
            <input
              type="text"
              value={viewerUrl}
              readOnly
              className="share-url-input"
            />
            <button
              className="share-copy-btn"
              onClick={() => copyToClipboard(viewerUrl)}
            >
              Copy
            </button>
          </div>
        </div>

        <footer className="admin-footer">
          <span className="admin-indicator">Admin mode</span>
          <span className="edit-hint">Tap any score to edit</span>
        </footer>
      </div>
    </div>
  );
}
