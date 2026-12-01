import { describe, it, expect } from 'vitest';
import { hashString, mulberry32, createRng, rngInt } from './rng.ts';

describe('rng', () => {
  it('hashString is deterministic and differs for different seeds', () => {
    expect(hashString('2026-12-01')).toBe(hashString('2026-12-01'));
    expect(hashString('2026-12-01')).not.toBe(hashString('2026-12-02'));
  });

  it('mulberry32 produces values in [0,1)', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('createRng is deterministic for the same seed', () => {
    const a = createRng('daily-seed-2026-12-01');
    const b = createRng('daily-seed-2026-12-01');
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('rngInt stays within bounds', () => {
    const rng = createRng('x');
    for (let i = 0; i < 500; i++) {
      const v = rngInt(rng, 3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
      expect(Number.isInteger(v)).toBe(true);
    }
  });
});
