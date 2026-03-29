import { describe, it, expect } from 'vitest';
import { AbilityScores } from './AbilityScores';

describe('AbilityScores', () => {
  it('should create ability scores with default values', () => {
    const scores = new AbilityScores();
    expect(scores.strength).toBe(10);
    expect(scores.dexterity).toBe(10);
    expect(scores.constitution).toBe(10);
    expect(scores.intelligence).toBe(10);
    expect(scores.wisdom).toBe(10);
    expect(scores.charisma).toBe(10);
  });

  it('should create ability scores with custom values', () => {
    const scores = new AbilityScores({
      strength: 16,
      dexterity: 14,
      constitution: 12,
      intelligence: 10,
      wisdom: 8,
      charisma: 15
    });
    expect(scores.strength).toBe(16);
    expect(scores.dexterity).toBe(14);
  });

  it('should calculate modifier correctly', () => {
    expect(AbilityScores.modifier(1)).toBe(-5);
    expect(AbilityScores.modifier(10)).toBe(0);
    expect(AbilityScores.modifier(20)).toBe(5);
    expect(AbilityScores.modifier(15)).toBe(2);
  });

  it('should get modifier for specific ability', () => {
    const scores = new AbilityScores({ strength: 18, dexterity: 8 });
    expect(scores.getModifier('strength')).toBe(4);
    expect(scores.getModifier('dexterity')).toBe(-1);
  });

  it('should get and set individual scores', () => {
    const scores = new AbilityScores();
    scores.setScore('strength', 16);
    expect(scores.getScore('strength')).toBe(16);
  });

  it('should throw error for score below 1', () => {
    const scores = new AbilityScores();
    expect(() => scores.setScore('strength', 0)).toThrow('Ability score must be at least 1');
    expect(() => scores.setScore('strength', -5)).toThrow('Ability score must be at least 1');
  });

  it('should throw error for score above 30', () => {
    const scores = new AbilityScores();
    expect(() => scores.setScore('strength', 31)).toThrow('Ability score cannot exceed 30');
    expect(() => scores.setScore('strength', 100)).toThrow('Ability score cannot exceed 30');
  });

  it('should iterate over all abilities', () => {
    const scores = new AbilityScores({ strength: 14, dexterity: 12 });
    const entries = scores.entries();
    expect(entries).toHaveLength(6);
    expect(entries.find(e => e.ability === 'strength')?.value).toBe(14);
  });

  it('should calculate point buy cost', () => {
    expect(AbilityScores.pointBuyCost(8)).toBe(0);
    expect(AbilityScores.pointBuyCost(10)).toBe(2);
    expect(AbilityScores.pointBuyCost(15)).toBe(9);
    expect(AbilityScores.pointBuyCost(16)).toBe(12); // Over 15 costs more
  });

  it('should validate standard point buy', () => {
    const scores = new AbilityScores({
      strength: 15,
      dexterity: 14,
      constitution: 13,
      intelligence: 12,
      wisdom: 10,
      charisma: 8
    });
    expect(scores.pointBuyTotal()).toBeLessThanOrEqual(27);
  });

  it('should serialize to and from data', () => {
    const original = new AbilityScores({
      strength: 16,
      dexterity: 14,
      constitution: 12,
      intelligence: 10,
      wisdom: 8,
      charisma: 15
    });
    const data = original.toData();
    const restored = AbilityScores.fromData(data);
    expect(restored.strength).toBe(16);
    expect(restored.dexterity).toBe(14);
  });
});