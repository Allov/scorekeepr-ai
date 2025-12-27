import { nanoid } from 'nanoid';

/**
 * Generates a short, URL-safe game ID
 */
export function generateGameId(): string {
  return nanoid(10);
}

/**
 * Generates a longer admin token for security
 */
export function generateAdminToken(): string {
  return nanoid(21);
}

/**
 * Gets the viewer URL for a game
 */
export function getViewerUrl(gameId: string): string {
  return `${window.location.origin}/game/${gameId}`;
}

/**
 * Gets the admin URL for a game
 */
export function getAdminUrl(gameId: string, adminToken: string): string {
  return `${window.location.origin}/game/${gameId}/edit/${adminToken}`;
}
