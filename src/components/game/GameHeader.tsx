import { useState, useEffect } from 'react';
import type { KeyboardEvent, FocusEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { scrollInputIntoView } from '../../utils/scrollIntoView';
import TextInput from '../ui/TextInput';
import './GameHeader.css';

interface GameHeaderProps {
  gameName: string;
  isAdmin?: boolean;
  onNameUpdate?: (newName: string) => void;
  onQuickCopy?: () => void;
  onShare?: () => void;
  canShare?: boolean;
  onUndo?: () => void;
  canUndo?: boolean;
  onReset?: () => void;
}

export default function GameHeader({
  gameName,
  isAdmin,
  onNameUpdate,
  onQuickCopy,
  onShare,
  canShare,
  onUndo,
  canUndo,
  onReset,
}: GameHeaderProps) {
  const { t } = useTranslation();
  const [nameValue, setNameValue] = useState(gameName);

  useEffect(() => {
    setNameValue(gameName);
  }, [gameName]);

  const handleNameBlur = (e: FocusEvent<HTMLInputElement>) => {
    const trimmed = e.target.value.trim();
    if (trimmed && trimmed !== gameName && onNameUpdate) {
      onNameUpdate(trimmed);
    } else {
      setNameValue(gameName);
    }
  };

  const handleNameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setNameValue(gameName);
      e.currentTarget.blur();
    }
  };

  const handleNameFocus = (e: FocusEvent<HTMLInputElement>) => {
    scrollInputIntoView(e.target);
  };

  return (
    <header className="game-header">
      <div className="game-header-content">
        {isAdmin && onNameUpdate ? (
          <TextInput
            type="text"
            value={nameValue}
            onChange={setNameValue}
            onBlur={handleNameBlur}
            onKeyDown={handleNameKeyDown}
            onFocus={handleNameFocus}
            className="game-name-input"
            placeholder={t('gameHeader.gameNamePlaceholder')}
          />
        ) : (
          <h1 className="game-name">{gameName}</h1>
        )}
      </div>
      {(isAdmin || onQuickCopy || (canShare && onShare)) && (
        <div className="header-actions">
          {isAdmin && onUndo && (
            <button
              type="button"
              className={`header-action-btn ${!canUndo ? 'disabled' : ''}`}
              onClick={onUndo}
              disabled={!canUndo}
              title={t('gameHeader.undoLastAction')}
              aria-label={t('gameHeader.undoLastAction')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7v6h6"></path>
                <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6.36 2.64L3 13"></path>
              </svg>
            </button>
          )}
          {onQuickCopy && (
            <button
              type="button"
              className="header-action-btn"
              onClick={onQuickCopy}
              title={t('gameHeader.copyViewerLink')}
              aria-label={t('gameHeader.copyViewerLink')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
            </button>
          )}
          {canShare && onShare && (
            <button
              type="button"
              className="header-action-btn"
              onClick={onShare}
              title={t('common.share')}
              aria-label={t('common.share')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3"></circle>
                <circle cx="6" cy="12" r="3"></circle>
                <circle cx="18" cy="19" r="3"></circle>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
              </svg>
            </button>
          )}
          {isAdmin && onReset && (
            <button
              type="button"
              className="header-action-btn"
              onClick={onReset}
              title={t('gameHeader.resetAllScores')}
              aria-label={t('gameHeader.resetAllScores')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                <path d="M3 3v5h5"></path>
              </svg>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
