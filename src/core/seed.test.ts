import { describe, it, expect } from 'vitest';
import { shiftSeed, isDateSeed } from './seed.ts';

describe('shiftSeed', () => {
  it('shifts date seeds by calendar days', () => {
    expect(shiftSeed('2026-12-01', 1)).toBe('2026-12-02');
    expect(shiftSeed('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftSeed('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('preserves custom seeds via a day-offset suffix', () => {
    expect(shiftSeed('custom', 1)).toBe('custom-d1');
    expect(shiftSeed('custom-d1', 1)).toBe('custom-d2');
    expect(shiftSeed('custom-d2', -1)).toBe('custom-d1');
    expect(shiftSeed('custom-d1', -1)).toBe('custom');
    expect(shiftSeed('custom-d2', -2)).toBe('custom');
  });

  it('isDateSeed validates date format', () => {
    expect(isDateSeed('2026-12-01')).toBe(true);
    expect(isDateSeed('custom')).toBe(false);
    expect(isDateSeed('2026-13-01')).toBe(false);
  });
});
