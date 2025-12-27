import { useEffect, useRef } from 'react';
import { REACTION_EMOJIS } from '../../constants/reactions';
import type { ReactionEmoji } from '../../firebase/types';
import './ReactionPicker.css';

interface ReactionPickerProps {
  currentReaction?: ReactionEmoji;
  onSelect: (emoji: ReactionEmoji | null) => void;
  onClose: () => void;
  position?: { x: number; y: number };
}

export default function ReactionPicker({
  currentReaction,
  onSelect,
  onClose,
  position,
}: ReactionPickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close on outside click or escape
  useEffect(() => {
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
  }, [onClose]);

  const handleSelect = (emoji: ReactionEmoji) => {
    if (currentReaction === emoji) {
      // Toggle off if same reaction
      onSelect(null);
    } else {
      onSelect(emoji);
    }
    onClose();
  };

  const style = position
    ? { left: position.x, top: position.y }
    : undefined;

  return (
    <div
      className="reaction-picker"
      ref={pickerRef}
      style={style}
    >
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className={`reaction-option ${currentReaction === emoji ? 'selected' : ''}`}
          onClick={() => handleSelect(emoji as ReactionEmoji)}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
