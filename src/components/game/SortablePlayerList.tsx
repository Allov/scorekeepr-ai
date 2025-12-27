import { useState } from 'react';
import {
  DndContext,
  pointerWithin,
  rectIntersection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  type CollisionDetection,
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
  onGenerateClaimLink?: (playerId: string) => void;
  pendingPlayerIds?: Set<string>;
}

const TRASH_ZONE_ID = 'trash-zone';
const CLAIM_ZONE_ID = 'claim-zone';

// Custom collision detection: use pointer position for drop zones, rect intersection for reordering
const customCollisionDetection: CollisionDetection = (args) => {
  // First check if pointer is within any drop zone
  const pointerCollisions = pointerWithin(args);
  const dropZoneCollision = pointerCollisions.find(
    (c) => c.id === TRASH_ZONE_ID || c.id === CLAIM_ZONE_ID
  );

  if (dropZoneCollision) {
    return [dropZoneCollision];
  }

  // Otherwise use rect intersection for reordering
  return rectIntersection(args);
};

function TrashDropZone({ isOver }: { isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: TRASH_ZONE_ID });

  return (
    <div
      ref={setNodeRef}
      className={`drop-zone trash-drop-zone ${isOver ? 'over' : ''}`}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
      <span>Remove</span>
    </div>
  );
}

function ClaimDropZone({ isOver }: { isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: CLAIM_ZONE_ID });

  return (
    <div
      ref={setNodeRef}
      className={`drop-zone claim-drop-zone ${isOver ? 'over' : ''}`}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
      </svg>
      <span>Claim link</span>
    </div>
  );
}

export default function SortablePlayerList({
  players,
  onScoreUpdate,
  onNameUpdate,
  onRemove,
  onReorder,
  onGenerateClaimLink,
  pendingPlayerIds,
}: SortablePlayerListProps) {
  const [localPlayers, setLocalPlayers] = useState(players);
  const [activePlayer, setActivePlayer] = useState<Player | null>(null);
  const [isOverTrash, setIsOverTrash] = useState(false);
  const [isOverClaim, setIsOverClaim] = useState(false);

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
    setIsOverClaim(event.over?.id === CLAIM_ZONE_ID);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActivePlayer(null);
    setIsOverTrash(false);
    setIsOverClaim(false);

    // Check if dropped on trash zone
    if (over?.id === TRASH_ZONE_ID && onRemove) {
      onRemove(active.id as string);
      return;
    }

    // Check if dropped on claim zone
    if (over?.id === CLAIM_ZONE_ID && onGenerateClaimLink) {
      onGenerateClaimLink(active.id as string);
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
    setIsOverClaim(false);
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
      collisionDetection={customCollisionDetection}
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

      {activePlayer && (onRemove || onGenerateClaimLink) && (
        <div className="drop-zones-container">
          {onGenerateClaimLink && <ClaimDropZone isOver={isOverClaim} />}
          {onRemove && <TrashDropZone isOver={isOverTrash} />}
        </div>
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
