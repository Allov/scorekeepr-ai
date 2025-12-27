import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AVATAR_OPTIONS } from '../../constants/avatars';
import './AvatarPicker.css';

interface AvatarPickerProps {
  currentAvatar?: string;
  onSelect: (avatar: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function AvatarPicker({
  currentAvatar,
  onSelect,
  isOpen,
  onClose,
}: AvatarPickerProps) {
  const { t } = useTranslation();
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (avatar: string) => {
    onSelect(avatar);
    onClose();
  };

  return (
    <div className="avatar-picker-overlay">
      <div className="avatar-picker" ref={pickerRef}>
        <h3 className="avatar-picker-title">{t('avatar.pickYourAvatar')}</h3>
        <div className="avatar-grid">
          {AVATAR_OPTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={`avatar-option ${currentAvatar === emoji ? 'selected' : ''}`}
              onClick={() => handleSelect(emoji)}
              aria-label={emoji}
            >
              {emoji}
            </button>
          ))}
        </div>
        {currentAvatar && (
          <button
            type="button"
            className="avatar-remove-btn"
            onClick={() => handleSelect('')}
          >
            {t('avatar.removeAvatar')}
          </button>
        )}
      </div>
    </div>
  );
}
