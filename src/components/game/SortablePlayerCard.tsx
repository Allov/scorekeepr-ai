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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`sortable-player-card ${isDragging ? 'dragging' : ''}`}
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
      </div>
    </div>
  );
}
