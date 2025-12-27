import { useState, useRef, useEffect } from 'react';
import type { KeyboardEvent, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { parseScoreInput, isValidScoreInput, getScorePreview } from '../../utils/scoreParser';
import './ScoreEditor.css';

type ScoreMode = '+' | '-' | '=';

interface ScoreEditorProps {
  currentScore: number;
  onSubmit: (newScore: number) => void;
  onCancel: () => void;
}

export default function ScoreEditor({ currentScore, onSubmit, onCancel }: ScoreEditorProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<ScoreMode>('+');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus and select on mount
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  const getFullValue = () => {
    const trimmed = value.trim();
    if (!trimmed) return '';
    // Combine mode with numeric value
    if (mode === '=') return trimmed;
    return mode + trimmed;
  };

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();

    if (!value.trim()) {
      onCancel();
      return;
    }

    const fullValue = getFullValue();

    if (!isValidScoreInput(fullValue)) {
      setError(t('scoreEditor.invalidFormat'));
      return;
    }

    const newScore = parseScoreInput(fullValue, currentScore);
    if (newScore === null) {
      setError(t('scoreEditor.invalidInput'));
      return;
    }

    onSubmit(newScore);
  };

  const handleBlur = () => {
    // Small delay to allow click events to fire
    setTimeout(() => {
      if (document.activeElement !== inputRef.current) {
        onCancel();
      }
    }, 100);
  };

  const fullValue = getFullValue();
  const preview = fullValue ? getScorePreview(fullValue, currentScore) : null;

  const handleModeClick = (newMode: ScoreMode) => (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent blur
    setMode(newMode);
    inputRef.current?.focus();
  };

  return (
    <form className="score-editor" onSubmit={handleSubmit}>
      <div className="score-editor-input-wrapper">
        <div className="score-mode-buttons">
          <button
            type="button"
            className={`score-mode-btn ${mode === '+' ? 'active' : ''}`}
            onMouseDown={handleModeClick('+')}
            aria-label={t('scoreEditor.modeAdd')}
          >
            +
          </button>
          <button
            type="button"
            className={`score-mode-btn ${mode === '-' ? 'active' : ''}`}
            onMouseDown={handleModeClick('-')}
            aria-label={t('scoreEditor.modeSubtract')}
          >
            −
          </button>
          <button
            type="button"
            className={`score-mode-btn ${mode === '=' ? 'active' : ''}`}
            onMouseDown={handleModeClick('=')}
            aria-label={t('scoreEditor.modeSet')}
          >
            =
          </button>
        </div>
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            // Only allow numeric input (the mode handles the sign)
            const cleaned = e.target.value.replace(/[^0-9]/g, '');
            setValue(cleaned);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={mode === '=' ? t('scoreEditor.placeholderSet') : t('scoreEditor.placeholderDelta')}
          className={`score-editor-input ${error ? 'has-error' : ''}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </div>
      {preview && <span className="score-preview">{preview}</span>}
      {error && <span className="score-error">{error}</span>}
    </form>
  );
}
