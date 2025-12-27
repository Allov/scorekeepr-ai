import { useState, useRef } from 'react';
import type { FormEvent, KeyboardEvent, FocusEvent } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { scrollInputIntoView } from '../../utils/scrollIntoView';
import TextInput from '../ui/TextInput';
import './CreateGameForm.css';

interface CreateGameFormProps {
  onSubmit: (gameName: string, playerNames: string[]) => Promise<void>;
  isLoading: boolean;
  onSpamDetected?: () => void;
}

export default function CreateGameForm({ onSubmit, isLoading, onSpamDetected }: CreateGameFormProps) {
  const { t } = useTranslation();
  const [gameName, setGameName] = useState('');
  const [playerNames, setPlayerNames] = useState<string[]>(['', '']);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const addPlayerInputRef = useRef<HTMLInputElement>(null);
  const playerInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Honeypot check - if filled, it's likely a bot
    if (honeypot) {
      onSpamDetected?.();
      return;
    }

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
      // Focus back on input for quick consecutive additions
      addPlayerInputRef.current?.focus();
    }
  };

  const handleNewPlayerKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPlayer();
    }
  };

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    scrollInputIntoView(e.target);
  };

  const handlePlayerKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // Move to next player input, or add player input if at the end
      if (index < playerNames.length - 1) {
        playerInputRefs.current[index + 1]?.focus();
      } else if (canAddPlayer) {
        addPlayerInputRef.current?.focus();
      }
    }
  };

  const validPlayerCount = playerNames.filter((name) => name.trim() !== '').length;
  const canSubmit = gameName.trim() && validPlayerCount >= 2 && termsAccepted && !isLoading;
  const canAddPlayer = playerNames[0]?.trim() && playerNames[1]?.trim();

  return (
    <form className="create-game-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="gameName">{t('createGame.gameName')}</label>
        <TextInput
          id="gameName"
          type="text"
          value={gameName}
          onChange={setGameName}
          onFocus={handleFocus}
          placeholder={t('createGame.gameNamePlaceholder')}
          autoComplete="off"
          disabled={isLoading}
        />
      </div>

      {/* Honeypot field - hidden from users, visible to bots */}
      <div className="form-group honeypot-field" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          type="text"
          id="website"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="form-group">
        <label>{t('createGame.players', { count: validPlayerCount })}</label>
        <div className="player-list">
          {playerNames.map((name, index) => (
            <div key={index} className="player-input-row">
              <TextInput
                ref={(el) => { playerInputRefs.current[index] = el; }}
                type="text"
                value={name}
                onChange={(value) => updatePlayerName(index, value)}
                onFocus={handleFocus}
                onKeyDown={(e) => handlePlayerKeyDown(e, index)}
                placeholder={t('createGame.playerPlaceholder', { number: index + 1 })}
                autoComplete="off"
                disabled={isLoading}
              />
              {playerNames.length > 2 && (
                <button
                  type="button"
                  className="remove-player-btn"
                  onClick={() => removePlayer(index)}
                  disabled={isLoading}
                  aria-label={t('createGame.removePlayer', { number: index + 1 })}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="add-player-row">
          <TextInput
            ref={addPlayerInputRef}
            type="text"
            value={newPlayerName}
            onChange={setNewPlayerName}
            onFocus={handleFocus}
            onKeyDown={handleNewPlayerKeyDown}
            placeholder={t('createGame.addAnotherPlayer')}
            autoComplete="off"
            disabled={!canAddPlayer || isLoading}
          />
          <button
            type="button"
            className="add-player-btn"
            onClick={addPlayer}
            disabled={!canAddPlayer || !newPlayerName.trim() || isLoading}
          >
            {t('common.add')}
          </button>
        </div>
      </div>

      <div className="terms-group">
        <label className="terms-label">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            disabled={isLoading}
          />
          <span className="terms-text">
            <Trans
              i18nKey="createGame.termsLabel"
              components={{
                terms: <a href="/terms" target="_blank" rel="noopener noreferrer" />,
                privacy: <a href="/privacy" target="_blank" rel="noopener noreferrer" />
              }}
            />
          </span>
        </label>
      </div>

      <button
        type="submit"
        className="submit-btn"
        disabled={!canSubmit}
      >
        {isLoading ? t('createGame.creating') : t('createGame.createGame')}
      </button>

      {validPlayerCount < 2 && (
        <p className="form-hint">{t('createGame.minPlayersHint')}</p>
      )}
      {validPlayerCount >= 2 && !termsAccepted && (
        <p className="form-hint">{t('createGame.termsRequired')}</p>
      )}
    </form>
  );
}
