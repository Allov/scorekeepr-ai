import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { Player } from '../../firebase/types';
import SortablePlayerCard from './SortablePlayerCard';
import PlayerCard from './PlayerCard';
import './PlayerList.css';

interface SortablePlayerListProps {
  players: Player[];
  onScoreUpdate?: (playerId: string, newScore: number) => void;
  onNameUpdate?: (playerId: string, newName: string) => void;
  onRemove?: (playerId: string) => void;
  onReorder: (playerIds: string[]) => void;
  pendingPlayerIds?: Set<string>;
}

const TRASH_ZONE_ID = 'trash-zone';

function TrashDropZone({ isOver }: { isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: TRASH_ZONE_ID });

  return (
    <div
      ref={setNodeRef}
      className={`trash-drop-zone ${isOver ? 'over' : ''}`}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
      <span>Drop to remove</span>
    </div>
  );
}

export default function SortablePlayerList({
  players,
  onScoreUpdate,
  onNameUpdate,
  onRemove,
  onReorder,
  pendingPlayerIds,
}: SortablePlayerListProps) {
  const [localPlayers, setLocalPlayers] = useState(players);
  const [activePlayer, setActivePlayer] = useState<Player | null>(null);
  const [isOverTrash, setIsOverTrash] = useState(false);

  // Sync local state when server updates
  if (players !== localPlayers && !isDraggingCheck(localPlayers, players)) {
    setLocalPlayers(players);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const player = localPlayers.find((p) => p.id === event.active.id);
    setActivePlayer(player || null);
  };

  const handleDragOver = (event: { over: { id: string | number } | null }) => {
    setIsOverTrash(event.over?.id === TRASH_ZONE_ID);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActivePlayer(null);
    setIsOverTrash(false);

    // Check if dropped on trash zone
    if (over?.id === TRASH_ZONE_ID && onRemove) {
      onRemove(active.id as string);
      return;
    }

    if (over && active.id !== over.id) {
      const oldIndex = localPlayers.findIndex((p) => p.id === active.id);
      const newIndex = localPlayers.findIndex((p) => p.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const newOrder = arrayMove(localPlayers, oldIndex, newIndex);
        setLocalPlayers(newOrder);
        onReorder(newOrder.map((p) => p.id));
      }
    }
  };

  const handleDragCancel = () => {
    setActivePlayer(null);
    setIsOverTrash(false);
  };

  if (localPlayers.length === 0) {
    return (
      <div className="player-list-empty">
        <p>No players yet</p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext
        items={localPlayers.map((p) => p.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="player-list">
          {localPlayers.map((player, index) => (
            <SortablePlayerCard
              key={player.id}
              player={player}
              rank={index + 1}
              isAdmin={true}
              onScoreUpdate={onScoreUpdate}
              onNameUpdate={onNameUpdate}
              isPending={pendingPlayerIds?.has(player.id) ?? false}
            />
          ))}
        </div>
      </SortableContext>

      {activePlayer && onRemove && (
        <TrashDropZone isOver={isOverTrash} />
      )}

      <DragOverlay>
        {activePlayer ? (
          <div className="drag-overlay-card">
            <PlayerCard
              player={activePlayer}
              rank={0}
              isAdmin={true}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// Helper to detect if we're in the middle of a drag
function isDraggingCheck(local: Player[], server: Player[]): boolean {
  if (local.length !== server.length) return false;
  const localIds = local.map((p) => p.id).join(',');
  const serverIds = server.map((p) => p.id).join(',');
  return localIds !== serverIds;
}
