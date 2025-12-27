import { useState, useEffect, useRef } from 'react';
import type { Player } from '../../firebase/types';
import { useAnimatedValue } from '../../hooks/useAnimatedValue';
import ScoreEditor from './ScoreEditor';
import InlineTextEditor from './InlineTextEditor';
import './PlayerCard.css';

interface PlayerCardProps {
  player: Player;
  rank: number;
  isAdmin: boolean;
  onScoreUpdate?: (playerId: string, newScore: number) => void;
  onNameUpdate?: (playerId: string, newName: string) => void;
  isPending?: boolean;
}

export default function PlayerCard({
  player,
  rank,
  isAdmin,
  onScoreUpdate,
  onNameUpdate,
  isPending = false,
}: PlayerCardProps) {
  const [isEditingScore, setIsEditingScore] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const prevScoreRef = useRef(player.score);

  // Animate score counting for viewers (non-admin)
  const animatedScore = useAnimatedValue(player.score, {
    duration: 400,
    enabled: !isAdmin && !isPending,
  });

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
      setIsEditingScore(true);
    }
  };

  const handleScoreSubmit = (newScore: number) => {
    if (onScoreUpdate && newScore !== player.score) {
      onScoreUpdate(player.id, newScore);
    }
    setIsEditingScore(false);
  };

  const handleScoreCancel = () => {
    setIsEditingScore(false);
  };

  const handleNameClick = () => {
    if (isAdmin && onNameUpdate && !isPending) {
      setIsEditingName(true);
    }
  };

  const handleNameSubmit = (newName: string) => {
    if (onNameUpdate && newName !== player.name) {
      onNameUpdate(player.id, newName);
    }
    setIsEditingName(false);
  };

  const handleNameCancel = () => {
    setIsEditingName(false);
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

      <div
        className={`player-name ${isAdmin && onNameUpdate ? 'editable' : ''}`}
        onClick={handleNameClick}
      >
        {isEditingName ? (
          <InlineTextEditor
            value={player.name}
            onSubmit={handleNameSubmit}
            onCancel={handleNameCancel}
            placeholder="Player name"
            className="player-name-editor"
          />
        ) : (
          player.name
        )}
      </div>

      <div
        className={`player-score ${isAdmin ? 'editable' : ''} ${isPending ? 'syncing' : ''}`}
        onClick={handleScoreClick}
      >
        {isEditingScore ? (
          <ScoreEditor
            currentScore={player.score}
            onSubmit={handleScoreSubmit}
            onCancel={handleScoreCancel}
          />
        ) : (
          <span className={`score-value ${player.score > 0 ? 'positive' : player.score < 0 ? 'negative' : ''}`}>
            {isAdmin ? player.score : animatedScore}
          </span>
        )}
      </div>
    </div>
  );
}
