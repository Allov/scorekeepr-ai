import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { HistoryEntry, Player, SortOrder } from '../../firebase/types';
import './ScoreGraph.css';

interface ScoreGraphProps {
  players: Player[];
  history: HistoryEntry[];
  sortOrder: SortOrder;
}

interface DataPoint {
  index: number;
  scores: Record<string, number>;
}

// Generate consistent colors for players
function getPlayerColor(index: number): string {
  const colors = [
    '#6366f1', // indigo
    '#f43f5e', // rose
    '#10b981', // emerald
    '#f59e0b', // amber
    '#8b5cf6', // violet
    '#06b6d4', // cyan
    '#ec4899', // pink
    '#84cc16', // lime
  ];
  return colors[index % colors.length];
}

export default function ScoreGraph({ players, history, sortOrder }: ScoreGraphProps) {
  const { t } = useTranslation();

  // Build data points from history
  const dataPoints = useMemo((): DataPoint[] => {
    if (history.length === 0) {
      // Just current scores
      return [{
        index: 0,
        scores: Object.fromEntries(players.map((p) => [p.id, p.score])),
      }];
    }

    // Start with initial scores (first snapshot or zeros)
    const points: DataPoint[] = [];

    // Find the earliest snapshot to get initial state
    const firstEntry = history[0];
    const initialScores: Record<string, number> = {};

    // Initialize all players with 0 or their value from first snapshot
    players.forEach((p) => {
      initialScores[p.id] = 0;
    });

    // If first entry has previous value, use that as starting point
    if (firstEntry.action === 'score_change' && firstEntry.playerId) {
      // Reconstruct initial state from first snapshot minus the change
      Object.entries(firstEntry.scoreSnapshot).forEach(([playerId, score]) => {
        if (playerId === firstEntry.playerId) {
          initialScores[playerId] = firstEntry.previousValue as number;
        } else {
          initialScores[playerId] = score;
        }
      });
    }

    points.push({ index: 0, scores: { ...initialScores } });

    // Add each history entry's snapshot for score-related actions
    history.forEach((entry, idx) => {
      if (entry.action === 'score_change' || entry.action === 'bulk_score' || entry.action === 'reset') {
        points.push({
          index: idx + 1,
          scores: { ...entry.scoreSnapshot },
        });
      }
    });

    return points;
  }, [players, history]);

  // Sort players for legend based on sort order
  const sortedPlayers = useMemo(() => {
    const sorted = [...players];
    switch (sortOrder) {
      case 'low-to-high':
        return sorted.sort((a, b) => a.score - b.score);
      case 'high-to-low':
        return sorted.sort((a, b) => b.score - a.score);
      default:
        return sorted; // custom order
    }
  }, [players, sortOrder]);

  // Calculate graph dimensions
  const width = 300;
  const height = 150;
  const padding = { top: 10, right: 10, bottom: 20, left: 35 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  // Find min/max scores for scaling
  const allScores = dataPoints.flatMap((dp) => Object.values(dp.scores));
  const minScore = Math.min(0, ...allScores);
  const maxScore = Math.max(1, ...allScores); // At least 1 to avoid division by 0
  const scoreRange = maxScore - minScore || 1;

  // Scale functions
  const xScale = (index: number) =>
    padding.left + (index / Math.max(1, dataPoints.length - 1)) * graphWidth;
  const yScale = (score: number) =>
    padding.top + graphHeight - ((score - minScore) / scoreRange) * graphHeight;

  // Generate paths for each player
  const playerPaths = useMemo(() => {
    return sortedPlayers.map((player, playerIndex) => {
      const points = dataPoints
        .map((dp, idx) => {
          const score = dp.scores[player.id] ?? 0;
          return `${idx === 0 ? 'M' : 'L'} ${xScale(idx)} ${yScale(score)}`;
        })
        .join(' ');

      return {
        playerId: player.id,
        playerName: player.name,
        path: points,
        color: getPlayerColor(playerIndex),
        currentScore: player.score,
      };
    });
  }, [sortedPlayers, dataPoints]);

  // Y-axis ticks
  const yTicks = useMemo(() => {
    const tickCount = 4;
    const ticks: number[] = [];
    for (let i = 0; i <= tickCount; i++) {
      ticks.push(minScore + (scoreRange * i) / tickCount);
    }
    return ticks;
  }, [minScore, scoreRange]);

  if (dataPoints.length < 2) {
    return (
      <div className="score-graph score-graph-empty">
        <p>{t('scoreGraph.emptyState')}</p>
      </div>
    );
  }

  return (
    <div className="score-graph">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
        {/* Y-axis */}
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="var(--border-color)"
          strokeWidth="1"
        />

        {/* Y-axis ticks and labels */}
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left - 4}
              y1={yScale(tick)}
              x2={padding.left}
              y2={yScale(tick)}
              stroke="var(--border-color)"
              strokeWidth="1"
            />
            <text
              x={padding.left - 6}
              y={yScale(tick)}
              textAnchor="end"
              alignmentBaseline="middle"
              className="graph-tick-label"
            >
              {Math.round(tick)}
            </text>
            {/* Grid line */}
            <line
              x1={padding.left}
              y1={yScale(tick)}
              x2={width - padding.right}
              y2={yScale(tick)}
              stroke="var(--border-color)"
              strokeWidth="0.5"
              strokeDasharray="2,2"
              opacity="0.5"
            />
          </g>
        ))}

        {/* X-axis */}
        <line
          x1={padding.left}
          y1={height - padding.bottom}
          x2={width - padding.right}
          y2={height - padding.bottom}
          stroke="var(--border-color)"
          strokeWidth="1"
        />

        {/* Player lines */}
        {playerPaths.map(({ playerId, path, color }) => (
          <path
            key={playerId}
            d={path}
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Data points */}
        {playerPaths.map(({ playerId, color }) =>
          dataPoints.map((dp, idx) => {
            const score = dp.scores[playerId] ?? 0;
            return (
              <circle
                key={`${playerId}-${idx}`}
                cx={xScale(idx)}
                cy={yScale(score)}
                r="3"
                fill={color}
              />
            );
          })
        )}
      </svg>

      {/* Legend */}
      <div className="score-graph-legend">
        {playerPaths.map(({ playerId, playerName, color, currentScore }) => (
          <div key={playerId} className="legend-item">
            <span className="legend-color" style={{ backgroundColor: color }} />
            <span className="legend-name">{playerName}</span>
            <span className="legend-score">{currentScore}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
