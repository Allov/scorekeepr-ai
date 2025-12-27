import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { HistoryEntry } from '../../firebase/types';
import './HistoryFeed.css';

interface HistoryFeedProps {
  history: HistoryEntry[];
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

export default function HistoryFeed({ history }: HistoryFeedProps) {
  const { t } = useTranslation();
  const formatRelativeTime = useFormatRelativeTime();

  // Filter to only notable events (ones with descriptions), most recent first
  const notableEvents = useMemo(() => {
    return history
      .filter((entry) => entry.description || entry.descriptionKey)
      .slice()
      .reverse()
      .slice(0, 10); // Show last 10 notable events
  }, [history]);

  const getEventDescription = (event: HistoryEntry): string => {
    // New events have descriptionKey for i18n
    if (event.descriptionKey) {
      return t(`historyEvents.${event.descriptionKey}`, event.descriptionParams || {});
    }
    // Legacy events only have description
    return event.description || '';
  };

  if (notableEvents.length === 0) {
    return (
      <div className="history-feed history-feed-empty">
        <p>{t('historyFeed.emptyState')}</p>
      </div>
    );
  }

  return (
    <div className="history-feed">
      <h3 className="history-feed-title">{t('historyFeed.title')}</h3>
      <ul className="event-list">
        {notableEvents.map((event) => (
          <li key={event.id} className="event-item">
            <span className="event-icon">{getEventIcon(event.descriptionKey, event.description)}</span>
            <span className="event-text">{getEventDescription(event)}</span>
            <span className="event-time">{formatRelativeTime(event.timestamp)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
