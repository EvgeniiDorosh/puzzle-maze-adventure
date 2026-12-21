/**
 * Central tuning values (brief §3, §5). Change values here, not in game or rendering code.
 * All values are provisional until they are checked in play.
 */
export const TUNING = {
  tileSizePx: 32,
  maxCellSizePx: 64,
  stepDurationMs: 150,
  fogRevealRadius: 1,
  maxStars: 5,
  minStars: 1,
  backgroundColor: '#1b1b2f',
} as const;
