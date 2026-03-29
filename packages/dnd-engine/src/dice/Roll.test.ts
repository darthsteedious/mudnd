import { describe, it, expect, vi } from 'vitest';
import { Roll, RollResult } from './Roll';
import { Die } from './Die';

describe('Roll', () => {
  it('should create a roll with die and modifiers', () => {
    const roll = new Roll({
      dice: [{ count: 2, die: Die.d6 }],
      modifier: 3
    });
    expect(roll.totalDice).toBe(2);
    expect(roll.modifier).toBe(3);
  });

  it('should roll and return result with total', () => {
    const roll = new Roll({
      dice: [{ count: 1, die: new Die(20) }],
      modifier: 5
    });
    const result = roll.execute();
    expect(result.total).toBeGreaterThanOrEqual(6);
    expect(result.total).toBeLessThanOrEqual(25);
    expect(result.rolls).toHaveLength(1);
    expect(result.modifier).toBe(5);
  });

  it('should support advantage (roll twice, take higher)', () => {
    const roll = new Roll({
      dice: [{ count: 1, die: new Die(20) }],
      advantage: true
    });
    const result = roll.execute();
    expect(result.rolls.length).toBe(2);
    expect(result.total).toBe(Math.max(...result.rolls) + result.modifier);
  });

  it('should support disadvantage (roll twice, take lower)', () => {
    const roll = new Roll({
      dice: [{ count: 1, die: new Die(20) }],
      disadvantage: true
    });
    const result = roll.execute();
    expect(result.rolls.length).toBe(2);
    expect(result.total).toBe(Math.min(...result.rolls) + result.modifier);
  });

  it('should track critical hits on natural 20', () => {
    const d20 = new Die(20);
    // Mock to return 20
    vi.spyOn(d20, 'roll').mockReturnValue(20);

    const roll = new Roll({
      dice: [{ count: 1, die: d20 }]
    });
    const result = roll.execute();
    expect(result.isCriticalHit).toBe(true);
    expect(result.isCriticalMiss).toBe(false);

    vi.restoreAllMocks();
  });

  it('should track critical misses on natural 1', () => {
    const d20 = new Die(20);
    vi.spyOn(d20, 'roll').mockReturnValue(1);

    const roll = new Roll({
      dice: [{ count: 1, die: d20 }]
    });
    const result = roll.execute();
    expect(result.isCriticalMiss).toBe(true);
    expect(result.isCriticalHit).toBe(false);

    vi.restoreAllMocks();
  });

  it('should support multiple dice types in one roll', () => {
    const roll = new Roll({
      dice: [
        { count: 2, die: Die.d6 },
        { count: 1, die: Die.d4 }
      ],
      modifier: 2
    });
    const result = roll.execute();
    expect(result.rolls).toHaveLength(3); // 2d6 + 1d4
    expect(result.total).toBe(result.rolls.reduce((a, b) => a + b, 0) + 2);
  });

  it('should parse roll notation', () => {
    expect(Roll.parse('2d6+3')).toEqual({
      dice: [{ count: 2, die: expect.any(Die) }],
      modifier: 3,
      advantage: false,
      disadvantage: false
    });

    expect(Roll.parse('d20')).toEqual({
      dice: [{ count: 1, die: expect.any(Die) }],
      modifier: 0,
      advantage: false,
      disadvantage: false
    });

    expect(Roll.parse('1d8-2')).toEqual({
      dice: [{ count: 1, die: expect.any(Die) }],
      modifier: -2,
      advantage: false,
      disadvantage: false
    });
  });
});