// Run scoring rules. Pure, dependency-free.

export interface ScoreInput {
  won: boolean;
  timeMs: number;
  /** Heat pressure percent 0-100 at end of run. */
  heat: number;
}

/**
 * Score for a run. Winning is worth up to 1000, reduced by elapsed time
 * and heat pressure. Losing yields a small consolation score.
 */
export function scoreRun(input: ScoreInput): number {
  const timeSec = Math.max(0, input.timeMs) / 1000;
  const heat = Math.min(100, Math.max(0, input.heat));
  if (input.won) {
    return Math.max(0, Math.round(1000 - timeSec * 15 - heat * 3));
  }
  return Math.max(0, Math.round(300 - timeSec * 5 - heat * 1.5));
}

/** Format milliseconds as a compact time string, e.g. "12.3s" or "1m 05.2s". */
export function formatTime(ms: number): string {
  const total = Math.max(0, ms) / 1000;
  if (total < 60) return `${total.toFixed(1)}s`;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}m ${s.toFixed(1).padStart(4, '0')}s`;
}
