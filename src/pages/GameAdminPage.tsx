import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
  createClaimToken,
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
import LanguageSelector from '../components/LanguageSelector';
import { useToast } from '../hooks/useToast';
import type { SortOrder } from '../firebase/types';
import { getViewerUrl } from '../utils/urlGenerator';
import { copyToClipboard as copyTextToClipboard } from '../utils/clipboard';
import GameHeader from '../components/game/GameHeader';
import SortablePlayerList from '../components/game/SortablePlayerList';
import SortOrderSelector from '../components/game/SortOrderSelector';
import AddPlayerForm from '../components/game/AddPlayerForm';
import './GamePage.css';

export default function GameAdminPage() {
  const { t } = useTranslation();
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

  const handleCopyToClipboard = async (text: string) => {
    const success = await copyTextToClipboard(text);
    if (success) {
      trackLinkCopied('viewer');
      showToast(t('game.linkCopied'));
    }
  };

  const handleNativeShare = async () => {
    if (!game || !gameId) return;

    const viewerUrl = getViewerUrl(gameId);

    try {
      await navigator.share({
        title: game.name,
        text: t('game.followScores', { gameName: game.name }),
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
        setUpdateError(t('game.nothingToUndo'));
      } else {
        trackUndoAction();
        showToast(t('game.actionUndone'));
      }
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to undo');
    }
  }, [gameId, adminToken, showToast, t]);

  const canUndo = game?.history && game.history.length > 0;

  const handleReset = useCallback(async () => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);
    setShowResetConfirm(false);

    try {
      await resetAllScores(gameId, adminToken);
      trackScoresReset(orderedPlayers.length);
      showToast(t('game.scoresReset'));
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to reset scores');
    }
  }, [gameId, adminToken, orderedPlayers.length, showToast, t]);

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

  const handleGenerateClaimLink = useCallback(async (playerId: string) => {
    if (!gameId || !adminToken) return;

    setUpdateError(null);

    try {
      const token = await createClaimToken(gameId, adminToken, playerId);
      const claimUrl = `${window.location.origin}/claim/${token.id}`;
      const success = await copyTextToClipboard(claimUrl);
      if (success) {
        showToast(t('claim.linkCopied'));
      } else {
        setUpdateError('Failed to copy link to clipboard');
      }
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to create claim link');
    }
  }, [gameId, adminToken, showToast, t]);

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

  if (isValidAdmin === false) {
    return (
      <div className="game-page">
        <div className="container">
          <div className="error-state">
            <h2>{t('game.invalidAdminLink')}</h2>
            <p>{t('game.invalidAdminDescription')}</p>
            <Link to={`/game/${gameId}`} className="back-link">{t('game.viewAsSpectator')}</Link>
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
          onQuickCopy={() => handleCopyToClipboard(viewerUrl)}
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
          onGenerateClaimLink={handleGenerateClaimLink}
          pendingPlayerIds={new Set(pendingUpdates.keys())}
        />

        <AddPlayerForm onAdd={handleAddPlayer} />

        <footer className="admin-footer">
          <span className="edit-hint">{t('game.dragHint')}</span>
          <LanguageSelector />
        </footer>

        <ConfirmModal
          isOpen={showResetConfirm}
          title={t('confirmModal.resetAllScores')}
          message={t('confirmModal.resetConfirmMessage')}
          confirmLabel={t('common.reset')}
          cancelLabel={t('common.cancel')}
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
