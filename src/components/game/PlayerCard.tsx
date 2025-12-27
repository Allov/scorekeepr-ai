import { useState, useEffect, useRef } from 'react';
import type { Player } from '../../firebase/types';
import type { KeyboardEvent, FocusEvent } from 'react';
import { useAnimatedValue } from '../../hooks/useAnimatedValue';
import { parseScoreInput, isValidScoreInput } from '../../utils/scoreParser';
import { scrollInputIntoView } from '../../utils/scrollIntoView';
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
  const [nameValue, setNameValue] = useState(player.name);
  const [scoreValue, setScoreValue] = useState(String(player.score));
  const [hasFlash, setHasFlash] = useState(false);
  const prevScoreRef = useRef(player.score);

  // Sync name from server
  useEffect(() => {
    setNameValue(player.name);
  }, [player.name]);

  // Sync score from server (only when not focused)
  useEffect(() => {
    setScoreValue(String(player.score));
  }, [player.score]);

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

  const handleNameBlur = (e: FocusEvent<HTMLInputElement>) => {
    const trimmed = e.target.value.trim();
    if (trimmed && trimmed !== player.name && onNameUpdate) {
      onNameUpdate(player.id, trimmed);
    } else {
      setNameValue(player.name);
    }
  };

  const handleNameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setNameValue(player.name);
      e.currentTarget.blur();
    }
  };

  const handleScoreBlur = (e: FocusEvent<HTMLInputElement>) => {
    const value = e.target.value.trim();
    if (value && isValidScoreInput(value)) {
      const newScore = parseScoreInput(value, player.score);
      if (newScore !== null && newScore !== player.score && onScoreUpdate) {
        onScoreUpdate(player.id, newScore);
      }
    }
    setScoreValue(String(player.score));
  };

  const handleScoreKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setScoreValue(String(player.score));
      e.currentTarget.blur();
    }
  };

  const handleNameFocus = (e: FocusEvent<HTMLInputElement>) => {
    scrollInputIntoView(e.target);
  };

  const handleScoreFocus = (e: FocusEvent<HTMLInputElement>) => {
    e.target.select();
    scrollInputIntoView(e.target);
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
  const scoreColorClass = player.score > 0 ? 'positive' : player.score < 0 ? 'negative' : '';

  return (
    <div className={`player-card ${hasFlash ? 'flash' : ''} ${isAdmin ? 'admin' : ''} ${isPending ? 'pending' : ''}`}>
      {!isAdmin && (
        <div className="player-rank">
          {rankEmoji || <span className="rank-number">{rank}</span>}
        </div>
      )}

      <div className="player-name">
        {isAdmin && onNameUpdate ? (
          <input
            type="text"
            value={nameValue}
            onChange={(e) => setNameValue(e.target.value)}
            onBlur={handleNameBlur}
            onKeyDown={handleNameKeyDown}
            onFocus={handleNameFocus}
            className="player-name-input"
            disabled={isPending}
          />
        ) : (
          player.name
        )}
      </div>

      <div className={`player-score ${isPending ? 'syncing' : ''}`}>
        {isAdmin && onScoreUpdate ? (
          <input
            type="text"
            inputMode="numeric"
            value={scoreValue}
            onChange={(e) => setScoreValue(e.target.value)}
            onBlur={handleScoreBlur}
            onKeyDown={handleScoreKeyDown}
            onFocus={handleScoreFocus}
            className={`player-score-input ${scoreColorClass}`}
            disabled={isPending}
          />
        ) : (
          <span className={`score-value ${scoreColorClass}`}>
            {animatedScore}
          </span>
        )}
      </div>
    </div>
  );
}
