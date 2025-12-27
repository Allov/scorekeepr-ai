import type { Player } from '../firebase/types';

type PositionMap = Record<string, number>;

export interface EventDescriptionResult {
  description: string;
  descriptionKey: string;
  descriptionParams: Record<string, string | number>;
}

/**
 * Calculate player positions (1-indexed) from a score snapshot
 * Ties get the same position (e.g., two players tied for 1st both get position 1)
 */
function getPositions(scoreSnapshot: Record<string, number>): PositionMap {
  const entries = Object.entries(scoreSnapshot);
  // Sort by score descending
  entries.sort((a, b) => b[1] - a[1]);

  const positions: PositionMap = {};
  let currentPosition = 1;
  let previousScore: number | null = null;

  entries.forEach(([playerId, score], index) => {
    if (previousScore !== null && score < previousScore) {
      currentPosition = index + 1;
    }
    positions[playerId] = currentPosition;
    previousScore = score;
  });

  return positions;
}

/**
 * Find the player name at a given position
 */
function findPlayerAtPosition(
  positions: PositionMap,
  targetPosition: number,
  players: Player[]
): string | null {
  for (const player of players) {
    if (positions[player.id] === targetPosition) {
      return player.name;
    }
  }
  return null;
}

/**
 * Generate a playful description for notable score events
 * Returns both a fallback description string and i18n key/params for translation
 */
export function generateEventDescription(
  playerName: string,
  playerId: string,
  previousSnapshot: Record<string, number>,
  newSnapshot: Record<string, number>,
  players: Player[]
): EventDescriptionResult | null {
  const playerCount = players.length;

  // Need at least 2 players for position changes to be meaningful
  if (playerCount < 2) {
    return null;
  }

  const prevPositions = getPositions(previousSnapshot);
  const newPositions = getPositions(newSnapshot);

  const prevPos = prevPositions[playerId] ?? playerCount;
  const newPos = newPositions[playerId] ?? playerCount;

  // Check for ties at first place
  const playersAtFirst = players.filter(p => newPositions[p.id] === 1);
  if (playersAtFirst.length > 1 && newPos === 1 && prevPos !== 1) {
    const otherLeaders = playersAtFirst
      .filter(p => p.id !== playerId)
      .map(p => p.name);
    if (otherLeaders.length === 1) {
      return {
        description: `It's a tie! ${playerName} joined ${otherLeaders[0]} at the top!`,
        descriptionKey: 'tieWithOne',
        descriptionParams: { playerName, otherPlayer: otherLeaders[0] },
      };
    }
    return {
      description: `${playerName} joined the tie for first!`,
      descriptionKey: 'tieWithMany',
      descriptionParams: { playerName },
    };
  }

  // Last to first (most dramatic)
  if (prevPos === playerCount && newPos === 1 && playerCount > 2) {
    return {
      description: `${playerName} rocketed from last to first!`,
      descriptionKey: 'lastToFirst',
      descriptionParams: { playerName },
    };
  }

  // First to last (dramatic fall)
  if (prevPos === 1 && newPos === playerCount && playerCount > 2) {
    return {
      description: `${playerName} tumbled from first to last!`,
      descriptionKey: 'firstToLast',
      descriptionParams: { playerName },
    };
  }

  // Took the lead (not tied)
  if (newPos === 1 && prevPos !== 1) {
    const prevLeader = findPlayerAtPosition(prevPositions, 1, players);
    if (prevLeader && prevLeader !== playerName) {
      return {
        description: `${playerName} snatched the lead from ${prevLeader}!`,
        descriptionKey: 'snatchedLead',
        descriptionParams: { playerName, previousLeader: prevLeader },
      };
    }
    return {
      description: `${playerName} takes the lead!`,
      descriptionKey: 'takesLead',
      descriptionParams: { playerName },
    };
  }

  // Fell to last
  if (newPos === playerCount && prevPos !== playerCount && playerCount > 2) {
    return {
      description: `${playerName} slipped to last place`,
      descriptionKey: 'slippedToLast',
      descriptionParams: { playerName },
    };
  }

  // Big position jump (3+ spots up)
  const jump = prevPos - newPos;
  if (jump >= 3) {
    return {
      description: `${playerName} climbed ${jump} spots!`,
      descriptionKey: 'climbedSpots',
      descriptionParams: { playerName, count: jump },
    };
  }

  // Big position drop (3+ spots down)
  const drop = newPos - prevPos;
  if (drop >= 3) {
    return {
      description: `${playerName} dropped ${drop} spots`,
      descriptionKey: 'droppedSpots',
      descriptionParams: { playerName, count: drop },
    };
  }

  return null; // Not notable enough
}
