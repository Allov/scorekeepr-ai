import { useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import './CreateGameForm.css';

interface CreateGameFormProps {
  onSubmit: (gameName: string, playerNames: string[]) => Promise<void>;
  isLoading: boolean;
}

export default function CreateGameForm({ onSubmit, isLoading }: CreateGameFormProps) {
  const [gameName, setGameName] = useState('');
  const [playerNames, setPlayerNames] = useState<string[]>(['', '']);
  const [newPlayerName, setNewPlayerName] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validPlayers = playerNames.filter((name) => name.trim() !== '');
    if (gameName.trim() && validPlayers.length >= 2) {
      await onSubmit(gameName.trim(), validPlayers.map((n) => n.trim()));
    }
  };

  const updatePlayerName = (index: number, value: string) => {
    const updated = [...playerNames];
    updated[index] = value;
    setPlayerNames(updated);
  };

  const removePlayer = (index: number) => {
    if (playerNames.length > 2) {
      setPlayerNames(playerNames.filter((_, i) => i !== index));
    }
  };

  const addPlayer = () => {
    if (newPlayerName.trim()) {
      setPlayerNames([...playerNames, newPlayerName.trim()]);
      setNewPlayerName('');
    }
  };

  const handleNewPlayerKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPlayer();
    }
  };

  const validPlayerCount = playerNames.filter((name) => name.trim() !== '').length;
  const canSubmit = gameName.trim() && validPlayerCount >= 2 && !isLoading;

  return (
    <form className="create-game-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="gameName">Game Name</label>
        <input
          id="gameName"
          type="text"
          value={gameName}
          onChange={(e) => setGameName(e.target.value)}
          placeholder="e.g., Friday Night Dutch"
          autoComplete="off"
          disabled={isLoading}
        />
      </div>

      <div className="form-group">
        <label>Players ({validPlayerCount})</label>
        <div className="player-list">
          {playerNames.map((name, index) => (
            <div key={index} className="player-input-row">
              <input
                type="text"
                value={name}
                onChange={(e) => updatePlayerName(index, e.target.value)}
                placeholder={`Player ${index + 1}`}
                autoComplete="off"
                disabled={isLoading}
              />
              {playerNames.length > 2 && (
                <button
                  type="button"
                  className="remove-player-btn"
                  onClick={() => removePlayer(index)}
                  disabled={isLoading}
                  aria-label={`Remove player ${index + 1}`}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="add-player-row">
          <input
            type="text"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            onKeyDown={handleNewPlayerKeyDown}
            placeholder="Add another player..."
            autoComplete="off"
            disabled={isLoading}
          />
          <button
            type="button"
            className="add-player-btn"
            onClick={addPlayer}
            disabled={!newPlayerName.trim() || isLoading}
          >
            Add
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="submit-btn"
        disabled={!canSubmit}
      >
        {isLoading ? 'Creating...' : 'Create Game'}
      </button>

      {validPlayerCount < 2 && (
        <p className="form-hint">Add at least 2 players to start</p>
      )}
    </form>
  );
}
