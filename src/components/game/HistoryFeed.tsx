import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { HistoryEntry, Reaction, ReactionEmoji, SocialAction, Player } from '../../firebase/types';
import { SOCIAL_ACTIONS } from '../../constants/socialActions';
import ReactionBubbles from './ReactionBubbles';
import ReactionPicker from './ReactionPicker';
import './HistoryFeed.css';

interface HistoryFeedProps {
  history: HistoryEntry[];
  socialActions?: SocialAction[];
  reactions?: Map<string, Reaction[]>;
  players?: Player[];
  claimedPlayerId?: string;
  onReact?: (historyEntryId: string, emoji: ReactionEmoji | null) => void;
}

/**
 * Hook to format a timestamp as relative time (e.g., "just now", "2m ago")
 */
function useFormatRelativeTime() {
  const { t } = useTranslation();

  return (timestamp: { toDate: () => Date }): string => {
    const now = Date.now();
    const then = timestamp.toDate().getTime();
    const diffMs = now - then;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);

    if (diffSec < 10) return t('relativeTime.justNow');
    if (diffSec < 60) return t('relativeTime.secondsAgo', { count: diffSec });
    if (diffMin < 60) return t('relativeTime.minutesAgo', { count: diffMin });
    if (diffHour < 24) return t('relativeTime.hoursAgo', { count: diffHour });
    return t('relativeTime.earlier');
  };
}

/**
 * Get an icon for the event based on the event type or description content
 */
function getEventIcon(eventType?: string, description?: string): string {
  // First check the descriptionKey (new events)
  if (eventType) {
    switch (eventType) {
      case 'lastToFirst':
        return '🚀';
      case 'snatchedLead':
      case 'takesLead':
        return '👑';
      case 'tieWithOne':
      case 'tieWithMany':
        return '🤝';
      case 'firstToLast':
      case 'slippedToLast':
        return '📉';
      case 'climbedSpots':
        return '🔥';
      case 'droppedSpots':
        return '⬇️';
    }
  }

  // Fallback: check the description content (legacy events)
  if (description) {
    if (description.includes('rocketed') || description.includes('first')) return '🚀';
    if (description.includes('snatched') || description.includes('lead')) return '👑';
    if (description.includes('tie') || description.includes('tied')) return '🤝';
    if (description.includes('tumbled') || description.includes('last')) return '📉';
    if (description.includes('climbed')) return '🔥';
    if (description.includes('dropped')) return '⬇️';
  }

  return '⚡';
}

export default function HistoryFeed({
  history,
  socialActions = [],
  reactions,
  players = [],
  claimedPlayerId,
  onReact,
}: HistoryFeedProps) {
  const { t } = useTranslation();
  const formatRelativeTime = useFormatRelativeTime();
  const [pickerEntryId, setPickerEntryId] = useState<string | null>(null);

  // Create a player lookup map
  const playerMap = useMemo(() => {
    return new Map(players.map((p) => [p.id, p]));
  }, [players]);

  // Filter to only notable events (ones with descriptions), most recent first
  const notableEvents = useMemo(() => {
    return history
      .filter((entry) => entry.description || entry.descriptionKey)
      .slice()
      .reverse()
      .slice(0, 10); // Show last 10 notable events
  }, [history]);

  // Convert social actions to display items
  const socialItems = useMemo(() => {
    return socialActions.slice(0, 5).map((action) => {
      const fromPlayer = playerMap.get(action.fromPlayerId);
      const toPlayer = playerMap.get(action.toPlayerId);
      const actionConfig = SOCIAL_ACTIONS[action.type];

      return {
        id: action.id,
        icon: actionConfig?.emoji || '👆',
        text: t(`social.${action.type}Action`, {
          from: fromPlayer?.avatar || fromPlayer?.name || '?',
          to: toPlayer?.avatar || toPlayer?.name || '?',
        }),
        timestamp: action.createdAt,
        isSocial: true,
      };
    });
  }, [socialActions, playerMap, t]);

  const getEventDescription = (event: HistoryEntry): string => {
    // New events have descriptionKey for i18n
    if (event.descriptionKey) {
      return t(`historyEvents.${event.descriptionKey}`, event.descriptionParams || {});
    }
    // Legacy events only have description
    return event.description || '';
  };

  const getMyReaction = (entryId: string): ReactionEmoji | undefined => {
    if (!claimedPlayerId || !reactions) return undefined;
    const entryReactions = reactions.get(entryId) || [];
    return entryReactions.find((r) => r.playerId === claimedPlayerId)?.emoji;
  };

  const handleReactionClick = (entryId: string) => {
    if (!onReact || !claimedPlayerId) return;
    setPickerEntryId(entryId);
  };

  const handleSelectReaction = (emoji: ReactionEmoji | null) => {
    if (pickerEntryId && onReact) {
      onReact(pickerEntryId, emoji);
    }
    setPickerEntryId(null);
  };

  if (notableEvents.length === 0 && socialItems.length === 0) {
    return (
      <div className="history-feed history-feed-empty">
        <p>{t('historyFeed.emptyState')}</p>
      </div>
    );
  }

  return (
    <div className="history-feed">
      <h3 className="history-feed-title">{t('historyFeed.title')}</h3>

      {/* Social actions section */}
      {socialItems.length > 0 && (
        <ul className="event-list social-actions-list">
          {socialItems.map((item) => (
            <li key={item.id} className="event-item social-action-item">
              <span className="event-icon">{item.icon}</span>
              <span className="event-text">{item.text}</span>
              <span className="event-time">{formatRelativeTime(item.timestamp)}</span>
            </li>
          ))}
        </ul>
      )}

      {/* History events section */}
      <ul className="event-list">
        {notableEvents.map((event) => {
          const entryReactions = reactions?.get(event.id) || [];
          const myReaction = getMyReaction(event.id);
          const canReact = !!claimedPlayerId && !!onReact;

          return (
            <li key={event.id} className="event-item">
              <div className="event-content">
                <span className="event-icon">{getEventIcon(event.descriptionKey, event.description)}</span>
                <span className="event-text">{getEventDescription(event)}</span>
                <span className="event-time">{formatRelativeTime(event.timestamp)}</span>
              </div>
              {(entryReactions.length > 0 || canReact) && (
                <ReactionBubbles
                  reactions={entryReactions}
                  myReaction={myReaction}
                  onReact={canReact ? () => handleReactionClick(event.id) : undefined}
                />
              )}
              {pickerEntryId === event.id && (
                <ReactionPicker
                  currentReaction={myReaction}
                  onSelect={handleSelectReaction}
                  onClose={() => setPickerEntryId(null)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
