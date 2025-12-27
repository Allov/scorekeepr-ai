import { useState, useEffect, useRef } from 'react';
import type { Player } from '../../firebase/types';
import ScoreEditor from './ScoreEditor';
import './PlayerCard.css';

interface PlayerCardProps {
  player: Player;
  rank: number;
  isAdmin: boolean;
  onScoreUpdate?: (playerId: string, newScore: number) => Promise<void>;
}

export default function PlayerCard({
  player,
  rank,
  isAdmin,
  onScoreUpdate,
}: PlayerCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const prevScoreRef = useRef(player.score);

  // Flash effect when score changes
  useEffect(() => {
    if (prevScoreRef.current !== player.score) {
      setHasFlash(true);
      const timer = setTimeout(() => setHasFlash(false), 600);
      prevScoreRef.current = player.score;
      return () => clearTimeout(timer);
    }
  }, [player.score]);

  const handleScoreClick = () => {
    if (isAdmin && !isUpdating) {
      setIsEditing(true);
    }
  };

  const handleScoreSubmit = async (newScore: number) => {
    if (onScoreUpdate && newScore !== player.score) {
      setIsUpdating(true);
      try {
        await onScoreUpdate(player.id, newScore);
      } finally {
        setIsUpdating(false);
      }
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
    <div className={`player-card ${hasFlash ? 'flash' : ''} ${isAdmin ? 'admin' : ''}`}>
      <div className="player-rank">
        {rankEmoji || <span className="rank-number">{rank}</span>}
      </div>

      <div className="player-name">{player.name}</div>

      <div
        className={`player-score ${isAdmin ? 'editable' : ''} ${isUpdating ? 'updating' : ''}`}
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
