import type { SortOrder } from '../../firebase/types';
import './SortOrderSelector.css';

interface SortOrderSelectorProps {
  value: SortOrder;
  onChange: (sortOrder: SortOrder) => void;
  onScoreAll?: () => void;
}

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'high-to-low', label: 'High to Low' },
  { value: 'low-to-high', label: 'Low to High' },
  { value: 'custom', label: 'Custom' },
];

export default function SortOrderSelector({ value, onChange, onScoreAll }: SortOrderSelectorProps) {
  return (
    <div className="sort-order-selector">
      <label className="sort-order-label">Viewer sort order:</label>
      <div className="sort-order-options">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`sort-order-btn ${value === option.value ? 'active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {onScoreAll && (
        <button
          type="button"
          className="score-all-action-btn"
          onClick={onScoreAll}
        >
          Score All
        </button>
      )}
    </div>
  );
}
