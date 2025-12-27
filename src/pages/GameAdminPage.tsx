import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useGameRealtime } from '../hooks/useGameRealtime';
import {
  updatePlayerScore,
  updatePlayerName,
  updateGameName,
  updateSortOrder,
  reorderPlayers,
  undoLastAction,
  resetAllScores,
  updateAllPlayerScores,
  addPlayer,
  removePlayer,
} from '../firebase/firestore';
import {
  trackGameAdminOpened,
  trackScoreUpdated,
  trackScoresReset,
  trackBulkScoreUpdate,
  trackUndoAction,
  trackPlayerAdded,
  trackPlayerRemoved,
  trackPlayerRenamed,
  trackPlayersReordered,
  trackSortOrderChanged,
  trackLinkCopied,
  trackNativeShare,
  trackGameRenamed,
} from '../firebase/analytics';
import ConfirmModal from '../components/game/ConfirmModal';
import { ScoreAllModal } from '../components/game/ScoreAllModal';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import type { SortOrder } from '../firebase/types';
import { getViewerUrl } from '../utils/urlGenerator';
import GameHeader from '../components/game/GameHeader';
import SortablePlayerList from '../components/game/SortablePlayerList';
import SortOrderSelector from '../components/game/SortOrderSelector';
import AddPlayerForm from '../components/game/AddPlayerForm';
import './GamePage.css';

export default function GameAdminPage() {
  const { gameId, adminToken } = useParams<{ gameId: string; adminToken: string }>();
  const {
    game,
    orderedPlayers,
    loading,
    error,
    pendingUpdates,
    applyOptimisticUpdate,
    rollbackUpdate,
  } = useGameRealtime(gameId);
  const [isValidAdmin, setIsValidAdmin] = useState<boolean | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showScoreAllModal, setShowScoreAllModal] = useState(false);
  const { message: toastMessage, isVisible: toastVisible, showToast, hideToast } = useToast();

  // Validate admin token and track page view
  useEffect(() => {
    if (game && adminToken) {
      const isValid = game.adminToken === adminToken;
      setIsValidAdmin(isValid);
      if (isValid && gameId) {
        trackGameAdminOpened(gameId);
      }
    }
  }, [game, adminToken, gameId]);

  const handleScoreUpdate = useCallback(async (playerId: string, newScore: number) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);

    // Calculate delta for analytics
    const player = orderedPlayers.find((p) => p.id === playerId);
    const oldScore = player?.score ?? 0;
    const delta = newScore - oldScore;

    // Apply optimistic update immediately - UI updates instantly
    applyOptimisticUpdate(playerId, newScore);
    trackScoreUpdated(delta);

    // Send to server in the background (don't await)
    updatePlayerScore(gameId, adminToken, playerId, newScore).catch((err) => {
      // Rollback on error - UI reverts to server state
      rollbackUpdate(playerId);
      setUpdateError(err instanceof Error ? err.message : 'Failed to update score');
    });
  }, [gameId, adminToken, applyOptimisticUpdate, rollbackUpdate, orderedPlayers]);

  const handleReorder = useCallback(async (playerIds: string[]) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    trackPlayersReordered();

    // Send reorder to server
    reorderPlayers(gameId, adminToken, playerIds).catch((err) => {
      setUpdateError(err instanceof Error ? err.message : 'Failed to reorder players');
    });
  }, [gameId, adminToken]);

  const handlePlayerNameUpdate = useCallback(async (playerId: string, newName: string) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    trackPlayerRenamed();

    updatePlayerName(gameId, adminToken, playerId, newName).catch((err) => {
      setUpdateError(err instanceof Error ? err.message : 'Failed to update player name');
    });
  }, [gameId, adminToken]);

  const handleGameNameUpdate = useCallback(async (newName: string) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    trackGameRenamed();

    updateGameName(gameId, adminToken, newName).catch((err) => {
      setUpdateError(err instanceof Error ? err.message : 'Failed to update game name');
    });
  }, [gameId, adminToken]);

  const handleSortOrderChange = useCallback(async (sortOrder: SortOrder) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    trackSortOrderChanged(sortOrder);

    updateSortOrder(gameId, adminToken, sortOrder).catch((err) => {
      setUpdateError(err instanceof Error ? err.message : 'Failed to update sort order');
    });
  }, [gameId, adminToken]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      trackLinkCopied('viewer');
      showToast('Link copied');
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      trackLinkCopied('viewer');
      showToast('Link copied');
    }
  };

  const handleNativeShare = async () => {
    if (!game || !gameId) return;

    const viewerUrl = getViewerUrl(gameId);

    try {
      await navigator.share({
        title: game.name,
        text: `Follow the scores for ${game.name}`,
        url: viewerUrl,
      });
      trackNativeShare('admin');
    } catch (err) {
      // User cancelled or share failed - ignore
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Share failed:', err);
      }
    }
  };

  const canShare = typeof navigator.share === 'function';

  const handleUndo = useCallback(async () => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);

    try {
      const undoneEntry = await undoLastAction(gameId, adminToken);
      if (!undoneEntry) {
        setUpdateError('Nothing to undo');
      } else {
        trackUndoAction();
        showToast('Action undone');
      }
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to undo');
    }
  }, [gameId, adminToken, showToast]);

  const canUndo = game?.history && game.history.length > 0;

  const handleReset = useCallback(async () => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    setShowResetConfirm(false);

    try {
      await resetAllScores(gameId, adminToken);
      trackScoresReset(orderedPlayers.length);
      showToast('Scores reset');
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to reset scores');
    }
  }, [gameId, adminToken, orderedPlayers.length, showToast]);

  const handleScoreAllApply = useCallback(async (updates: Array<{ playerId: string; newScore: number }>) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    setShowScoreAllModal(false);

    // Skip if no changes
    if (updates.length === 0) return;

    // Apply optimistic updates for each player
    for (const update of updates) {
      applyOptimisticUpdate(update.playerId, update.newScore);
    }

    // Send to server
    try {
      await updateAllPlayerScores(gameId, adminToken, updates);
      trackBulkScoreUpdate(updates.length);
    } catch (err) {
      // Rollback all updates on error
      for (const update of updates) {
        rollbackUpdate(update.playerId);
      }
      setUpdateError(err instanceof Error ? err.message : 'Failed to update scores');
    }
  }, [gameId, adminToken, applyOptimisticUpdate, rollbackUpdate]);

  const handleAddPlayer = useCallback(async (playerName: string) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);

    try {
      await addPlayer(gameId, adminToken, playerName);
      trackPlayerAdded();
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to add player');
    }
  }, [gameId, adminToken]);

  const handleRemovePlayer = useCallback(async (playerId: string) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);

    try {
      await removePlayer(gameId, adminToken, playerId);
      trackPlayerRemoved();
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to remove player');
    }
  }, [gameId, adminToken]);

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
        <GameHeader
          gameName={game.name}
          isAdmin
          onNameUpdate={handleGameNameUpdate}
          onQuickCopy={() => copyToClipboard(viewerUrl)}
          onShare={handleNativeShare}
          canShare={canShare}
          onUndo={handleUndo}
          canUndo={canUndo}
          onReset={() => setShowResetConfirm(true)}
        />

        {updateError && (
          <div className="error-banner" style={{ marginBottom: '1rem' }}>
            {updateError}
          </div>
        )}

        <SortOrderSelector
          value={game.sortOrder}
          onChange={handleSortOrderChange}
          onScoreAll={() => setShowScoreAllModal(true)}
        />

        <SortablePlayerList
          players={orderedPlayers}
          onScoreUpdate={handleScoreUpdate}
          onNameUpdate={handlePlayerNameUpdate}
          onRemove={handleRemovePlayer}
          onReorder={handleReorder}
          pendingPlayerIds={new Set(pendingUpdates.keys())}
        />

        <AddPlayerForm onAdd={handleAddPlayer} />

        <footer className="admin-footer">
          <span className="edit-hint">Drag to reorder or remove players</span>
        </footer>

        <ConfirmModal
          isOpen={showResetConfirm}
          title="Reset All Scores"
          message="Are you sure you want to reset all player scores to zero? This action can be undone."
          confirmLabel="Reset"
          cancelLabel="Cancel"
          onConfirm={handleReset}
          onCancel={() => setShowResetConfirm(false)}
          variant="danger"
        />

        <ScoreAllModal
          isOpen={showScoreAllModal}
          players={orderedPlayers}
          onApply={handleScoreAllApply}
          onCancel={() => setShowScoreAllModal(false)}
        />

        <Toast message={toastMessage} isVisible={toastVisible} onHide={hideToast} />
      </div>
    </div>
  );
}
