import { useEffect, useState, useMemo } from 'react';
import type { Game } from '../firebase/types';
import { subscribeToGame } from '../firebase/firestore';

interface UseGameRealtimeResult {
  game: Game | null;
  sortedPlayers: Game['players'];
  loading: boolean;
  error: Error | null;
}

/**
 * Hook for real-time game updates with sorted players
 */
export function useGameRealtime(gameId: string | undefined): UseGameRealtimeResult {
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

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
        setGame(updatedGame);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [gameId]);

  // Memoize sorted players to avoid re-sorting on every render
  const sortedPlayers = useMemo(() => {
    if (!game) return [];
    return [...game.players].sort((a, b) => b.score - a.score);
  }, [game]);

  return { game, sortedPlayers, loading, error };
}
