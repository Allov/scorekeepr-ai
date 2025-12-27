import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { nanoid } from 'nanoid';
import { db } from './config';
import type { Game, GameData, Player, SortOrder } from './types';
import { generateGameId, generateAdminToken } from '../utils/urlGenerator';

const GAMES_COLLECTION = 'games';
const GAME_TTL_HOURS = 24;

/**
 * Creates a new game with the given name and player names
 */
export async function createGame(
  name: string,
  playerNames: string[]
): Promise<{ game: Game; adminToken: string }> {
  const gameId = generateGameId();
  const adminToken = generateAdminToken();
  const now = Timestamp.now();
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + GAME_TTL_HOURS * 60 * 60 * 1000)
  );

  const players: Player[] = playerNames.map((playerName) => ({
    id: nanoid(8),
    name: playerName,
    score: 0,
  }));

  const gameData: GameData = {
    name,
    adminToken,
    createdAt: now,
    expiresAt,
    players,
    sortOrder: 'high-to-low',
  };

  await setDoc(doc(db, GAMES_COLLECTION, gameId), gameData);

  return {
    game: { id: gameId, ...gameData },
    adminToken,
  };
}

/**
 * Gets a game by ID
 */
export async function getGame(gameId: string): Promise<Game | null> {
  const docRef = doc(db, GAMES_COLLECTION, gameId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  const data = docSnap.data() as GameData;

  // Check if game has expired
  if (data.expiresAt.toDate() < new Date()) {
    return null;
  }

  // Provide default sortOrder for games created before this feature
  return {
    id: docSnap.id,
    ...data,
    sortOrder: data.sortOrder ?? 'high-to-low',
  };
}

/**
 * Updates a player's score
 */
export async function updatePlayerScore(
  gameId: string,
  adminToken: string,
  playerId: string,
  newScore: number
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  const updatedPlayers = game.players.map((player) =>
    player.id === playerId ? { ...player, score: newScore } : player
  );

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    adminToken, // Include adminToken for security rule validation
  });
}

/**
 * Adds a new player to the game
 */
export async function addPlayer(
  gameId: string,
  adminToken: string,
  playerName: string
): Promise<Player> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  const newPlayer: Player = {
    id: nanoid(8),
    name: playerName,
    score: 0,
  };

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: [...game.players, newPlayer],
    adminToken,
  });

  return newPlayer;
}

/**
 * Removes a player from the game
 */
export async function removePlayer(
  gameId: string,
  adminToken: string,
  playerId: string
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  const updatedPlayers = game.players.filter((player) => player.id !== playerId);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    adminToken,
  });
}

/**
 * Reorders players in the game (admin only)
 */
export async function reorderPlayers(
  gameId: string,
  adminToken: string,
  playerIds: string[]
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  // Create a map for quick lookup
  const playerMap = new Map(game.players.map((p) => [p.id, p]));

  // Reorder players based on the new order of IDs
  const reorderedPlayers = playerIds
    .map((id) => playerMap.get(id))
    .filter((p): p is Player => p !== undefined);

  // Ensure all players are accounted for
  if (reorderedPlayers.length !== game.players.length) {
    throw new Error('Invalid player order');
  }

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: reorderedPlayers,
    adminToken,
  });
}

/**
 * Updates the game name
 */
export async function updateGameName(
  gameId: string,
  adminToken: string,
  newName: string
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    name: newName,
    adminToken,
  });
}

/**
 * Updates a player's name
 */
export async function updatePlayerName(
  gameId: string,
  adminToken: string,
  playerId: string,
  newName: string
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  const updatedPlayers = game.players.map((player) =>
    player.id === playerId ? { ...player, name: newName } : player
  );

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    adminToken,
  });
}

/**
 * Updates the sort order for viewers
 */
export async function updateSortOrder(
  gameId: string,
  adminToken: string,
  sortOrder: SortOrder
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    sortOrder,
    adminToken,
  });
}

/**
 * Subscribes to real-time updates for a game
 */
export function subscribeToGame(
  gameId: string,
  callback: (game: Game | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, GAMES_COLLECTION, gameId),
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }

      const data = snapshot.data() as GameData;

      // Check if game has expired
      if (data.expiresAt.toDate() < new Date()) {
        callback(null);
        return;
      }

      // Provide default sortOrder for games created before this feature
      callback({
        id: snapshot.id,
        ...data,
        sortOrder: data.sortOrder ?? 'high-to-low',
      });
    },
    (error) => {
      console.error('Error subscribing to game:', error);
      onError?.(error);
    }
  );
}
