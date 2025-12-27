import { useRef, useLayoutEffect, useState } from 'react';
import type { Player } from '../../firebase/types';
import PlayerCard from './PlayerCard';
import './PlayerList.css';
import './AnimatedPlayerList.css';

interface AnimatedPlayerListProps {
  players: Player[];
  onPlayerTap?: (player: Player) => void;
  claimedPlayerId?: string;
}

interface Position {
  top: number;
}

export default function AnimatedPlayerList({
  players,
  onPlayerTap,
  claimedPlayerId,
}: AnimatedPlayerListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const positionsRef = useRef<Map<string, Position>>(new Map());
  const [animatingIds, setAnimatingIds] = useState<Set<string>>(new Set());

  // Capture positions before render
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const cards = container.querySelectorAll<HTMLElement>('[data-player-id]');
    const newPositions = new Map<string, Position>();

    cards.forEach((card) => {
      const id = card.dataset.playerId;
      if (id) {
        newPositions.set(id, { top: card.offsetTop });
      }
    });

    // On first render, just store positions
    if (positionsRef.current.size === 0) {
      positionsRef.current = newPositions;
      return;
    }

    // Find cards that moved
    const movedIds = new Set<string>();
    cards.forEach((card) => {
      const id = card.dataset.playerId;
      if (!id) return;

      const oldPos = positionsRef.current.get(id);
      const newPos = newPositions.get(id);

      if (oldPos && newPos && oldPos.top !== newPos.top) {
        const deltaY = oldPos.top - newPos.top;

        // Apply inverse transform (FLIP: Invert)
        card.style.transform = `translateY(${deltaY}px)`;
        card.style.transition = 'none';

        movedIds.add(id);
      }
    });

    if (movedIds.size > 0) {
      setAnimatingIds(movedIds);

      // Force reflow
      container.offsetHeight;

      // Animate to final position (FLIP: Play)
      cards.forEach((card) => {
        const id = card.dataset.playerId;
        if (id && movedIds.has(id)) {
          card.style.transition = 'transform 0.4s cubic-bezier(0.2, 0, 0.2, 1)';
          card.style.transform = '';
        }
      });

      // Clean up after animation
      const timeout = setTimeout(() => {
        setAnimatingIds(new Set());
        cards.forEach((card) => {
          card.style.transition = '';
          card.style.transform = '';
        });
      }, 400);

      positionsRef.current = newPositions;
      return () => clearTimeout(timeout);
    }

    positionsRef.current = newPositions;
  }, [players]);

  if (players.length === 0) {
    return (
      <div className="player-list-empty">
        <p>No players yet</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="player-list animated-player-list">
      {players.map((player, index) => {
        const isClaimedPlayer = player.id === claimedPlayerId;
        const isTappable = !!onPlayerTap;

        return (
          <div
            key={player.id}
            data-player-id={player.id}
            className={`animated-player-wrapper ${animatingIds.has(player.id) ? 'animating' : ''} ${isClaimedPlayer ? 'claimed' : ''} ${isTappable ? 'tappable' : ''}`}
            onClick={isTappable ? () => onPlayerTap(player) : undefined}
            role={isTappable ? 'button' : undefined}
            tabIndex={isTappable ? 0 : undefined}
          >
            <PlayerCard
              player={player}
              rank={index + 1}
              isAdmin={false}
            />
          </div>
        );
      })}
    </div>
  );
}
