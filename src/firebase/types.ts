import { Timestamp } from 'firebase/firestore';

export type SortOrder = 'high-to-low' | 'low-to-high' | 'custom';

export type HistoryActionType = 'score_change' | 'name_change' | 'game_name_change' | 'reorder' | 'reset' | 'bulk_score' | 'social_action';

export interface HistoryEntry {
  id: string;
  timestamp: Timestamp;
  action: HistoryActionType;
  playerId?: string;
  playerName?: string;
  previousValue: string | number | string[] | Record<string, number>;
  newValue: string | number | string[] | Record<string, number>;
  // Snapshot of all player scores at this point in time
  scoreSnapshot: Record<string, number>;
  // Optional description for notable events (lead changes, big jumps, etc.)
  description?: string;
  // i18n-compatible description key and params
  descriptionKey?: string;
  descriptionParams?: Record<string, string | number>;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  ownerId?: string;  // Device ID of the user who claimed this player
  avatar?: string;   // Emoji avatar like "🦊"
}

export interface Game {
  id: string;
  name: string;
  adminToken: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  lastActivityAt: Timestamp;
  players: Player[];
  sortOrder: SortOrder;
  history: HistoryEntry[];
}

export interface GameData {
  name: string;
  adminToken: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  lastActivityAt: Timestamp;
  players: Player[];
  sortOrder: SortOrder;
  history: HistoryEntry[];
}

// Claim tokens for player ownership
export interface ClaimToken {
  id: string;
  gameId: string;
  playerId: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  claimedBy?: string;      // Device ID once claimed
  invalidated?: boolean;   // Admin can void tokens
}

// Social action types
export type SocialActionType = 'poke' | 'taunt' | 'wave' | 'nudge';

export interface SocialAction {
  id: string;
  gameId: string;
  fromPlayerId: string;
  toPlayerId: string;
  type: SocialActionType;
  createdAt: Timestamp;
}

// Reaction emoji options
export type ReactionEmoji = '👏' | '😱' | '🎉' | '😤' | '🔥';

export interface Reaction {
  id: string;
  gameId: string;
  playerId: string;
  historyEntryId: string;
  emoji: ReactionEmoji;
  createdAt: Timestamp;
}
