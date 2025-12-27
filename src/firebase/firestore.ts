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
import type { Game, GameData, Player, SortOrder, HistoryEntry, ClaimToken, SocialAction, SocialActionType, Reaction, ReactionEmoji } from './types';
import { generateGameId, generateAdminToken } from '../utils/urlGenerator';
import { generateEventDescription } from '../utils/historyDescriptions';

const GAMES_COLLECTION = 'games';
const CLAIM_TOKENS_COLLECTION = 'claimTokens';
const SOCIAL_ACTIONS_COLLECTION = 'socialActions';
const REACTIONS_COLLECTION = 'reactions';
const GAME_TTL_HOURS = 24;
const CLAIM_TOKEN_TTL_HOURS = 24;
const MAX_HISTORY_ENTRIES = 100;
const ACTION_COOLDOWN_MS = 10_000; // 10 seconds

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

// ============================================================================
// CLAIM TOKEN FUNCTIONS
// ============================================================================

/**
 * Creates a claim token for a player (admin only)
 */
export async function createClaimToken(
  gameId: string,
  adminToken: string,
  playerId: string
): Promise<ClaimToken> {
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

  const tokenId = nanoid(16);
  const now = Timestamp.now();
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + CLAIM_TOKEN_TTL_HOURS * 60 * 60 * 1000)
  );

  const claimToken: ClaimToken = {
    id: tokenId,
    gameId,
    playerId,
    createdAt: now,
    expiresAt,
  };

  await setDoc(doc(db, CLAIM_TOKENS_COLLECTION, tokenId), claimToken);

  return claimToken;
}

/**
 * Gets a claim token by ID
 */
export async function getClaimToken(tokenId: string): Promise<ClaimToken | null> {
  const docRef = doc(db, CLAIM_TOKENS_COLLECTION, tokenId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  return docSnap.data() as ClaimToken;
}

/**
 * Claims a token with a device ID
 */
export async function claimToken(
  tokenId: string,
  deviceId: string
): Promise<{ gameId: string; playerId: string }> {
  const token = await getClaimToken(tokenId);

  if (!token) {
    throw new Error('Token not found');
  }

  if (token.invalidated) {
    throw new Error('Token has been invalidated');
  }

  if (token.claimedBy) {
    throw new Error('Token has already been claimed');
  }

  if (token.expiresAt.toDate() < new Date()) {
    throw new Error('Token has expired');
  }

  // Mark token as claimed
  await updateDoc(doc(db, CLAIM_TOKENS_COLLECTION, tokenId), {
    claimedBy: deviceId,
  });

  // Update player with ownerId
  const game = await getGame(token.gameId);
  if (!game) {
    throw new Error('Game not found');
  }

  const updatedPlayers = game.players.map((p) =>
    p.id === token.playerId ? { ...p, ownerId: deviceId } : p
  );

  await updateDoc(doc(db, GAMES_COLLECTION, token.gameId), {
    players: updatedPlayers,
    lastActivityAt: Timestamp.now(),
  });

  return { gameId: token.gameId, playerId: token.playerId };
}

/**
 * Invalidates a claim and unlinks the player (admin only)
 */
export async function invalidateClaim(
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

  // Clear ownerId from player
  const updatedPlayers = game.players.map((p) =>
    p.id === playerId ? { ...p, ownerId: undefined, avatar: undefined } : p
  );

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    lastActivityAt: Timestamp.now(),
  });

  // Invalidate any existing tokens for this player
  const tokensRef = collection(db, CLAIM_TOKENS_COLLECTION);
  const q = query(
    tokensRef,
    where('gameId', '==', gameId),
    where('playerId', '==', playerId)
  );
  const snapshot = await getDocs(q);

  for (const tokenDoc of snapshot.docs) {
    await updateDoc(doc(db, CLAIM_TOKENS_COLLECTION, tokenDoc.id), {
      invalidated: true,
    });
  }
}

// ============================================================================
// AVATAR FUNCTIONS
// ============================================================================

/**
 * Updates a player's avatar (owner only)
 */
export async function updatePlayerAvatar(
  gameId: string,
  playerId: string,
  deviceId: string,
  avatar: string
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  const player = game.players.find((p) => p.id === playerId);
  if (!player) {
    throw new Error('Player not found');
  }

  if (player.ownerId !== deviceId) {
    throw new Error('Not authorized to update this player');
  }

  const updatedPlayers = game.players.map((p) =>
    p.id === playerId ? { ...p, avatar } : p
  );

  await updateDoc(doc(db, GAMES_COLLECTION, gameId), {
    players: updatedPlayers,
    lastActivityAt: Timestamp.now(),
  });
}

// ============================================================================
// SOCIAL ACTION FUNCTIONS
// ============================================================================

/**
 * Sends a social action to another player
 */
export async function sendSocialAction(
  gameId: string,
  fromPlayerId: string,
  toPlayerId: string,
  actionType: SocialActionType,
  deviceId: string
): Promise<SocialAction> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  const fromPlayer = game.players.find((p) => p.id === fromPlayerId);
  if (!fromPlayer) {
    throw new Error('From player not found');
  }

  if (fromPlayer.ownerId !== deviceId) {
    throw new Error('Not authorized to send actions as this player');
  }

  const toPlayer = game.players.find((p) => p.id === toPlayerId);
  if (!toPlayer) {
    throw new Error('To player not found');
  }

  // Check cooldown
  const cooldownTime = new Date(Date.now() - ACTION_COOLDOWN_MS);
  const actionsRef = collection(db, SOCIAL_ACTIONS_COLLECTION);
  const cooldownQuery = query(
    actionsRef,
    where('gameId', '==', gameId),
    where('fromPlayerId', '==', fromPlayerId),
    where('toPlayerId', '==', toPlayerId),
    where('createdAt', '>', Timestamp.fromDate(cooldownTime)),
    limit(1)
  );
  const cooldownSnapshot = await getDocs(cooldownQuery);

  if (!cooldownSnapshot.empty) {
    throw new Error('Please wait before sending another action to this player');
  }

  const actionId = nanoid(8);
  const now = Timestamp.now();

  const socialAction: SocialAction = {
    id: actionId,
    gameId,
    fromPlayerId,
    toPlayerId,
    type: actionType,
    createdAt: now,
  };

  await setDoc(doc(db, SOCIAL_ACTIONS_COLLECTION, actionId), socialAction);

  return socialAction;
}

/**
 * Subscribes to social actions for a game
 */
export function subscribeToSocialActions(
  gameId: string,
  callback: (actions: SocialAction[]) => void,
  maxActions: number = 20
): Unsubscribe {
  const actionsRef = collection(db, SOCIAL_ACTIONS_COLLECTION);
  const q = query(
    actionsRef,
    where('gameId', '==', gameId),
    orderBy('createdAt', 'desc'),
    limit(maxActions)
  );

  return onSnapshot(q, (snapshot) => {
    const actions = snapshot.docs.map((doc) => doc.data() as SocialAction);
    callback(actions);
  });
}

// ============================================================================
// REACTION FUNCTIONS
// ============================================================================

/**
 * Adds or updates a reaction to a history entry
 */
export async function addReaction(
  gameId: string,
  playerId: string,
  historyEntryId: string,
  emoji: ReactionEmoji,
  deviceId: string
): Promise<Reaction> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  const player = game.players.find((p) => p.id === playerId);
  if (!player) {
    throw new Error('Player not found');
  }

  if (player.ownerId !== deviceId) {
    throw new Error('Not authorized to react as this player');
  }

  // Use a deterministic ID so we can upsert
  const reactionId = `${gameId}_${playerId}_${historyEntryId}`;
  const now = Timestamp.now();

  const reaction: Reaction = {
    id: reactionId,
    gameId,
    playerId,
    historyEntryId,
    emoji,
    createdAt: now,
  };

  await setDoc(doc(db, REACTIONS_COLLECTION, reactionId), reaction);

  return reaction;
}

/**
 * Removes a reaction from a history entry
 */
export async function removeReaction(
  gameId: string,
  playerId: string,
  historyEntryId: string,
  deviceId: string
): Promise<void> {
  const game = await getGame(gameId);

  if (!game) {
    throw new Error('Game not found');
  }

  const player = game.players.find((p) => p.id === playerId);
  if (!player) {
    throw new Error('Player not found');
  }

  if (player.ownerId !== deviceId) {
    throw new Error('Not authorized to remove reactions for this player');
  }

  const reactionId = `${gameId}_${playerId}_${historyEntryId}`;
  const docRef = doc(db, REACTIONS_COLLECTION, reactionId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const { deleteDoc } = await import('firebase/firestore');
    await deleteDoc(docRef);
  }
}

/**
 * Subscribes to reactions for a game
 */
export function subscribeToReactions(
  gameId: string,
  callback: (reactions: Map<string, Reaction[]>) => void
): Unsubscribe {
  const reactionsRef = collection(db, REACTIONS_COLLECTION);
  const q = query(
    reactionsRef,
    where('gameId', '==', gameId)
  );

  return onSnapshot(q, (snapshot) => {
    const reactionsByEntry = new Map<string, Reaction[]>();

    snapshot.docs.forEach((doc) => {
      const reaction = doc.data() as Reaction;
      const existing = reactionsByEntry.get(reaction.historyEntryId) || [];
      existing.push(reaction);
      reactionsByEntry.set(reaction.historyEntryId, existing);
    });

    callback(reactionsByEntry);
  });
}
