import { useState, useEffect, useRef } from 'react';
import type { Player } from '../../firebase/types';
import ScoreEditor from './ScoreEditor';
import './PlayerCard.css';

interface PlayerCardProps {
  player: Player;
  rank: number;
  isAdmin: boolean;
  onScoreUpdate?: (playerId: string, newScore: number) => void;
  isPending?: boolean;
}

export default function PlayerCard({
  player,
  rank,
  isAdmin,
  onScoreUpdate,
  isPending = false,
}: PlayerCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const prevScoreRef = useRef(player.score);

  // Flash effect when score changes (but not during pending state)
  useEffect(() => {
    if (prevScoreRef.current !== player.score && !isPending) {
      setHasFlash(true);
      const timer = setTimeout(() => setHasFlash(false), 600);
      prevScoreRef.current = player.score;
      return () => clearTimeout(timer);
    }
    prevScoreRef.current = player.score;
  }, [player.score, isPending]);

  const handleScoreClick = () => {
    if (isAdmin && !isPending) {
      setIsEditing(true);
    }
  };

  const handleScoreSubmit = (newScore: number) => {
    if (onScoreUpdate && newScore !== player.score) {
      // Optimistic update - fires immediately, no await needed
      onScoreUpdate(player.id, newScore);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return null;
    }
  };

  const rankEmoji = getRankEmoji(rank);

  return (
    <div className={`player-card ${hasFlash ? 'flash' : ''} ${isAdmin ? 'admin' : ''} ${isPending ? 'pending' : ''}`}>
      {!isAdmin && (
        <div className="player-rank">
          {rankEmoji || <span className="rank-number">{rank}</span>}
        </div>
      )}

      <div className="player-name">{player.name}</div>

      <div
        className={`player-score ${isAdmin ? 'editable' : ''} ${isPending ? 'syncing' : ''}`}
        onClick={handleScoreClick}
      >
        {isEditing ? (
          <ScoreEditor
            currentScore={player.score}
            onSubmit={handleScoreSubmit}
            onCancel={handleCancel}
          />
        ) : (
          <span className="score-value">{player.score}</span>
        )}
      </div>
    </div>
  );
}
