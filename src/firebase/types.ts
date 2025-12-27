import { Timestamp } from 'firebase/firestore';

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
}

export interface GameData {
  name: string;
  adminToken: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  players: Player[];
}
