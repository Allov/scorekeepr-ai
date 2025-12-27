import { Timestamp } from 'firebase/firestore';

export type SortOrder = 'high-to-low' | 'low-to-high' | 'custom';

export type HistoryActionType = 'score_change' | 'name_change' | 'game_name_change' | 'reorder' | 'reset' | 'bulk_score';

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
