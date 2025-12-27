import type { Player } from '../../firebase/types';
import PlayerCard from './PlayerCard';
import './PlayerList.css';

interface PlayerListProps {
  players: Player[];
  isAdmin: boolean;
  onScoreUpdate?: (playerId: string, newScore: number) => void;
  pendingPlayerIds?: Set<string>;
}

export default function PlayerList({ players, isAdmin, onScoreUpdate, pendingPlayerIds }: PlayerListProps) {
  if (players.length === 0) {
    return (
      <div className="player-list-empty">
        <p>No players yet</p>
      </div>
    );
  }

  return (
    <div className="player-list">
      {players.map((player, index) => (
        <PlayerCard
          key={player.id}
          player={player}
          rank={index + 1}
          isAdmin={isAdmin}
          onScoreUpdate={onScoreUpdate}
          isPending={pendingPlayerIds?.has(player.id) ?? false}
        />
      ))}
    </div>
  );
}
