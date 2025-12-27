import { useState, useCallback, useEffect } from 'react';
import { ACTION_COOLDOWN_MS } from '../constants/socialActions';

interface CooldownState {
  [targetPlayerId: string]: number; // timestamp when cooldown expires
}

export function useSocialCooldowns() {
  const [cooldowns, setCooldowns] = useState<CooldownState>({});

  // Clean up expired cooldowns
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setCooldowns((prev) => {
        const next: CooldownState = {};
        for (const [playerId, expiresAt] of Object.entries(prev)) {
          if (expiresAt > now) {
            next[playerId] = expiresAt;
          }
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const canSendTo = useCallback(
    (targetPlayerId: string): boolean => {
      const expiresAt = cooldowns[targetPlayerId];
      if (!expiresAt) return true;
      return Date.now() >= expiresAt;
    },
    [cooldowns]
  );

  const getCooldownRemaining = useCallback(
    (targetPlayerId: string): number => {
      const expiresAt = cooldowns[targetPlayerId];
      if (!expiresAt) return 0;
      const remaining = expiresAt - Date.now();
      return Math.max(0, Math.ceil(remaining / 1000));
    },
    [cooldowns]
  );

  const startCooldown = useCallback((targetPlayerId: string) => {
    setCooldowns((prev) => ({
      ...prev,
      [targetPlayerId]: Date.now() + ACTION_COOLDOWN_MS,
    }));
  }, []);

  return {
    canSendTo,
    getCooldownRemaining,
    startCooldown,
  };
}
