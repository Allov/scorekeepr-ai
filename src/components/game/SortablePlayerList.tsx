import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { Player } from '../../firebase/types';
import SortablePlayerCard from './SortablePlayerCard';
import './PlayerList.css';

interface SortablePlayerListProps {
  players: Player[];
  onScoreUpdate?: (playerId: string, newScore: number) => void;
  onNameUpdate?: (playerId: string, newName: string) => void;
  onReorder: (playerIds: string[]) => void;
  pendingPlayerIds?: Set<string>;
}

export default function SortablePlayerList({
  players,
  onScoreUpdate,
  onNameUpdate,
  onReorder,
  pendingPlayerIds,
}: SortablePlayerListProps) {
  const [localPlayers, setLocalPlayers] = useState(players);

  // Sync local state when server updates
  if (players !== localPlayers && !isDragging(localPlayers, players)) {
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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = localPlayers.findIndex((p) => p.id === active.id);
      const newIndex = localPlayers.findIndex((p) => p.id === over.id);

      const newOrder = arrayMove(localPlayers, oldIndex, newIndex);
      setLocalPlayers(newOrder);
      onReorder(newOrder.map((p) => p.id));
    }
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
      onDragEnd={handleDragEnd}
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
    </DndContext>
  );
}

// Helper to detect if we're in the middle of a drag
function isDragging(local: Player[], server: Player[]): boolean {
  if (local.length !== server.length) return false;
  const localIds = local.map((p) => p.id).join(',');
  const serverIds = server.map((p) => p.id).join(',');
  return localIds !== serverIds;
}
