import { useState, useCallback, useEffect, useRef } from 'react';
import type { Player } from '../../firebase/types';
import { parseScoreInput, isValidScoreInput } from '../../utils/scoreParser';
import './ScoreAllModal.css';

interface ScoreAllModalProps {
  isOpen: boolean;
  players: Player[];
  onApply: (updates: Array<{ playerId: string; newScore: number }>) => void;
  onCancel: () => void;
}

export function ScoreAllModal({ isOpen, players, onApply, onCancel }: ScoreAllModalProps) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const firstInputRef = useRef<HTMLInputElement>(null);

  // Reset inputs when modal opens
  useEffect(() => {
    if (isOpen) {
      setInputs({});
      // Focus first input after modal opens
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const handleInputChange = useCallback((playerId: string, value: string) => {
    setInputs((prev) => ({ ...prev, [playerId]: value }));
  }, []);

  const getNewScore = useCallback((player: Player): number => {
    const input = inputs[player.id] || '';
    if (input.trim() === '') {
      return player.score; // No change
    }
    const parsed = parseScoreInput(input, player.score);
    return parsed !== null ? parsed : player.score;
  }, [inputs]);

  const isInputValid = useCallback((player: Player): boolean => {
    const input = inputs[player.id] || '';
    if (input.trim() === '') {
      return true; // Empty is valid (no change)
    }
    return isValidScoreInput(input);
  }, [inputs]);

  const handleApply = useCallback(() => {
    // Collect all updates (only players with actual changes)
    const updates: Array<{ playerId: string; newScore: number }> = [];

    for (const player of players) {
      const newScore = getNewScore(player);
      if (newScore !== player.score) {
        updates.push({ playerId: player.id, newScore });
      }
    }

    onApply(updates);
  }, [players, getNewScore, onApply]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // Move to next input or apply if last
      const nextInput = document.querySelector<HTMLInputElement>(
        `.score-all-row:nth-child(${index + 2}) .score-all-input`
      );
      if (nextInput) {
        nextInput.focus();
      } else {
        handleApply();
      }
    } else if (e.key === 'Escape') {
      onCancel();
    }
  }, [handleApply, onCancel]);

  // Check if any input is invalid
  const hasInvalidInput = players.some((player) => !isInputValid(player));

  // Check if there are any changes
  const hasChanges = players.some((player) => getNewScore(player) !== player.score);

  if (!isOpen) return null;

  return (
    <div className="score-all-overlay" onClick={onCancel}>
      <div className="score-all-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="score-all-title">Update All Scores</h2>

        <div className="score-all-list">
          {players.map((player, index) => {
            const input = inputs[player.id] || '';
            const newScore = getNewScore(player);
            const isValid = isInputValid(player);
            const hasChange = newScore !== player.score;

            return (
              <div key={player.id} className="score-all-row">
                <span className="score-all-name">{player.name}</span>
                <span className="score-all-current">{player.score}</span>
                <span className="score-all-arrow">→</span>
                <span className={`score-all-new ${hasChange ? 'changed' : ''} ${!isValid ? 'invalid' : ''}`}>
                  {isValid ? newScore : '?'}
                </span>
                <input
                  ref={index === 0 ? firstInputRef : undefined}
                  type="text"
                  inputMode="numeric"
                  className={`score-all-input ${!isValid ? 'invalid' : ''}`}
                  value={input}
                  onChange={(e) => handleInputChange(player.id, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  placeholder="0"
                />
              </div>
            );
          })}
        </div>

        <div className="score-all-actions">
          <button
            type="button"
            className="score-all-btn cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="score-all-btn apply"
            onClick={handleApply}
            disabled={hasInvalidInput || !hasChanges}
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
