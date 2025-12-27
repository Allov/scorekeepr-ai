import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Player } from '../../firebase/types';
import { parseScoreInput, isValidScoreInput } from '../../utils/scoreParser';
import TextInput from '../ui/TextInput';
import './ScoreAllModal.css';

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
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setInputs({});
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
    if (input.trim() === '') {
      return player.score;
    }
    const parsed = parseScoreInput(input, player.score);
    return parsed !== null ? parsed : player.score;
  }, [inputs]);

  const isCurrentInputValid = useCallback((): boolean => {
    if (!currentPlayer) return true;
    const input = inputs[currentPlayer.id] || '';
    if (input.trim() === '') return true;
    return isValidScoreInput(input);
  }, [currentPlayer, inputs]);

  const handleInputChange = (value: string) => {
    if (!currentPlayer) return;
    setInputs((prev) => ({ ...prev, [currentPlayer.id]: value }));
  };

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

  // Count total changes made
  const changesCount = players.filter((p) => getNewScore(p) !== p.score).length;

  return (
    <div className="score-all-overlay" onClick={onCancel}>
      <div className="score-all-modal" onClick={(e) => e.stopPropagation()}>
        <div className="score-all-progress">
          {currentIndex + 1} / {players.length}
        </div>

        <div className="score-all-player">
          <h2 className="score-all-name">{currentPlayer.name}</h2>
          <div className="score-all-current-score">{currentPlayer.score}</div>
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
            placeholder={t('scoreAll.inputPlaceholder')}
          />
          <div className={`score-all-preview ${hasChange ? 'changed' : ''} ${!isValid ? 'invalid' : ''}`}>
            {!isValid ? t('scoreAll.invalid') : `-> ${newScore}`}
          </div>
        </div>

        <div className="score-all-actions">
          <button
            type="button"
            className="score-all-btn cancel"
            onClick={onCancel}
          >
            {t('common.cancel')}
          </button>

          <div className="score-all-nav">
            <button
              type="button"
              className="score-all-btn nav"
              onClick={goToPrevious}
              onMouseDown={preventFocusLoss}
              disabled={isFirst}
            >
              {t('scoreAll.prev')}
            </button>
            {isLast ? (
              <button
                type="button"
                className="score-all-btn finish"
                onClick={handleFinish}
                onMouseDown={preventFocusLoss}
                disabled={!isValid}
              >
                {changesCount > 0 ? t('scoreAll.finishWithCount', { count: changesCount }) : t('scoreAll.finish')}
              </button>
            ) : (
              <button
                type="button"
                className="score-all-btn nav"
                onClick={goToNext}
                onMouseDown={preventFocusLoss}
                disabled={!isValid}
              >
                {t('scoreAll.next')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
