import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useGameRealtime } from '../hooks/useGameRealtime';
import { useToast } from '../hooks/useToast';
import { useDeviceId } from '../hooks/useDeviceId';
import { useSocialCooldowns } from '../hooks/useSocialCooldowns';
import { trackGameViewed, trackLinkCopied, trackNativeShare } from '../firebase/analytics';
import {
  subscribeToSocialActions,
  subscribeToReactions,
  sendSocialAction,
  addReaction,
  removeReaction,
  updatePlayerAvatar,
} from '../firebase/firestore';
import type { SocialAction, Reaction, SocialActionType, ReactionEmoji, Player } from '../firebase/types';
import GameHeader from '../components/game/GameHeader';
import AnimatedPlayerList from '../components/game/AnimatedPlayerList';
import ScoreGraph from '../components/game/ScoreGraph';
import HistoryFeed from '../components/game/HistoryFeed';
import AvatarPicker from '../components/game/AvatarPicker';
import PlayerActionMenu from '../components/game/PlayerActionMenu';
import Toast from '../components/Toast';
import LanguageSelector from '../components/LanguageSelector';
import { copyToClipboard } from '../utils/clipboard';
import './GamePage.css';

export default function GameViewerPage() {
  const { t } = useTranslation();
  const { gameId } = useParams<{ gameId: string }>();
  const { game, sortedPlayers, loading, error } = useGameRealtime(gameId);
  const hasTrackedView = useRef(false);
  const { message: toastMessage, isVisible: toastVisible, showToast, hideToast } = useToast();
  const deviceId = useDeviceId();
  const { canSendTo, getCooldownRemaining, startCooldown } = useSocialCooldowns();

  // Social state
  const [socialActions, setSocialActions] = useState<SocialAction[]>([]);
  const [reactions, setReactions] = useState<Map<string, Reaction[]>>(new Map());
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [actionMenuPlayer, setActionMenuPlayer] = useState<Player | null>(null);

  const viewerUrl = gameId ? `${window.location.origin}/game/${gameId}` : '';
  const canShare = typeof navigator.share === 'function';

  // Find claimed player for this device
  const claimedPlayer = game?.players.find((p) => p.ownerId === deviceId);

  // Track page view once when game loads
  useEffect(() => {
    if (game && gameId && !hasTrackedView.current) {
      trackGameViewed(gameId);
      hasTrackedView.current = true;
    }
  }, [game, gameId]);

  // Subscribe to social actions
  useEffect(() => {
    if (!gameId) return;
    const unsubscribe = subscribeToSocialActions(gameId, setSocialActions);
    return () => unsubscribe();
  }, [gameId]);

  // Subscribe to reactions
  useEffect(() => {
    if (!gameId) return;
    const unsubscribe = subscribeToReactions(gameId, setReactions);
    return () => unsubscribe();
  }, [gameId]);

  const handleQuickCopy = async () => {
    const success = await copyToClipboard(viewerUrl);
    if (success) {
      trackLinkCopied('viewer');
      showToast(t('game.linkCopied'));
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

  // Handle avatar selection
  const handleAvatarSelect = useCallback(async (avatar: string) => {
    if (!gameId || !claimedPlayer) return;
    try {
      await updatePlayerAvatar(gameId, claimedPlayer.id, deviceId, avatar);
      setShowAvatarPicker(false);
    } catch (err) {
      console.error('Failed to update avatar:', err);
    }
  }, [gameId, claimedPlayer, deviceId]);

  // Handle sending a social action
  const handleSendAction = useCallback(async (actionType: SocialActionType) => {
    if (!gameId || !claimedPlayer || !actionMenuPlayer) return;
    try {
      await sendSocialAction(gameId, claimedPlayer.id, actionMenuPlayer.id, actionType, deviceId);
      startCooldown(actionMenuPlayer.id);
      setActionMenuPlayer(null);
    } catch (err) {
      console.error('Failed to send action:', err);
      showToast(t('social.cooldown', { seconds: getCooldownRemaining(actionMenuPlayer.id) }));
    }
  }, [gameId, claimedPlayer, actionMenuPlayer, deviceId, startCooldown, showToast, t, getCooldownRemaining]);

  // Handle reactions
  const handleReact = useCallback(async (historyEntryId: string, emoji: ReactionEmoji | null) => {
    if (!gameId || !claimedPlayer) return;
    try {
      if (emoji) {
        await addReaction(gameId, claimedPlayer.id, historyEntryId, emoji, deviceId);
      } else {
        await removeReaction(gameId, claimedPlayer.id, historyEntryId, deviceId);
      }
    } catch (err) {
      console.error('Failed to react:', err);
    }
  }, [gameId, claimedPlayer, deviceId]);

  // Handle player tap (for social actions)
  const handlePlayerTap = useCallback((player: Player) => {
    if (!claimedPlayer) return;
    if (player.id === claimedPlayer.id) {
      // Tapped own player - show avatar picker
      setShowAvatarPicker(true);
    } else {
      // Tapped another player - show action menu
      setActionMenuPlayer(player);
    }
  }, [claimedPlayer]);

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
        <AnimatedPlayerList
          players={sortedPlayers}
          onPlayerTap={claimedPlayer ? handlePlayerTap : undefined}
          claimedPlayerId={claimedPlayer?.id}
        />
        <ScoreGraph
          players={sortedPlayers}
          history={game.history}
          sortOrder={game.sortOrder}
        />
        <HistoryFeed
          history={game.history}
          socialActions={socialActions}
          reactions={reactions}
          players={game.players}
          claimedPlayerId={claimedPlayer?.id}
          onReact={claimedPlayer ? handleReact : undefined}
        />
        <footer className="game-footer">
          <span className="viewer-indicator">
            {claimedPlayer ? (
              <>
                {claimedPlayer.avatar && <span>{claimedPlayer.avatar}</span>}
                {t('game.playingAs', { name: claimedPlayer.name })}
              </>
            ) : (
              t('game.viewingLiveScores')
            )}
          </span>
          <LanguageSelector />
        </footer>

        {/* Avatar picker for claimed player */}
        <AvatarPicker
          currentAvatar={claimedPlayer?.avatar}
          onSelect={handleAvatarSelect}
          isOpen={showAvatarPicker}
          onClose={() => setShowAvatarPicker(false)}
        />

        {/* Action menu for interacting with other players */}
        {actionMenuPlayer && (
          <PlayerActionMenu
            targetPlayer={actionMenuPlayer}
            onAction={handleSendAction}
            onClose={() => setActionMenuPlayer(null)}
            canSendTo={canSendTo}
            getCooldownRemaining={getCooldownRemaining}
          />
        )}

        <Toast message={toastMessage} isVisible={toastVisible} onHide={hideToast} />
      </div>
    </div>
  );
}
