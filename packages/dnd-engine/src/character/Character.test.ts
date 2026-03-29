import { describe, it, expect } from 'vitest';
import { Character, CharacterOptions } from './Character';
import { AbilityScores } from './AbilityScores';
import { Level } from './Level';
import { CharacterClass } from './Class';
import { Race } from './Race';
import { Background } from './Background';

describe('Character', () => {
  it('should create a character with required fields', () => {
    const char = new Character({
      name: 'Aragorn',
      class: CharacterClass.RANGER,
      race: Race.HUMAN,
      background: Background.OUTLANDER,
      abilityScores: new AbilityScores({ strength: 16, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 13, charisma: 8 })
    });

    expect(char.name).toBe('Aragorn');
    expect(char.class.name).toBe('Ranger');
    expect(char.race.name).toBe('Human');
    expect(char.level.level).toBe(1);
  });

  it('should calculate total ability scores with racial bonuses', () => {
    const char = new Character({
      name: 'Legolas',
      class: CharacterClass.FIGHTER,
      race: Race.ELF,
      background: Background.OUTLANDER,
      abilityScores: new AbilityScores({ strength: 12, dexterity: 16, constitution: 12, intelligence: 10, wisdom: 12, charisma: 8 })
    });

    // Elf gives +2 DEX
    expect(char.getTotalAbilityScore('dexterity')).toBe(18);
    expect(char.getAbilityModifier('dexterity')).toBe(4); // (18-10)/2
  });

  it('should calculate proficiency bonus by level', () => {
    const char = new Character({
      name: 'Test',
      class: CharacterClass.FIGHTER,
      race: Race.HUMAN,
      background: Background.SOLDIER,
      abilityScores: new AbilityScores()
    });

    expect(char.proficiencyBonus).toBe(2); // Level 1

    // Level up to 5
    char.addExperience(6500);
    expect(char.level.level).toBe(5);
    expect(char.proficiencyBonus).toBe(3);
  });

  it('should calculate skill modifier', () => {
    const char = new Character({
      name: 'Rogue',
      class: CharacterClass.ROGUE,
      race: Race.HALFLING,
      background: Background.CRIMINAL,
      abilityScores: new AbilityScores({ dexterity: 16 })
    });

    // Add proficiency in Stealth
    char.addProficiency('skill', 'Stealth');

    // Halfling gives +2 DEX, so total DEX = 18, modifier = +4
    // Proficiency at level 1 = +2, total = +6
    expect(char.getSkillModifier('Stealth')).toBe(6);
  });

  it('should calculate saving throw', () => {
    const char = new Character({
      name: 'Fighter',
      class: CharacterClass.FIGHTER,
      race: Race.HUMAN,
      background: Background.SOLDIER,
      abilityScores: new AbilityScores({ strength: 16, constitution: 14 })
    });

    // Fighter has STR and CON saves
    expect(char.getSavingThrow('strength')).toBe(5); // +3 mod + 2 prof
    expect(char.getSavingThrow('constitution')).toBe(4); // +2 mod + 2 prof
    expect(char.getSavingThrow('dexterity')).toBe(0); // No proficiency
  });

  it('should calculate armor class', () => {
    const char = new Character({
      name: 'Monk',
      class: CharacterClass.MONK,
      race: Race.HALFLING,
      background: Background.OUTLANDER,
      abilityScores: new AbilityScores({ dexterity: 16, wisdom: 14 })
    });

    // Halfling gives +2 DEX, so total DEX = 18, modifier = +4
    // WIS 14, modifier = +2
    // Unarmored defense: 10 + DEX mod + WIS mod = 10 + 4 + 2 = 16
    expect(char.armorClass).toBe(16);
  });

  it('should calculate initiative', () => {
    const char = new Character({
      name: 'Rogue',
      class: CharacterClass.ROGUE,
      race: Race.HALFLING,
      background: Background.CRIMINAL,
      abilityScores: new AbilityScores({ dexterity: 18 })
    });

    // Halfling gives +2 DEX, so total DEX = 20, modifier = +5
    expect(char.initiative).toBe(5);
  });

  it('should calculate hit points', () => {
    const char = new Character({
      name: 'Fighter',
      class: CharacterClass.FIGHTER,
      race: Race.DWARF,
      background: Background.SOLDIER,
      abilityScores: new AbilityScores({ constitution: 14 })
    });

    // Dwarf gives +2 CON, so total CON = 16, modifier = +3
    // Fighter d10 + CON mod (3) = 13 at level 1
    expect(char.maxHitPoints).toBe(13);
  });

  it('should calculate passive perception', () => {
    const char = new Character({
      name: 'Ranger',
      class: CharacterClass.RANGER,
      race: Race.ELF,
      background: Background.OUTLANDER,
      abilityScores: new AbilityScores({ wisdom: 14 })
    });

    // WIS 14 = +2
    // Elf has Perception proficiency from Keen Senses
    // Passive: 10 + 2 + 2 (proficiency) = 14
    expect(char.passivePerception).toBe(14);
  });

  it('should serialize to and from data', () => {
    const original = new Character({
      name: 'Test',
      class: CharacterClass.FIGHTER,
      race: Race.HUMAN,
      background: Background.SOLDIER,
      abilityScores: new AbilityScores({ strength: 16 })
    });
    original.addExperience(1000);

    const data = original.toData();
    const restored = Character.fromData(data);

    expect(restored.name).toBe('Test');
    // 1000 XP reaches level 3 (threshold for level 3 is 900)
    expect(restored.level.level).toBe(3);
    expect(restored.getTotalAbilityScore('strength')).toBe(17); // 16 + 1 human
  });
});