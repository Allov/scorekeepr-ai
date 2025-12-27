import type { Reaction, ReactionEmoji } from '../../firebase/types';
import './ReactionBubbles.css';

interface ReactionBubblesProps {
  reactions: Reaction[];
  onReact?: () => void;
  myReaction?: ReactionEmoji;
}

export default function ReactionBubbles({
  reactions,
  onReact,
  myReaction,
}: ReactionBubblesProps) {
  // Group reactions by emoji and count
  const reactionCounts = reactions.reduce<Record<string, number>>((acc, reaction) => {
    acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
    return acc;
  }, {});

  const sortedEmojis = Object.entries(reactionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5); // Show max 5 different emojis

  if (sortedEmojis.length === 0 && !onReact) {
    return null;
  }

  return (
    <div className="reaction-bubbles">
      {sortedEmojis.map(([emoji, count]) => (
        <span
          key={emoji}
          className={`reaction-bubble ${myReaction === emoji ? 'mine' : ''}`}
        >
          <span className="reaction-bubble-emoji">{emoji}</span>
          {count > 1 && <span className="reaction-bubble-count">{count}</span>}
        </span>
      ))}
      {onReact && (
        <button
          type="button"
          className="reaction-add-button"
          onClick={onReact}
          aria-label="Add reaction"
        >
          {myReaction ? myReaction : '+'}
        </button>
      )}
    </div>
  );
}
