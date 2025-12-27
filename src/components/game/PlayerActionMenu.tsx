import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { SOCIAL_ACTIONS, type SocialActionKey } from '../../constants/socialActions';
import type { Player, SocialActionType } from '../../firebase/types';
import './PlayerActionMenu.css';

interface PlayerActionMenuProps {
  targetPlayer: Player;
  onAction: (actionType: SocialActionType) => void;
  onClose: () => void;
  canSendTo: (playerId: string) => boolean;
  getCooldownRemaining: (playerId: string) => number;
}

export default function PlayerActionMenu({
  targetPlayer,
  onAction,
  onClose,
  canSendTo,
  getCooldownRemaining,
}: PlayerActionMenuProps) {
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);

  const canSend = canSendTo(targetPlayer.id);
  const cooldownSeconds = getCooldownRemaining(targetPlayer.id);

  // Close on outside click or escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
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

  const handleAction = (actionKey: SocialActionKey) => {
    if (!canSend) return;
    onAction(actionKey as SocialActionType);
    onClose();
  };

  return (
    <div className="action-menu-overlay">
      <div className="action-menu" ref={menuRef}>
        <div className="action-menu-header">
          <span className="action-menu-target">
            {targetPlayer.avatar && <span>{targetPlayer.avatar}</span>}
            {targetPlayer.name}
          </span>
        </div>

        {!canSend && (
          <div className="action-menu-cooldown">
            {t('social.cooldown', { seconds: cooldownSeconds })}
          </div>
        )}

        <div className="action-menu-buttons">
          {(Object.keys(SOCIAL_ACTIONS) as SocialActionKey[]).map((actionKey) => {
            const action = SOCIAL_ACTIONS[actionKey];
            return (
              <button
                key={actionKey}
                type="button"
                className="action-button"
                onClick={() => handleAction(actionKey)}
                disabled={!canSend}
              >
                <span className="action-emoji">{action.emoji}</span>
                <span className="action-label">{t(action.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
