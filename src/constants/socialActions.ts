export const SOCIAL_ACTIONS = {
  poke: { emoji: '👆', labelKey: 'social.poke' },
  taunt: { emoji: '😜', labelKey: 'social.taunt' },
  wave: { emoji: '👋', labelKey: 'social.wave' },
  nudge: { emoji: '🤜', labelKey: 'social.nudge' },
} as const;

export type SocialActionKey = keyof typeof SOCIAL_ACTIONS;

export const ACTION_COOLDOWN_MS = 10_000; // 10 seconds
