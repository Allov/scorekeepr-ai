export const REACTION_EMOJIS = ['👏', '😱', '🎉', '😤', '🔥'] as const;

export type ReactionEmojiType = typeof REACTION_EMOJIS[number];
