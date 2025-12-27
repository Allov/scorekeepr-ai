import { useState, useEffect, useRef } from 'react';
import type { Player } from '../../firebase/types';
import type { KeyboardEvent, FocusEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAnimatedValue } from '../../hooks/useAnimatedValue';
import { scrollInputIntoView } from '../../utils/scrollIntoView';
import TextInput from '../ui/TextInput';
import EditToolbar from './EditToolbar';
import './PlayerCard.css';

type ScoreMode = '+' | '-' | '=';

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
  const { t } = useTranslation();
  const [nameValue, setNameValue] = useState(player.name);
  const [scoreValue, setScoreValue] = useState('');
  const [scoreMode, setScoreMode] = useState<ScoreMode>('+');
  const [hasFlash, setHasFlash] = useState(false);
  const [focusedInput, setFocusedInput] = useState<'name' | 'score' | null>(null);
  const prevScoreRef = useRef(player.score);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const scoreInputRef = useRef<HTMLInputElement>(null);

  // Sync name from server
  useEffect(() => {
    setNameValue(player.name);
  }, [player.name]);

  // Reset score input when score changes from server
  useEffect(() => {
    if (focusedInput !== 'score') {
      setScoreValue('');
      setScoreMode('+');
    }
  }, [player.score, focusedInput]);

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

  const handleNameBlur = () => {
    setFocusedInput(null);
    const trimmed = nameValue.trim();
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

  const getPreviewScore = (): number | null => {
    const trimmed = scoreValue.trim();
    if (!trimmed) return null;
    const num = parseInt(trimmed, 10);
    if (isNaN(num)) return null;

    switch (scoreMode) {
      case '+': return player.score + num;
      case '-': return player.score - num;
      case '=': return num;
      default: return null;
    }
  };

  const handleScoreBlur = () => {
    setFocusedInput(null);
    const newScore = getPreviewScore();
    if (newScore !== null && newScore !== player.score && onScoreUpdate) {
      onScoreUpdate(player.id, newScore);
    }
    setScoreValue('');
    setScoreMode('+');
  };

  const handleScoreKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setScoreValue('');
      setScoreMode('+');
      e.currentTarget.blur();
    }
  };

  const handleScoreModeClick = (mode: ScoreMode) => (e: React.MouseEvent) => {
    e.preventDefault();
    setScoreMode(mode);
    scoreInputRef.current?.focus();
  };

  const handleNameFocus = (e: FocusEvent<HTMLInputElement>) => {
    setFocusedInput('name');
    scrollInputIntoView(e.target);
  };

  const handleScoreFocus = (e: FocusEvent<HTMLInputElement>) => {
    setFocusedInput('score');
    scrollInputIntoView(e.target);
  };

  const handleToolbarDone = () => {
    if (focusedInput === 'name') {
      nameInputRef.current?.blur();
    } else if (focusedInput === 'score') {
      scoreInputRef.current?.blur();
    }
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
        {player.avatar && <span className="player-avatar">{player.avatar}</span>}
        {isAdmin && onNameUpdate ? (
          <TextInput
            ref={nameInputRef}
            type="text"
            value={nameValue}
            onChange={setNameValue}
            onBlur={handleNameBlur}
            onKeyDown={handleNameKeyDown}
            onFocus={handleNameFocus}
            className="player-name-input"
            disabled={isPending}
          />
        ) : (
          <span className="player-name-text">{player.name}</span>
        )}
      </div>

      <div className={`player-score ${isPending ? 'syncing' : ''}`}>
        {isAdmin && onScoreUpdate ? (
          <TextInput
            ref={scoreInputRef}
            type="text"
            inputMode="numeric"
            value={scoreValue}
            onChange={(v) => setScoreValue(v.replace(/[^0-9]/g, ''))}
            onBlur={handleScoreBlur}
            onKeyDown={handleScoreKeyDown}
            onFocus={handleScoreFocus}
            placeholder={focusedInput === 'score' ? '' : String(player.score)}
            className={`player-score-input ${scoreColorClass}`}
            disabled={isPending}
          />
        ) : (
          <span className={`score-value ${scoreColorClass}`}>
            {animatedScore}
          </span>
        )}
      </div>

      {focusedInput === 'name' && nameValue.trim() !== player.name && (
        <EditToolbar onDone={handleToolbarDone} />
      )}

      {focusedInput === 'score' && (
        <EditToolbar
          onDone={handleToolbarDone}
          topContent={
            getPreviewScore() !== null && (
              <span className="score-toolbar-preview">
                {player.score} → {getPreviewScore()}
              </span>
            )
          }
          leftContent={
            <div className="score-mode-buttons">
              <button
                type="button"
                className={`score-mode-btn ${scoreMode === '+' ? 'active' : ''}`}
                onMouseDown={handleScoreModeClick('+')}
                aria-label={t('scoreEditor.modeAdd')}
              >
                +
              </button>
              <button
                type="button"
                className={`score-mode-btn ${scoreMode === '-' ? 'active' : ''}`}
                onMouseDown={handleScoreModeClick('-')}
                aria-label={t('scoreEditor.modeSubtract')}
              >
                −
              </button>
              <button
                type="button"
                className={`score-mode-btn ${scoreMode === '=' ? 'active' : ''}`}
                onMouseDown={handleScoreModeClick('=')}
                aria-label={t('scoreEditor.modeSet')}
              >
                =
              </button>
            </div>
          }
        />
      )}
    </div>
  );
}
