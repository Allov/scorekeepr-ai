import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Player } from '../../firebase/types';
import TextInput from '../ui/TextInput';
import './ScoreAllModal.css';

type ScoreMode = '+' | '-' | '=';

interface ScoreAllModalProps {
  isOpen: boolean;
  players: Player[];
  onApply: (updates: Array<{ playerId: string; newScore: number }>) => void;
  onCancel: () => void;
}

export function ScoreAllModal({ isOpen, players, onApply, onCancel }: ScoreAllModalProps) {
  const { t } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [modes, setModes] = useState<Record<string, ScoreMode>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setInputs({});
      setModes({});
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Focus input when player changes
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [currentIndex, isOpen]);

  const currentPlayer = players[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === players.length - 1;

  const getNewScore = useCallback((player: Player): number => {
    const input = inputs[player.id] || '';
    const mode = modes[player.id] || '+';
    if (input.trim() === '') {
      return player.score;
    }
    const num = parseInt(input.trim(), 10);
    if (isNaN(num)) return player.score;

    switch (mode) {
      case '+': return player.score + num;
      case '-': return player.score - num;
      case '=': return num;
      default: return player.score;
    }
  }, [inputs, modes]);

  const isCurrentInputValid = useCallback((): boolean => {
    if (!currentPlayer) return true;
    const input = inputs[currentPlayer.id] || '';
    if (input.trim() === '') return true;
    return /^\d+$/.test(input.trim());
  }, [currentPlayer, inputs]);

  const handleInputChange = (value: string) => {
    if (!currentPlayer) return;
    // Only allow numeric input
    const cleaned = value.replace(/[^0-9]/g, '');
    setInputs((prev) => ({ ...prev, [currentPlayer.id]: cleaned }));
  };

  const handleModeClick = (mode: ScoreMode) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (!currentPlayer) return;
    setModes((prev) => ({ ...prev, [currentPlayer.id]: mode }));
    inputRef.current?.focus();
  };

  const currentMode = currentPlayer ? (modes[currentPlayer.id] || '+') : '+';

  const goToNext = () => {
    if (!isLast) {
      setCurrentIndex((i) => i + 1);
    }
  };

  const goToPrevious = () => {
    if (!isFirst) {
      setCurrentIndex((i) => i - 1);
    }
  };

  // Prevent buttons from stealing focus from the input
  const preventFocusLoss = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  const handleFinish = () => {
    const updates: Array<{ playerId: string; newScore: number }> = [];
    for (const player of players) {
      const newScore = getNewScore(player);
      if (newScore !== player.score) {
        updates.push({ playerId: player.id, newScore });
      }
    }
    onApply(updates);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isLast) {
        handleFinish();
      } else {
        goToNext();
      }
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  if (!isOpen || !currentPlayer) return null;

  const currentInput = inputs[currentPlayer.id] || '';
  const newScore = getNewScore(currentPlayer);
  const hasChange = newScore !== currentPlayer.score;
  const isValid = isCurrentInputValid();

  return (
    <div className="score-all-overlay" onClick={onCancel}>
      <div className="score-all-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="score-all-close"
          onClick={onCancel}
          aria-label={t('common.cancel')}
        >
          ×
        </button>

        <div className="score-all-player">
          <h2 className="score-all-name">{currentPlayer.name}</h2>
          <div className="score-all-progress">
            {currentIndex + 1} / {players.length}
          </div>
        </div>

        <div className="score-all-input-section">
          <TextInput
            ref={inputRef}
            type="text"
            inputMode="numeric"
            className={`score-all-input ${!isValid ? 'invalid' : ''}`}
            value={currentInput}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={String(currentPlayer.score)}
          />
          <div className={`score-all-preview ${hasChange && isValid ? 'changed' : ''} ${!isValid ? 'invalid' : ''}`}>
            {!isValid ? (
              t('scoreAll.invalid')
            ) : hasChange ? (
              `${currentPlayer.score} → ${newScore}`
            ) : (
              <span className="score-all-preview-placeholder">{currentPlayer.score}</span>
            )}
          </div>
        </div>

        <div className="score-all-actions">
          <div className="score-all-mode-buttons">
            <button
              type="button"
              className={`score-mode-btn ${currentMode === '+' ? 'active' : ''}`}
              onMouseDown={handleModeClick('+')}
              aria-label={t('scoreEditor.modeAdd')}
            >
              +
            </button>
            <button
              type="button"
              className={`score-mode-btn ${currentMode === '-' ? 'active' : ''}`}
              onMouseDown={handleModeClick('-')}
              aria-label={t('scoreEditor.modeSubtract')}
            >
              −
            </button>
            <button
              type="button"
              className={`score-mode-btn ${currentMode === '=' ? 'active' : ''}`}
              onMouseDown={handleModeClick('=')}
              aria-label={t('scoreEditor.modeSet')}
            >
              =
            </button>
          </div>

          <div className="score-all-nav">
            <button
              type="button"
              className="score-all-btn nav"
              onClick={goToPrevious}
              onMouseDown={preventFocusLoss}
              disabled={isFirst}
            >
              ‹
            </button>
            <button
              type="button"
              className={`score-all-btn nav ${isLast ? 'finish' : ''}`}
              onClick={isLast ? handleFinish : goToNext}
              onMouseDown={preventFocusLoss}
              disabled={!isValid}
            >
              {isLast ? '✓' : '›'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
