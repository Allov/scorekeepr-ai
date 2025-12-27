import { useMemo } from 'react';
import type { HistoryEntry } from '../../firebase/types';
import './HistoryFeed.css';

interface HistoryFeedProps {
  history: HistoryEntry[];
}

/**
 * Format a timestamp as relative time (e.g., "just now", "2m ago")
 */
function formatRelativeTime(timestamp: { toDate: () => Date }): string {
  const now = Date.now();
  const then = timestamp.toDate().getTime();
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  return 'earlier';
}

/**
 * Get an icon for the event based on the description content
 */
function getEventIcon(description: string): string {
  if (description.includes('rocketed') || description.includes('first')) return '🚀';
  if (description.includes('snatched') || description.includes('lead')) return '👑';
  if (description.includes('tie') || description.includes('tied')) return '🤝';
  if (description.includes('tumbled') || description.includes('last')) return '📉';
  if (description.includes('climbed')) return '🔥';
  if (description.includes('dropped')) return '⬇️';
  return '⚡';
}

export default function HistoryFeed({ history }: HistoryFeedProps) {
  // Filter to only notable events (ones with descriptions), most recent first
  const notableEvents = useMemo(() => {
    return history
      .filter((entry) => entry.description)
      .slice()
      .reverse()
      .slice(0, 10); // Show last 10 notable events
  }, [history]);

  if (notableEvents.length === 0) {
    return (
      <div className="history-feed history-feed-empty">
        <p>Notable events will appear here</p>
      </div>
    );
  }

  return (
    <div className="history-feed">
      <h3 className="history-feed-title">What's Happening</h3>
      <ul className="event-list">
        {notableEvents.map((event) => (
          <li key={event.id} className="event-item">
            <span className="event-icon">{getEventIcon(event.description!)}</span>
            <span className="event-text">{event.description}</span>
            <span className="event-time">{formatRelativeTime(event.timestamp)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
