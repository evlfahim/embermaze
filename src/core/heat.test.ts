import { describe, it, expect } from 'vitest';
import { heatPressure, heatLevel, DEFAULT_THRESHOLDS } from './heat.ts';

describe('heat pressure', () => {
  it('computes percentage of lit cells', () => {
    expect(heatPressure(0, 100)).toBe(0);
    expect(heatPressure(50, 100)).toBe(50);
    expect(heatPressure(100, 100)).toBe(100);
  });

  it('caps at 100 and handles zero cells', () => {
    expect(heatPressure(150, 100)).toBe(100);
    expect(heatPressure(5, 0)).toBe(0);
  });

  it('maps pressure to levels at thresholds', () => {
    expect(heatLevel(0)).toBe('calm');
    expect(heatLevel(DEFAULT_THRESHOLDS.warning - 0.1)).toBe('calm');
    expect(heatLevel(DEFAULT_THRESHOLDS.warning)).toBe('warning');
    expect(heatLevel(DEFAULT_THRESHOLDS.critical - 0.1)).toBe('warning');
    expect(heatLevel(DEFAULT_THRESHOLDS.critical)).toBe('critical');
    expect(heatLevel(DEFAULT_THRESHOLDS.max - 0.1)).toBe('critical');
    expect(heatLevel(DEFAULT_THRESHOLDS.max)).toBe('maxed');
    expect(heatLevel(100)).toBe('maxed');
  });

  it('respects custom thresholds', () => {
    const t = { warning: 10, critical: 20, max: 30 };
    expect(heatLevel(15, t)).toBe('warning');
    expect(heatLevel(25, t)).toBe('critical');
    expect(heatLevel(30, t)).toBe('maxed');
  });
});
