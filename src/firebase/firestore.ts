import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  Timestamp,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { nanoid } from 'nanoid';
import { db } from './config';
import type { Game, GameData, Player, SortOrder, HistoryEntry } from './types';
import { generateGameId, generateAdminToken } from '../utils/urlGenerator';
import { generateEventDescription } from '../utils/historyDescriptions';

const GAMES_COLLECTION = 'games';
const GAME_TTL_HOURS = 24;
const MAX_HISTORY_ENTRIES = 100;

/**
 * Creates a score snapshot from current players
 */
function createScoreSnapshot(players: Player[]): Record<string, number> {
  return Object.fromEntries(players.map((p) => [p.id, p.score]));
}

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
    lastActivityAt: now,
    players,
    sortOrder: 'high-to-low',
    history: [],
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

  // Provide defaults for games created before these features
  return {
    id: docSnap.id,
    ...data,
    sortOrder: data.sortOrder ?? 'high-to-low',
    history: data.history ?? [],
    lastActivityAt: data.lastActivityAt ?? data.createdAt,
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

  const player = game.players.find((p) => p.id === playerId);
  if (!player) {
    throw new Error('Player not found');
  }

  const previousScore = player.score;

  const updatedPlayers = game.players.map((p) =>
    p.id === playerId ? { ...p, score: newScore } : p
  );

  // Create snapshots for description generation
  const previousSnapshot = createScoreSnapshot(game.players);
  const newSnapshot = createScoreSnapshot(updatedPlayers);

  // Generate description for notable events
  const eventResult = generateEventDescription(
    player.name,
    playerId,
    previousSnapshot,
    newSnapshot,
    game.players
  );

  // Create history entry
  const historyEntry: HistoryEntry = {
    id: nanoid(8),
    timestamp: Timestamp.now(),
    action: 'score_change',
    playerId,
    playerName: player.name,
    previousValue: previousScore,
    newValue: newScore,
    scoreSnapshot: newSnapshot,
    ...(eventResult && {
      description: eventResult.description,
      descriptionKey: eventResult.descriptionKey,
      descriptionParams: eventResult.descriptionParams,
    }),
  };

  // Keep history bounded
  const updatedHistory = [...game.history, historyEntry].slice(-MAX_HISTORY_ENTRIES);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
    adminToken,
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
    lastActivityAt: Timestamp.now(),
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
    lastActivityAt: Timestamp.now(),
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

  const previousOrder = game.players.map((p) => p.id);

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

  // Create history entry
  const historyEntry: HistoryEntry = {
    id: nanoid(8),
    timestamp: Timestamp.now(),
    action: 'reorder',
    previousValue: previousOrder,
    newValue: playerIds,
    scoreSnapshot: createScoreSnapshot(game.players),
  };

  const updatedHistory = [...game.history, historyEntry].slice(-MAX_HISTORY_ENTRIES);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: reorderedPlayers,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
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

  const previousName = game.name;

  // Create history entry
  const historyEntry: HistoryEntry = {
    id: nanoid(8),
    timestamp: Timestamp.now(),
    action: 'game_name_change',
    previousValue: previousName,
    newValue: newName,
    scoreSnapshot: createScoreSnapshot(game.players),
  };

  const updatedHistory = [...game.history, historyEntry].slice(-MAX_HISTORY_ENTRIES);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    name: newName,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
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

  const player = game.players.find((p) => p.id === playerId);
  if (!player) {
    throw new Error('Player not found');
  }

  const previousName = player.name;

  const updatedPlayers = game.players.map((p) =>
    p.id === playerId ? { ...p, name: newName } : p
  );

  // Create history entry
  const historyEntry: HistoryEntry = {
    id: nanoid(8),
    timestamp: Timestamp.now(),
    action: 'name_change',
    playerId,
    playerName: newName,
    previousValue: previousName,
    newValue: newName,
    scoreSnapshot: createScoreSnapshot(game.players),
  };

  const updatedHistory = [...game.history, historyEntry].slice(-MAX_HISTORY_ENTRIES);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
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
    lastActivityAt: Timestamp.now(),
    adminToken,
  });
}

/**
 * Undoes the last action in the history
 */
export async function undoLastAction(
  gameId: string,
  adminToken: string
): Promise<HistoryEntry | null> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  if (game.history.length === 0) {
    return null;
  }

  const lastEntry = game.history[game.history.length - 1];
  const updatedHistory = game.history.slice(0, -1);

  // Revert the action based on type
  let updatedPlayers = game.players;
  let updatedName = game.name;

  switch (lastEntry.action) {
    case 'score_change':
      if (lastEntry.playerId) {
        updatedPlayers = game.players.map((p) =>
          p.id === lastEntry.playerId
            ? { ...p, score: lastEntry.previousValue as number }
            : p
        );
      }
      break;

    case 'name_change':
      if (lastEntry.playerId) {
        updatedPlayers = game.players.map((p) =>
          p.id === lastEntry.playerId
            ? { ...p, name: lastEntry.previousValue as string }
            : p
        );
      }
      break;

    case 'game_name_change':
      updatedName = lastEntry.previousValue as string;
      break;

    case 'reorder':
      // Restore original player order
      const previousOrder = lastEntry.previousValue as string[];
      const playerMap = new Map(game.players.map((p) => [p.id, p]));
      updatedPlayers = previousOrder
        .map((id) => playerMap.get(id))
        .filter((p): p is Player => p !== undefined);
      break;

    case 'reset':
    case 'bulk_score':
      // Restore previous scores from the snapshot stored in previousValue
      const previousScores = lastEntry.previousValue as Record<string, number>;
      updatedPlayers = game.players.map((p) => ({
        ...p,
        score: previousScores[p.id] ?? p.score,
      }));
      break;
  }

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    name: updatedName,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
    adminToken,
  });

  return lastEntry;
}

/**
 * Resets all player scores to zero
 */
export async function resetAllScores(
  gameId: string,
  adminToken: string
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  const updatedPlayers = game.players.map((p) => ({ ...p, score: 0 }));

  // Create history entry for the reset
  const historyEntry: HistoryEntry = {
    id: nanoid(8),
    timestamp: Timestamp.now(),
    action: 'reset',
    previousValue: createScoreSnapshot(game.players),
    newValue: createScoreSnapshot(updatedPlayers),
    scoreSnapshot: createScoreSnapshot(updatedPlayers),
  };

  const updatedHistory = [...game.history, historyEntry].slice(-MAX_HISTORY_ENTRIES);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
    adminToken,
  });
}

/**
 * Updates multiple player scores at once (bulk score entry)
 */
export async function updateAllPlayerScores(
  gameId: string,
  adminToken: string,
  updates: Array<{ playerId: string; newScore: number }>
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  if (game.adminToken !== adminToken) {
    throw new Error('Invalid admin token');
  }

  // Create a map of updates for quick lookup
  const updateMap = new Map(updates.map((u) => [u.playerId, u.newScore]));

  // Apply updates to players
  const updatedPlayers = game.players.map((p) => ({
    ...p,
    score: updateMap.has(p.id) ? updateMap.get(p.id)! : p.score,
  }));

  // Create snapshots for description generation
  const previousSnapshot = createScoreSnapshot(game.players);
  const newSnapshot = createScoreSnapshot(updatedPlayers);

  // Find the most notable event from all updated players
  let eventResult: { description: string; descriptionKey: string; descriptionParams: Record<string, string | number> } | undefined;
  for (const update of updates) {
    const player = game.players.find((p) => p.id === update.playerId);
    if (player) {
      const result = generateEventDescription(
        player.name,
        player.id,
        previousSnapshot,
        newSnapshot,
        game.players
      );
      if (result) {
        eventResult = result;
        // Prioritize lead changes and dramatic moves
        if (result.descriptionKey.includes('Lead') || result.descriptionKey.includes('first') || result.descriptionKey === 'takesLead' || result.descriptionKey === 'snatchedLead') {
          break;
        }
      }
    }
  }

  // Create history entry for the bulk update
  const historyEntry: HistoryEntry = {
    id: nanoid(8),
    timestamp: Timestamp.now(),
    action: 'bulk_score',
    previousValue: previousSnapshot,
    newValue: newSnapshot,
    scoreSnapshot: newSnapshot,
    ...(eventResult && {
      description: eventResult.description,
      descriptionKey: eventResult.descriptionKey,
      descriptionParams: eventResult.descriptionParams,
    }),
  };

  const updatedHistory = [...game.history, historyEntry].slice(-MAX_HISTORY_ENTRIES);

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    history: updatedHistory,
    lastActivityAt: Timestamp.now(),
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

      // Provide defaults for games created before these features
      callback({
        id: snapshot.id,
        ...data,
        sortOrder: data.sortOrder ?? 'high-to-low',
        history: data.history ?? [],
        lastActivityAt: data.lastActivityAt ?? data.createdAt,
      });
    },
    (error) => {
      console.error('Error subscribing to game:', error);
      onError?.(error);
    }
  );
}

/**
 * Summary of a game for display in lists (excludes sensitive data like adminToken)
 */
export interface GameSummary {
  id: string;
  name: string;
  playerCount: number;
  lastActivityAt: Date;
  createdAt: Date;
}

/**
 * Gets recent active games (active within the last hour)
 * Returns up to 10 games, ordered by most recent activity
 */
export async function getRecentActiveGames(): Promise<GameSummary[]> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const now = new Date();

  const gamesRef = collection(db, GAMES_COLLECTION);
  const q = query(
    gamesRef,
    where('lastActivityAt', '>=', Timestamp.fromDate(oneHourAgo)),
    where('expiresAt', '>', Timestamp.fromDate(now)),
    orderBy('lastActivityAt', 'desc'),
    limit(10)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data() as GameData;
    return {
      id: doc.id,
      name: data.name,
      playerCount: data.players?.length ?? 0,
      lastActivityAt: (data.lastActivityAt ?? data.createdAt).toDate(),
      createdAt: data.createdAt.toDate(),
    };
  });
}
