import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import './EditToolbar.css';

interface EditToolbarProps {
  onDone: () => void;
}

export default function EditToolbar({ onDone }: EditToolbarProps) {
  const { t } = useTranslation();
  const [bottomOffset, setBottomOffset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const updatePosition = () => {
      // Calculate how much the keyboard is covering
      const offsetFromBottom = window.innerHeight - viewport.height - viewport.offsetTop;
      setBottomOffset(Math.max(0, offsetFromBottom));
    };

    updatePosition();
    viewport.addEventListener('resize', updatePosition);
    viewport.addEventListener('scroll', updatePosition);

    return () => {
      viewport.removeEventListener('resize', updatePosition);
      viewport.removeEventListener('scroll', updatePosition);
    };
  }, []);

  return createPortal(
    <div className="edit-toolbar" style={{ bottom: bottomOffset }}>
      <button
        type="button"
        className="edit-toolbar-btn done"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onDone}
      >
        {t('common.done')}
      </button>
    </div>,
    document.body
  );
}
