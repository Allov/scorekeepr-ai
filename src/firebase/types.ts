import { Timestamp } from 'firebase/firestore';

export type SortOrder = 'high-to-low' | 'low-to-high' | 'custom';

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
  players: Player[];
  sortOrder: SortOrder;
}

export interface GameData {
  name: string;
  adminToken: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  players: Player[];
  sortOrder: SortOrder;
}
