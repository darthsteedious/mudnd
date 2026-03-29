import { describe, it, expect } from 'vitest';
import { Level } from './Level';

describe('Level', () => {
  it('should create a level with experience', () => {
    const level = new Level(5, 6500);
    expect(level.level).toBe(5);
    expect(level.experience).toBe(6500);
  });

  it('should calculate proficiency bonus by level', () => {
    expect(Level.proficiencyBonus(1)).toBe(2);
    expect(Level.proficiencyBonus(4)).toBe(2);
    expect(Level.proficiencyBonus(5)).toBe(3);
    expect(Level.proficiencyBonus(8)).toBe(3);
    expect(Level.proficiencyBonus(9)).toBe(4);
    expect(Level.proficiencyBonus(12)).toBe(4);
    expect(Level.proficiencyBonus(13)).toBe(5);
    expect(Level.proficiencyBonus(16)).toBe(5);
    expect(Level.proficiencyBonus(17)).toBe(6);
    expect(Level.proficiencyBonus(20)).toBe(6);
  });

  it('should calculate XP thresholds for next level', () => {
    expect(Level.xpThreshold(1)).toBe(0);
    expect(Level.xpThreshold(2)).toBe(300);
    expect(Level.xpThreshold(3)).toBe(900);
    expect(Level.xpThreshold(5)).toBe(6500);
    expect(Level.xpThreshold(20)).toBe(355000);
  });

  it('should determine level from XP', () => {
    expect(Level.levelFromXP(0)).toBe(1);
    expect(Level.levelFromXP(300)).toBe(2);
    expect(Level.levelFromXP(900)).toBe(3);
    expect(Level.levelFromXP(6500)).toBe(5);
    expect(Level.levelFromXP(355000)).toBe(20);
    expect(Level.levelFromXP(1000000)).toBe(20); // Capped
  });

  it('should track XP to next level', () => {
    const level = new Level(1, 0);
    expect(level.xpToNextLevel).toBe(300);

    const level5 = new Level(5, 6500);
    expect(level5.xpToNextLevel).toBe(14000 - 6500); // Level 6 threshold minus current XP
  });

  it('should calculate hit dice by level', () => {
    const level = new Level(5, 6500);
    expect(level.hitDiceCount).toBe(5);
  });

  it('should add experience and check for level up', () => {
    const level = new Level(1, 0);
    const didLevelUp = level.addExperience(350);
    expect(didLevelUp).toBe(true);
    expect(level.level).toBe(2);
  });

  it('should not level up past 20', () => {
    const level = new Level(20, 355000);
    const didLevelUp = level.addExperience(10000);
    expect(didLevelUp).toBe(false);
    expect(level.level).toBe(20);
  });
});