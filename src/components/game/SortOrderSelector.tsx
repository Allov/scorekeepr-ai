import { useTranslation } from 'react-i18next';
import type { SortOrder } from '../../firebase/types';
import './SortOrderSelector.css';

interface SortOrderSelectorProps {
  value: SortOrder;
  onChange: (sortOrder: SortOrder) => void;
  onScoreAll?: () => void;
}

const SORT_OPTIONS: { value: SortOrder; labelKey: string }[] = [
  { value: 'high-to-low', labelKey: 'sortOrder.highToLow' },
  { value: 'low-to-high', labelKey: 'sortOrder.lowToHigh' },
  { value: 'custom', labelKey: 'sortOrder.custom' },
];

export default function SortOrderSelector({ value, onChange, onScoreAll }: SortOrderSelectorProps) {
  const { t } = useTranslation();

  return (
    <div className="sort-order-selector">
      <label className="sort-order-label">{t('sortOrder.label')}</label>
      <div className="sort-order-options">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`sort-order-btn ${value === option.value ? 'active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {t(option.labelKey)}
          </button>
        ))}
      </div>
      {onScoreAll && (
        <button
          type="button"
          className="score-all-action-btn"
          onClick={onScoreAll}
        >
          {t('sortOrder.scoreAll')}
        </button>
      )}
    </div>
  );
}
