import type { Player } from '../../firebase/types';
import PlayerCard from './PlayerCard';
import './PlayerList.css';

interface PlayerListProps {
  players: Player[];
  isAdmin: boolean;
  onScoreUpdate?: (playerId: string, newScore: number) => Promise<void>;
}

export default function PlayerList({ players, isAdmin, onScoreUpdate }: PlayerListProps) {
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
        />
      ))}
    </div>
  );
}
