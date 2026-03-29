import { describe, it, expect } from 'vitest';
import { Die } from './Die';

describe('Die', () => {
  it('should create a die with specified sides', () => {
    const d20 = new Die(20);
    expect(d20.sides).toBe(20);
  });

  it('should roll a value between 1 and sides', () => {
    const d6 = new Die(6);
    for (let i = 0; i < 100; i++) {
      const result = d6.roll();
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(6);
    }
  });

  it('should support common die types', () => {
    expect(Die.d4.sides).toBe(4);
    expect(Die.d6.sides).toBe(6);
    expect(Die.d8.sides).toBe(8);
    expect(Die.d10.sides).toBe(10);
    expect(Die.d12.sides).toBe(12);
    expect(Die.d20.sides).toBe(20);
    expect(Die.d100.sides).toBe(100);
  });

  it('should track last roll value', () => {
    const d20 = new Die(20);
    const result = d20.roll();
    expect(d20.lastRoll).toBe(result);
  });

  it('should return string representation', () => {
    const d20 = new Die(20);
    expect(d20.toString()).toBe('d20');
  });
});