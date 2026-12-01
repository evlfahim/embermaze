// Heat pressure rules. Pure, dependency-free.

export interface HeatThresholds {
  warning: number; // percent 0-100
  critical: number; // percent 0-100
  max: number; // percent 0-100, game over at/above this
}

export const DEFAULT_THRESHOLDS: HeatThresholds = {
  warning: 30,
  critical: 55,
  max: 75,
};

export type HeatLevel = 'calm' | 'warning' | 'critical' | 'maxed';

export function heatPressure(litCount: number, totalCells: number): number {
  if (totalCells <= 0) return 0;
  return Math.min(100, (litCount / totalCells) * 100);
}

export function heatLevel(pressure: number, thresholds: HeatThresholds = DEFAULT_THRESHOLDS): HeatLevel {
  if (pressure >= thresholds.max) return 'maxed';
  if (pressure >= thresholds.critical) return 'critical';
  if (pressure >= thresholds.warning) return 'warning';
  return 'calm';
}
