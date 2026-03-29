import { describe, it, expect, vi } from 'vitest';
import { DiceBag } from './DiceBag';
import { Die } from './Die';

describe('DiceBag', () => {
  it('should create a dice bag with dice', () => {
    const bag = new DiceBag();
    bag.addDie('d6', Die.d6, 5);
    expect(bag.count('d6')).toBe(5);
  });

  it('should roll specific dice from bag', () => {
    const bag = new DiceBag();
    bag.addDie('d20', Die.d20, 1);

    const result = bag.roll('d20');
    expect(result.rolls).toHaveLength(1);
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.total).toBeLessThanOrEqual(20);
  });

  it('should roll multiple dice at once', () => {
    const bag = new DiceBag();
    bag.addDie('d6', Die.d6, 10);

    const result = bag.roll('d6', 3);
    expect(result.rolls).toHaveLength(3);
  });

  it('should track all rolls for logging', () => {
    const bag = new DiceBag();
    bag.addDie('d20', Die.d20, 1);

    bag.roll('d20');
    bag.roll('d20');
    bag.roll('d20');

    expect(bag.history).toHaveLength(3);
  });

  it('should clear history', () => {
    const bag = new DiceBag();
    bag.addDie('d20', Die.d20, 1);

    bag.roll('d20');
    bag.roll('d20');
    expect(bag.history).toHaveLength(2);

    bag.clearHistory();
    expect(bag.history).toHaveLength(0);
  });

  it('should throw if rolling dice not in bag', () => {
    const bag = new DiceBag();
    expect(() => bag.roll('d20')).toThrow('No d20 in dice bag');
  });

  it('should throw if rolling more dice than available', () => {
    const bag = new DiceBag();
    bag.addDie('d6', Die.d6, 2);
    expect(() => bag.roll('d6', 5)).toThrow('Not enough d6 in bag');
  });

  it('should use seeded random for deterministic rolls', () => {
    const bag1 = new DiceBag(12345);
    const bag2 = new DiceBag(12345);

    bag1.addDie('d20', new Die(20), 1);
    bag2.addDie('d20', new Die(20), 1);

    const result1 = bag1.roll('d20');
    const result2 = bag2.roll('d20');

    expect(result1.total).toBe(result2.total);
  });
});