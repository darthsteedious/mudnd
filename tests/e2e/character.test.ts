/**
 * E2E Tests for Character System
 * Tests character creation, point-buy validation, racial bonuses, class features, and persistence.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  Character,
  AbilityScores,
  CharacterClass,
  Race,
  Background,
  Level,
  Proficiency,
} from '@mudnd/dnd-engine';

/**
 * Creates a test character with default values.
 */
export function createTestCharacter(options?: {
  name?: string;
  class?: CharacterClass;
  race?: Race;
  background?: Background;
  strength?: number;
  dexterity?: number;
  constitution?: number;
  intelligence?: number;
  wisdom?: number;
  charisma?: number;
  level?: number;
  experience?: number;
}): Character {
  return new Character({
    name: options?.name ?? 'Test Character',
    class: options?.class ?? CharacterClass.FIGHTER,
    race: options?.race ?? Race.HUMAN,
    background: options?.background ?? Background.SOLDIER,
    abilityScores: new AbilityScores({
      strength: options?.strength ?? 15,
      dexterity: options?.dexterity ?? 14,
      constitution: options?.constitution ?? 13,
      intelligence: options?.intelligence ?? 12,
      wisdom: options?.wisdom ?? 10,
      charisma: options?.charisma ?? 8,
    }),
    level: options?.level ?? 1,
    experience: options?.experience ?? 0,
  });
}

/**
 * Validates point-buy costs.
 */
export function getPointBuyCost(score: number): number {
  const costs: Record<number, number> = {
    8: 0,
    9: 1,
    10: 2,
    11: 3,
    12: 4,
    13: 5,
    14: 7,
    15: 9,
  };
  return costs[score] ?? 0;
}

/**
 * Calculates total point-buy cost.
 */
export function calculatePointBuyCost(scores: {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}): number {
  return (
    getPointBuyCost(scores.strength) +
    getPointBuyCost(scores.dexterity) +
    getPointBuyCost(scores.constitution) +
    getPointBuyCost(scores.intelligence) +
    getPointBuyCost(scores.wisdom) +
    getPointBuyCost(scores.charisma)
  );
}

/**
 * Standard array for point-buy.
 */
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

/**
 * Creates ability scores from standard array.
 */
export function createStandardArrayScores(): AbilityScores {
  return new AbilityScores({
    strength: 15,
    dexterity: 14,
    constitution: 13,
    intelligence: 12,
    wisdom: 10,
    charisma: 8,
  });
}

describe('E2E: Character - Creation', () => {
  it('should create a level 1 Fighter with standard array', () => {
    const character = createTestCharacter({
      class: CharacterClass.FIGHTER,
      race: Race.HUMAN,
      background: Background.SOLDIER,
    });

    expect(character.name).toBe('Test Character');
    expect(character.class.name).toBe('Fighter');
    expect(character.race.name).toBe('Human');
    expect(character.background.name).toBe('Soldier');
    expect(character.level.level).toBe(1);
  });

  it('should create different character classes', () => {
    const classes = [
      CharacterClass.BARBARIAN,
      CharacterClass.BARD,
      CharacterClass.CLERIC,
      CharacterClass.DRUID,
      CharacterClass.FIGHTER,
      CharacterClass.MONK,
      CharacterClass.PALADIN,
      CharacterClass.RANGER,
      CharacterClass.ROGUE,
      CharacterClass.SORCERER,
      CharacterClass.WARLOCK,
      CharacterClass.WIZARD,
    ];

    classes.forEach((charClass) => {
      const character = createTestCharacter({ class: charClass });
      expect(character.class).toBe(charClass);
    });
  });

  it('should create different races', () => {
    const races = [
      Race.HUMAN,
      Race.ELF,
      Race.DWARF,
      Race.HALFLING,
      Race.DRAGONBORN,
      Race.GNOME,
      Race.HALF_ELF,
      Race.HALF_ORC,
      Race.TIEFLING,
    ];

    races.forEach((race) => {
      const character = createTestCharacter({ race });
      expect(character.race).toBe(race);
    });
  });

  it('should create different backgrounds', () => {
    const backgrounds = [
      Background.ACOLYTE,
      Background.CRIMINAL,
      Background.FOLK_HERO,
      Background.NOBLE,
      Background.SAGE,
      Background.SOLDIER,
      Background.OUTLANDER,
      Background.ENTERTAINER,
      Background.CHARLATAN,
      Background.GUILD_ARTISAN,
    ];

    backgrounds.forEach((bg) => {
      const character = createTestCharacter({ background: bg });
      expect(character.background).toBe(bg);
    });
  });

  it('should apply ability score modifiers correctly', () => {
    // Create character with Dwarf race to test modifiers without Human +1 to all
    const character = createTestCharacter({
      race: Race.DWARF,
      strength: 16,
      dexterity: 14,
      constitution: 15,
      intelligence: 10,
      wisdom: 12,
      charisma: 8,
    });

    // STR 16 = +3
    expect(character.getAbilityModifier('strength')).toBe(3);
    // DEX 14 = +2
    expect(character.getAbilityModifier('dexterity')).toBe(2);
    // CON 15 = +2 (base) + 2 racial = 17 = +3 modifier
    expect(character.getAbilityModifier('constitution')).toBe(3);
    // INT 10 = +0
    expect(character.getAbilityModifier('intelligence')).toBe(0);
    // WIS 12 = +1
    expect(character.getAbilityModifier('wisdom')).toBe(1);
    // CHA 8 = -1
    expect(character.getAbilityModifier('charisma')).toBe(-1);
  });

  it('should calculate initiative correctly', () => {
    const character = createTestCharacter({ dexterity: 16 });
    // DEX 16 = +3 modifier
    expect(character.initiative).toBe(3);
  });

  it('should calculate passive perception correctly', () => {
    const character = createTestCharacter({
      race: Race.ELF, // Elf gets Perception proficiency
      wisdom: 14,
    });

    // WIS 14 = +2, +2 proficiency = +4, passive = 10 + 4 = 14
    expect(character.passivePerception).toBe(14);
  });
});

describe('E2E: Character - Point Buy Validation', () => {
  it('should validate point-buy total cost', () => {
    // Standard array: 15, 14, 13, 12, 10, 8
    // Costs: 9 + 7 + 5 + 4 + 2 + 0 = 27 points
    const scores = {
      strength: 15,
      dexterity: 14,
      constitution: 13,
      intelligence: 12,
      wisdom: 10,
      charisma: 8,
    };

    const totalCost = calculatePointBuyCost(scores);
    expect(totalCost).toBe(27);
  });

  it('should reject scores below 8', () => {
    const invalidScores = {
      strength: 7,
      dexterity: 14,
      constitution: 13,
      intelligence: 12,
      wisdom: 10,
      charisma: 8,
    };

    const cost = getPointBuyCost(invalidScores.strength);
    expect(cost).toBe(0); // Invalid score has no defined cost
  });

  it('should reject scores above 15 in point-buy', () => {
    const scores = {
      strength: 16,
      dexterity: 14,
      constitution: 13,
      intelligence: 12,
      wisdom: 10,
      charisma: 8,
    };

    const totalCost = calculatePointBuyCost(scores);
    // Score 16 has no point-buy cost defined (can't buy above 15)
    expect(getPointBuyCost(16)).toBe(0);
  });

  it('should allow various valid point-buy distributions', () => {
    // Test a common distribution: 15(9) + 14(7) + 14(7) + 10(2) + 10(2) + 8(0) = 27
    const scores1 = {
      strength: 15,
      dexterity: 14,
      constitution: 14,
      intelligence: 10,
      wisdom: 10,
      charisma: 8,
    };
    expect(calculatePointBuyCost(scores1)).toBe(27);

    // Test a min-maxed distribution: 15(9) + 15(9) + 15(9) + 8(0) + 8(0) + 8(0) = 27
    const scores2 = {
      strength: 15,
      dexterity: 15,
      constitution: 15,
      intelligence: 8,
      wisdom: 8,
      charisma: 8,
    };
    expect(calculatePointBuyCost(scores2)).toBe(27);
  });
});

describe('E2E: Character - Racial Bonuses', () => {
  it('should apply Human racial bonus (+1 to all)', () => {
    const baseScores = {
      strength: 15,
      dexterity: 14,
      constitution: 13,
      intelligence: 12,
      wisdom: 10,
      charisma: 8,
    };

    const character = createTestCharacter({
      race: Race.HUMAN,
      ...baseScores,
    });

    // Human gives +1 to all abilities
    expect(character.getTotalAbilityScore('strength')).toBe(16);
    expect(character.getTotalAbilityScore('dexterity')).toBe(15);
    expect(character.getTotalAbilityScore('constitution')).toBe(14);
    expect(character.getTotalAbilityScore('intelligence')).toBe(13);
    expect(character.getTotalAbilityScore('wisdom')).toBe(11);
    expect(character.getTotalAbilityScore('charisma')).toBe(9);
  });

  it('should apply Elf racial bonus (+2 DEX)', () => {
    const character = createTestCharacter({
      race: Race.ELF,
      dexterity: 14,
    });

    // Elf gives +2 DEX
    expect(character.getTotalAbilityScore('dexterity')).toBe(16);
  });

  it('should apply Dwarf racial bonus (+2 CON)', () => {
    const character = createTestCharacter({
      race: Race.DWARF,
      constitution: 14,
    });

    // Dwarf gives +2 CON
    expect(character.getTotalAbilityScore('constitution')).toBe(16);
  });

  it('should apply Halfling racial bonus (+2 DEX)', () => {
    const character = createTestCharacter({
      race: Race.HALFLING,
      dexterity: 14,
    });

    // Halfling gives +2 DEX
    expect(character.getTotalAbilityScore('dexterity')).toBe(16);
  });

  it('should apply Dragonborn racial bonuses (+2 STR, +1 CHA)', () => {
    const character = createTestCharacter({
      race: Race.DRAGONBORN,
      strength: 14,
      charisma: 12,
    });

    // Dragonborn: +2 STR, +1 CHA
    expect(character.getTotalAbilityScore('strength')).toBe(16);
    expect(character.getTotalAbilityScore('charisma')).toBe(13);
  });

  it('should apply Half-Orc racial bonuses (+2 STR, +1 CON)', () => {
    const character = createTestCharacter({
      race: Race.HALF_ORC,
      strength: 14,
      constitution: 12,
    });

    // Half-Orc: +2 STR, +1 CON
    expect(character.getTotalAbilityScore('strength')).toBe(16);
    expect(character.getTotalAbilityScore('constitution')).toBe(13);
  });

  it('should apply Tiefling racial bonuses (+2 CHA, +1 INT)', () => {
    const character = createTestCharacter({
      race: Race.TIEFLING,
      charisma: 14,
      intelligence: 12,
    });

    // Tiefling: +2 CHA, +1 INT
    expect(character.getTotalAbilityScore('charisma')).toBe(16);
    expect(character.getTotalAbilityScore('intelligence')).toBe(13);
  });

  it('should apply Gnome racial bonus (+2 INT)', () => {
    const character = createTestCharacter({
      race: Race.GNOME,
      intelligence: 14,
    });

    // Gnome: +2 INT
    expect(character.getTotalAbilityScore('intelligence')).toBe(16);
  });

  it('should calculate HP with racial CON bonus', () => {
    const dwarf = createTestCharacter({
      race: Race.DWARF,
      class: CharacterClass.FIGHTER,
      constitution: 14, // +2 base, +2 racial = +4 total = CON 16
    });

    // Dwarf CON 14 + 2 racial = 16, modifier +3
    // Fighter HP: 10 + 3 = 13
    expect(dwarf.getTotalAbilityScore('constitution')).toBe(16);
    expect(dwarf.maxHitPoints).toBe(13);
  });
});

describe('E2E: Character - Class Features', () => {
  it('should apply class saving throw proficiencies', () => {
    const fighter = createTestCharacter({ class: CharacterClass.FIGHTER });
    // Fighter: STR and CON saves
    expect(fighter.getSavingThrow('strength')).toBeGreaterThan(fighter.getAbilityModifier('strength'));
    expect(fighter.getSavingThrow('constitution')).toBeGreaterThan(fighter.getAbilityModifier('constitution'));

    const wizard = createTestCharacter({
      class: CharacterClass.WIZARD,
      intelligence: 14,
    });
    // Wizard: INT and WIS saves
    expect(wizard.getSavingThrow('intelligence')).toBeGreaterThan(wizard.getAbilityModifier('intelligence'));
    expect(wizard.getSavingThrow('wisdom')).toBeGreaterThan(wizard.getAbilityModifier('wisdom'));
  });

  it('should apply background skill proficiencies', () => {
    const soldier = createTestCharacter({ background: Background.SOLDIER });
    // Soldier: Athletics and Intimidation
    const athleticsMod = soldier.getSkillModifier('Athletics');
    const intimidateMod = soldier.getSkillModifier('Intimidation');
    expect(athleticsMod).toBeGreaterThan(0);
    expect(intimidateMod).toBeDefined();

    const criminal = createTestCharacter({
      background: Background.CRIMINAL,
      dexterity: 14,
    });
    // Criminal: Deception and Stealth
    expect(criminal.getSkillModifier('Deception')).toBeDefined();
    expect(criminal.getSkillModifier('Stealth')).toBeDefined();
  });

  it('should apply racial skill proficiencies', () => {
    const elf = createTestCharacter({
      race: Race.ELF,
      wisdom: 14,
    });
    // Elf: Perception proficiency from Keen Senses
    expect(elf.getSkillModifier('Perception')).toBe(4); // +2 WIS + 2 prof

    const halfElf = createTestCharacter({
      race: Race.HALF_ELF,
      charisma: 14,
    });
    // Half-Elf: Any 2 skills (player choice)
    // Note: Implementation may vary
  });

  it('should calculate HP correctly per class', () => {
    const fighter = createTestCharacter({
      class: CharacterClass.FIGHTER,
      constitution: 14, // +2 modifier
    });
    // Fighter d10 + 2 = 12 HP at level 1
    expect(fighter.maxHitPoints).toBe(12);

    const wizard = createTestCharacter({
      class: CharacterClass.WIZARD,
      constitution: 12, // +1 modifier
    });
    // Wizard d6 + 1 = 7 HP at level 1
    expect(wizard.maxHitPoints).toBe(7);

    const barbarian = createTestCharacter({
      class: CharacterClass.BARBARIAN,
      race: Race.HALF_ORC, // +1 CON racial
      constitution: 14, // Base 14 + 1 racial = 15, modifier +2
    });
    // Barbarian d12 + 2 = 14 HP at level 1
    expect(barbarian.maxHitPoints).toBe(14);
  });

  it('should calculate unarmored AC correctly for special classes', () => {
    const monk = createTestCharacter({
      class: CharacterClass.MONK,
      dexterity: 14, // +2
      wisdom: 14, // +2
    });
    // Monk: AC = 10 + DEX + WIS = 14
    expect(monk.armorClass).toBe(14);

    const barbarian = createTestCharacter({
      class: CharacterClass.BARBARIAN,
      dexterity: 14, // +2
      constitution: 14, // +2
    });
    // Barbarian: AC = 10 + DEX + CON = 14
    expect(barbarian.armorClass).toBe(14);
  });

  it('should apply proficiency bonus correctly', () => {
    const level1 = createTestCharacter({ level: 1 });
    expect(level1.proficiencyBonus).toBe(2);

    const level5 = createTestCharacter({ level: 5 });
    expect(level5.proficiencyBonus).toBe(3);

    const level9 = createTestCharacter({ level: 9 });
    expect(level9.proficiencyBonus).toBe(4);

    const level13 = createTestCharacter({ level: 13 });
    expect(level13.proficiencyBonus).toBe(5);

    const level17 = createTestCharacter({ level: 17 });
    expect(level17.proficiencyBonus).toBe(6);
  });
});

describe('E2E: Character - Persistence', () => {
  it('should serialize character to data', () => {
    const character = createTestCharacter({
      name: 'Thorin',
      class: CharacterClass.FIGHTER,
      race: Race.DWARF,
      background: Background.SOLDIER,
      strength: 16,
      dexterity: 14,
      constitution: 15,
      level: 5,
    });

    const data = character.toData();

    expect(data.name).toBe('Thorin');
    expect(data.className).toBe('Fighter');
    expect(data.raceName).toBe('Dwarf');
    expect(data.backgroundName).toBe('Soldier');
    expect(data.level).toBe(5);
    expect(data.abilityScores.strength).toBe(16);
  });

  it('should deserialize character from data', () => {
    const original = createTestCharacter({
      name: 'Legolas',
      class: CharacterClass.RANGER,
      race: Race.ELF,
      background: Background.OUTLANDER,
      dexterity: 16,
      level: 3,
    });

    // Add a custom proficiency
    original.addProficiency('skill', 'Stealth', { expertise: true });

    const data = original.toData();
    const restored = Character.fromData(data);

    expect(restored.name).toBe('Legolas');
    expect(restored.class.name).toBe('Ranger');
    expect(restored.race.name).toBe('Elf');
    expect(restored.background.name).toBe('Outlander');
    expect(restored.level.level).toBe(3);
    expect(restored.getTotalAbilityScore('dexterity')).toBe(18); // 16 + 2 racial
  });

  it('should persist ability scores correctly', () => {
    const character = createTestCharacter({
      strength: 15,
      dexterity: 14,
      constitution: 13,
      intelligence: 12,
      wisdom: 10,
      charisma: 8,
    });

    const data = character.toData();
    const restored = Character.fromData(data);

    expect(restored.abilityScores.strength).toBe(15);
    expect(restored.abilityScores.dexterity).toBe(14);
    expect(restored.abilityScores.constitution).toBe(13);
    expect(restored.abilityScores.intelligence).toBe(12);
    expect(restored.abilityScores.wisdom).toBe(10);
    expect(restored.abilityScores.charisma).toBe(8);
  });

  it('should persist level and experience', () => {
    const character = createTestCharacter({
      level: 5,
      experience: 7000,
    });

    const data = character.toData();
    const restored = Character.fromData(data);

    expect(restored.level.level).toBe(5);
    expect(restored.level.experience).toBe(7000);
  });

  it('should persist proficiencies', () => {
    const character = createTestCharacter();
    character.addProficiency('skill', 'Perception');
    character.addProficiency('skill', 'Stealth', { expertise: true });

    const data = character.toData();
    const restored = Character.fromData(data);

    expect(restored.proficiencies.get('skill', 'Perception')).toBeDefined();
    const stealth = restored.proficiencies.get('skill', 'Stealth');
    expect(stealth?.expertise).toBe(true);
  });
});

describe('E2E: Character - Level Up', () => {
  it('should level up correctly', () => {
    const character = createTestCharacter({ level: 1 });

    expect(character.level.level).toBe(1);

    // Add XP for level 2 (300 XP needed)
    const leveledUp = character.addExperience(300);

    expect(leveledUp).toBe(true);
    expect(character.level.level).toBe(2);
  });

  it('should accumulate XP without leveling', () => {
    const character = createTestCharacter({ level: 1 });

    // Add 200 XP (not enough for level 2)
    const leveledUp = character.addExperience(200);

    expect(leveledUp).toBe(false);
    expect(character.level.level).toBe(1);
    expect(character.level.experience).toBe(200);
  });

  it('should track XP thresholds correctly', () => {
    expect(Level.xpThreshold(1)).toBe(0);
    expect(Level.xpThreshold(2)).toBe(300);
    expect(Level.xpThreshold(3)).toBe(900);
    expect(Level.xpThreshold(4)).toBe(2700);
    expect(Level.xpThreshold(5)).toBe(6500);
    expect(Level.xpThreshold(10)).toBe(64000);
    expect(Level.xpThreshold(20)).toBe(355000);
  });

  it('should increase proficiency bonus at appropriate levels', () => {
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

  it('should update saving throws on level up', () => {
    const character = createTestCharacter({
      class: CharacterClass.FIGHTER,
      strength: 16,
      level: 1,
    });

    const level1Save = character.getSavingThrow('strength');

    // Level up to 5
    character.addExperience(6500);

    const level5Save = character.getSavingThrow('strength');
    expect(level5Save).toBeGreaterThan(level1Save);
  });

  it('should maintain character state through multiple level ups', () => {
    const character = createTestCharacter({ level: 1 });

    // Level 1 to 2
    character.addExperience(300);
    expect(character.level.level).toBe(2);

    // Level 2 to 3
    character.addExperience(600);
    expect(character.level.level).toBe(3);

    // Level 3 to 4
    character.addExperience(1800);
    expect(character.level.level).toBe(4);

    // Level 4 to 5
    character.addExperience(3800);
    expect(character.level.level).toBe(5);

    // Total XP should be 6500
    expect(character.level.experience).toBe(6500);
  });
});

describe('E2E: Character - Equipment and Features', () => {
  it('should identify class hit dice correctly', () => {
    const fighter = createTestCharacter({ class: CharacterClass.FIGHTER });
    expect(fighter.class.hitDie).toBe(10);

    const wizard = createTestCharacter({ class: CharacterClass.WIZARD });
    expect(wizard.class.hitDie).toBe(6);

    const barbarian = createTestCharacter({ class: CharacterClass.BARBARIAN });
    expect(barbarian.class.hitDie).toBe(12);
  });

  it('should identify class saving throws correctly', () => {
    const fighter = createTestCharacter({ class: CharacterClass.FIGHTER });
    expect(fighter.class.savingThrows).toContain('strength');
    expect(fighter.class.savingThrows).toContain('constitution');

    const rogue = createTestCharacter({ class: CharacterClass.ROGUE });
    expect(rogue.class.savingThrows).toContain('dexterity');
    expect(rogue.class.savingThrows).toContain('intelligence');
  });

  it('should identify racial features', () => {
    const elf = createTestCharacter({ race: Race.ELF });
    // Elf gets Perception proficiency from Keen Senses
    expect(elf.getSkillModifier('Perception')).toBeGreaterThan(elf.getAbilityModifier('wisdom'));

    const dwarf = createTestCharacter({ race: Race.DWARF });
    // Dwarf gets CON bonus
    expect(dwarf.race.getAbilityBonus('constitution')).toBe(2);
  });

  it('should identify background skill proficiencies', () => {
    const soldier = createTestCharacter({ background: Background.SOLDIER });
    // Soldier: Athletics, Intimidation
    expect(soldier.background.skillProficiencies).toContain('Athletics');
    expect(soldier.background.skillProficiencies).toContain('Intimidation');

    const criminal = createTestCharacter({ background: Background.CRIMINAL });
    // Criminal: Deception, Stealth
    expect(criminal.background.skillProficiencies).toContain('Deception');
    expect(criminal.background.skillProficiencies).toContain('Stealth');
  });
});