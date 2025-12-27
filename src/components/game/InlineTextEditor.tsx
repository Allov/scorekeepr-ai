import { useState, useRef, useEffect } from 'react';
import type { KeyboardEvent } from 'react';
import './InlineTextEditor.css';

interface InlineTextEditorProps {
  value: string;
  onSubmit: (newValue: string) => void;
  onCancel: () => void;
  placeholder?: string;
  className?: string;
}

export default function InlineTextEditor({
  value,
  onSubmit,
  onCancel,
  placeholder = 'Enter text',
  className = '',
}: InlineTextEditorProps) {
  const [inputValue, setInputValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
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

  const handleSubmit = () => {
    const trimmed = inputValue.trim();
    if (trimmed && trimmed !== value) {
      onSubmit(trimmed);
    } else {
      onCancel();
    }
  };

  const handleBlur = () => {
    setTimeout(() => {
      if (document.activeElement !== inputRef.current) {
        handleSubmit();
      }
    }, 100);
  };

  return (
    <input
      ref={inputRef}
      type="text"
      value={inputValue}
      onChange={(e) => setInputValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={`inline-text-editor ${className}`}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
    />
  );
}
