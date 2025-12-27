import { forwardRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import './TextInput.css';

interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  showClearButton?: boolean;
}

const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  ({ value, onChange, showClearButton = true, className = '', onFocus, onBlur, ...props }, ref) => {
    const { t } = useTranslation();
    const [isFocused, setIsFocused] = useState(false);

    const handleClear = () => {
      onChange('');
      // Re-focus the input after clearing
      if (ref && typeof ref !== 'function' && ref.current) {
        ref.current.focus();
      }
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      onBlur?.(e);
    };

    const showClear = showClearButton && isFocused && value.length > 0;

    return (
      <div className={`text-input-wrapper ${showClear ? 'has-clear' : ''}`}>
        <input
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={`text-input ${className}`}
          {...props}
        />
        {showClear && (
          <button
            type="button"
            className="text-input-clear"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            aria-label={t('common.clear')}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm2.828 4.172a.5.5 0 0 1 0 .707L8.707 8l2.121 2.121a.5.5 0 0 1-.707.707L8 8.707l-2.121 2.121a.5.5 0 0 1-.707-.707L7.293 8 5.172 5.879a.5.5 0 0 1 .707-.707L8 7.293l2.121-2.121a.5.5 0 0 1 .707 0z"/>
            </svg>
          </button>
        )}
      </div>
    );
  }
);

TextInput.displayName = 'TextInput';

export default TextInput;
