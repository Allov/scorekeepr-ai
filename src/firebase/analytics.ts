import { logEvent } from 'firebase/analytics';
import { analytics } from './config';

function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  if (analytics) {
    logEvent(analytics, eventName, params);
  }
}

// Game lifecycle events
export function trackGameCreated(playerCount: number) {
  trackEvent('game_created', { player_count: playerCount });
}

export function trackGameViewed(gameId: string) {
  trackEvent('game_viewed', { game_id: gameId });
}

export function trackGameAdminOpened(gameId: string) {
  trackEvent('game_admin_opened', { game_id: gameId });
}

// Score events
export function trackScoreUpdated(delta: number) {
  trackEvent('score_updated', {
    delta,
    is_positive: delta > 0,
  });
}

export function trackScoresReset(playerCount: number) {
  trackEvent('scores_reset', { player_count: playerCount });
}

export function trackBulkScoreUpdate(playerCount: number) {
  trackEvent('bulk_score_update', { player_count: playerCount });
}

export function trackUndoAction() {
  trackEvent('undo_action');
}

// Player management events
export function trackPlayerAdded() {
  trackEvent('player_added');
}

export function trackPlayerRemoved() {
  trackEvent('player_removed');
}

export function trackPlayerRenamed() {
  trackEvent('player_renamed');
}

export function trackPlayersReordered() {
  trackEvent('players_reordered');
}

// Sort events
export function trackSortOrderChanged(sortOrder: string) {
  trackEvent('sort_order_changed', { sort_order: sortOrder });
}

// Share events
export function trackLinkCopied(linkType: 'viewer' | 'admin') {
  trackEvent('link_copied', { link_type: linkType });
}

export function trackNativeShare(shareType: 'viewer' | 'admin') {
  trackEvent('native_share', { share_type: shareType });
}

// Navigation events
export function trackRecentGameClicked() {
  trackEvent('recent_game_clicked');
}

export function trackCreateAnotherGame() {
  trackEvent('create_another_game');
}

// Game name events
export function trackGameRenamed() {
  trackEvent('game_renamed');
}
