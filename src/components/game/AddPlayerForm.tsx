import { useState } from 'react';
import type { FocusEvent } from 'react';
import { scrollInputIntoView } from '../../utils/scrollIntoView';
import './AddPlayerForm.css';

interface AddPlayerFormProps {
  onAdd: (playerName: string) => void;
}

export default function AddPlayerForm({ onAdd }: AddPlayerFormProps) {
  const [name, setName] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName) {
      onAdd(trimmedName);
      setName('');
      setIsExpanded(false);
    }
  };

  if (!isExpanded) {
    return (
      <button
        type="button"
        className="add-player-trigger"
        onClick={() => setIsExpanded(true)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
        Add Player
      </button>
    );
  }

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    scrollInputIntoView(e.target);
  };

  return (
    <form className="add-player-form" onSubmit={handleSubmit}>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onFocus={handleFocus}
        placeholder="Player name"
        className="add-player-input"
        autoFocus
        maxLength={50}
      />
      <button type="submit" className="add-player-submit" disabled={!name.trim()}>
        Add
      </button>
      <button
        type="button"
        className="add-player-cancel"
        onClick={() => {
          setName('');
          setIsExpanded(false);
        }}
      >
        Cancel
      </button>
    </form>
  );
}
