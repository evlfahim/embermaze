// Seed utilities: daily-date seeds and custom-seed day shifting. Pure, dependency-free.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True if the seed is a YYYY-MM-DD local date. */
export function isDateSeed(seed: string): boolean {
  if (!DATE_RE.test(seed)) return false;
  const d = new Date(`${seed}T00:00:00`);
  return !isNaN(d.getTime());
}

/**
 * Shift a seed by `days`.
 * - Date seeds (YYYY-MM-DD): shift the calendar date.
 * - Custom seeds: maintain a `-dN` day-offset suffix (e.g. "custom" -> "custom-d1"),
 *   so prev/next keeps the custom seed identity while moving through days.
 */
export function shiftSeed(seed: string, days: number): string {
  if (isDateSeed(seed)) {
    const d = new Date(`${seed}T00:00:00`);
    d.setDate(d.getDate() + days);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
  const m = /^(.*)-d(-?\d+)$/.exec(seed);
  const base = m ? m[1] : seed;
  const offset = m ? parseInt(m[2], 10) : 0;
  const next = offset + days;
  return next === 0 ? base : `${base}-d${next}`;
}
