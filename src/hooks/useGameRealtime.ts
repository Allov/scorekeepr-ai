import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import type { Game, Player } from '../firebase/types';
import { subscribeToGame } from '../firebase/firestore';

interface PendingUpdate {
  playerId: string;
  optimisticScore: number;
  originalScore: number;
}

interface UseGameRealtimeResult {
  game: Game | null;
  /** Players sorted by score (highest first) - for viewer display */
  sortedPlayers: Game['players'];
  /** Players in their stored order - for admin drag-and-drop */
  orderedPlayers: Game['players'];
  loading: boolean;
  error: Error | null;
  pendingUpdates: Map<string, PendingUpdate>;
  applyOptimisticUpdate: (playerId: string, newScore: number) => void;
  confirmUpdate: (playerId: string) => void;
  rollbackUpdate: (playerId: string) => void;
}

/**
 * Hook for real-time game updates with sorted players and optimistic update support
 */
export function useGameRealtime(gameId: string | undefined): UseGameRealtimeResult {
  const [serverGame, setServerGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [pendingUpdates, setPendingUpdates] = useState<Map<string, PendingUpdate>>(new Map());

  // Keep track of the server game for rollbacks
  const serverGameRef = useRef<Game | null>(null);

  useEffect(() => {
    if (!gameId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToGame(
      gameId,
      (updatedGame) => {
        setServerGame(updatedGame);
        serverGameRef.current = updatedGame;
        setLoading(false);

        // Clear pending updates that have been confirmed by server
        if (updatedGame) {
          setPendingUpdates((prev) => {
            const newPending = new Map(prev);
            for (const [playerId, update] of prev) {
              const serverPlayer = updatedGame.players.find(p => p.id === playerId);
              if (serverPlayer && serverPlayer.score === update.optimisticScore) {
                // Server confirmed the update
                newPending.delete(playerId);
              }
            }
            return newPending;
          });
        }
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [gameId]);

  // Apply optimistic update immediately
  const applyOptimisticUpdate = useCallback((playerId: string, newScore: number) => {
    if (!serverGameRef.current) return;

    const player = serverGameRef.current.players.find(p => p.id === playerId);
    if (!player) return;

    setPendingUpdates((prev) => {
      const newPending = new Map(prev);
      newPending.set(playerId, {
        playerId,
        optimisticScore: newScore,
        originalScore: prev.get(playerId)?.originalScore ?? player.score,
      });
      return newPending;
    });
  }, []);

  // Confirm update (called when server confirms)
  const confirmUpdate = useCallback((playerId: string) => {
    setPendingUpdates((prev) => {
      const newPending = new Map(prev);
      newPending.delete(playerId);
      return newPending;
    });
  }, []);

  // Rollback update (called when server rejects)
  const rollbackUpdate = useCallback((playerId: string) => {
    setPendingUpdates((prev) => {
      const newPending = new Map(prev);
      newPending.delete(playerId);
      return newPending;
    });
  }, []);

  // Merge server game with optimistic updates
  const game = useMemo((): Game | null => {
    if (!serverGame) return null;
    if (pendingUpdates.size === 0) return serverGame;

    const optimisticPlayers: Player[] = serverGame.players.map((player) => {
      const pending = pendingUpdates.get(player.id);
      if (pending) {
        return { ...player, score: pending.optimisticScore };
      }
      return player;
    });

    return { ...serverGame, players: optimisticPlayers };
  }, [serverGame, pendingUpdates]);

  // Memoize sorted players based on game's sortOrder setting
  const sortedPlayers = useMemo(() => {
    if (!game) return [];
    switch (game.sortOrder) {
      case 'low-to-high':
        return [...game.players].sort((a, b) => a.score - b.score);
      case 'custom':
        return game.players; // Use the admin's custom order
      case 'high-to-low':
      default:
        return [...game.players].sort((a, b) => b.score - a.score);
    }
  }, [game]);

  // Players in their stored order (for admin drag-and-drop)
  const orderedPlayers = useMemo(() => {
    if (!game) return [];
    return game.players;
  }, [game]);

  return {
    game,
    sortedPlayers,
    orderedPlayers,
    loading,
    error,
    pendingUpdates,
    applyOptimisticUpdate,
    confirmUpdate,
    rollbackUpdate,
  };
}
