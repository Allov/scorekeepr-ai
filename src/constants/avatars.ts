export const AVATAR_OPTIONS = [
  '🦊', '🐱', '🐶', '🦁', '🐯', '🐻', '🐼', '🐨',
  '🦄', '🐲', '🦅', '🦉', '🐙', '🦈', '🦋', '🐢',
  '🤖', '👻', '👽', '🎃', '💀', '🧙', '🧛', '🦸',
] as const;

export type AvatarEmoji = typeof AVATAR_OPTIONS[number];
