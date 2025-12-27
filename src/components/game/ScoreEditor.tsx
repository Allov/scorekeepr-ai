import { useState, useRef, useEffect } from 'react';
import type { KeyboardEvent, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { parseScoreInput, isValidScoreInput, getScorePreview } from '../../utils/scoreParser';
import './ScoreEditor.css';

interface ScoreEditorProps {
  currentScore: number;
  onSubmit: (newScore: number) => void;
  onCancel: () => void;
}

export default function ScoreEditor({ currentScore, onSubmit, onCancel }: ScoreEditorProps) {
  const { t } = useTranslation();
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

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();

    if (!value.trim()) {
      onCancel();
      return;
    }

    if (!isValidScoreInput(value)) {
      setError(t('scoreEditor.invalidFormat'));
      return;
    }

    const newScore = parseScoreInput(value, currentScore);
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

  const preview = value.trim() ? getScorePreview(value, currentScore) : null;

  return (
    <form className="score-editor" onSubmit={handleSubmit}>
      <div className="score-editor-input-wrapper">
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={t('scoreEditor.placeholder')}
          className={`score-editor-input ${error ? 'has-error' : ''}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        {preview && <span className="score-preview">{preview}</span>}
      </div>
      {error && <span className="score-error">{error}</span>}
    </form>
  );
}
