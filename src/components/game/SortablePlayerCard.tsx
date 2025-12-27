import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Player } from '../../firebase/types';
import PlayerCard from './PlayerCard';
import './SortablePlayerCard.css';

interface SortablePlayerCardProps {
  player: Player;
  rank: number;
  isAdmin: boolean;
  onScoreUpdate?: (playerId: string, newScore: number) => void;
  onNameUpdate?: (playerId: string, newName: string) => void;
  isPending?: boolean;
}

export default function SortablePlayerCard({
  player,
  rank,
  isAdmin,
  onScoreUpdate,
  onNameUpdate,
  isPending = false,
}: SortablePlayerCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: player.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isClaimed = !!player.ownerId;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`sortable-player-card ${isDragging ? 'dragging' : ''} ${isClaimed ? 'claimed' : ''}`}
    >
      <div className="drag-handle" {...attributes} {...listeners}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <circle cx="5" cy="4" r="1.5" />
          <circle cx="11" cy="4" r="1.5" />
          <circle cx="5" cy="8" r="1.5" />
          <circle cx="11" cy="8" r="1.5" />
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="11" cy="12" r="1.5" />
        </svg>
      </div>
      <div className="sortable-card-content">
        <PlayerCard
          player={player}
          rank={rank}
          isAdmin={isAdmin}
          onScoreUpdate={onScoreUpdate}
          onNameUpdate={onNameUpdate}
          isPending={isPending}
        />
        {isClaimed && (
          <div className="claimed-badge" title="Player claimed">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
