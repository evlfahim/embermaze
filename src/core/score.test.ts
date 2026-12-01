import { describe, it, expect } from 'vitest';
import { scoreRun, formatTime } from './score.ts';

describe('scoreRun', () => {
  it('rewards fast wins', () => {
    expect(scoreRun({ won: true, timeMs: 5000, heat: 10 })).toBeGreaterThan(scoreRun({ won: true, timeMs: 30000, heat: 10 }));
  });
  it('penalizes heat', () => {
    expect(scoreRun({ won: true, timeMs: 10000, heat: 20 })).toBeGreaterThan(scoreRun({ won: true, timeMs: 10000, heat: 80 }));
  });
  it('never goes negative', () => {
    expect(scoreRun({ won: true, timeMs: 600000, heat: 100 })).toBe(0);
    expect(scoreRun({ won: false, timeMs: 600000, heat: 100 })).toBe(0);
  });
  it('loss scores less than win at same time', () => {
    expect(scoreRun({ won: false, timeMs: 10000, heat: 50 })).toBeLessThan(scoreRun({ won: true, timeMs: 10000, heat: 50 }));
  });
});

describe('formatTime', () => {
  it('formats sub-minute times', () => {
    expect(formatTime(12300)).toBe('12.3s');
  });
  it('formats minutes', () => {
    expect(formatTime(65000)).toBe('1m 05.0s');
  });
});
