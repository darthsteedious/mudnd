import { describe, it, expect } from 'vitest';
import {
  Character,
  AbilityScores,
  CharacterClass,
  Race,
  Background,
  Level,
  Proficiency,
} from '@mudnd/dnd-engine';

describe('Character Creation Integration', () => {
  describe('Level 1 Character Creation', () => {
    it('should create a complete level 1 Fighter with all components', () => {
      // Create ability scores using standard array
      const abilityScores = new AbilityScores({
        strength: 16,
        dexterity: 14,
        constitution: 15,
        intelligence: 10,
        wisdom: 12,
        charisma: 8,
      });

      // Create a Fighter with Soldier background
      const character = new Character({
        name: 'Thorin Ironforge',
        class: CharacterClass.FIGHTER,
        race: Race.DWARF,
        background: Background.SOLDIER,
        abilityScores,
      });

      // Verify basic character properties
      expect(character.name).toBe('Thorin Ironforge');
      expect(character.class.name).toBe('Fighter');
      expect(character.race.name).toBe('Dwarf');
      expect(character.background.name).toBe('Soldier');
      expect(character.level.level).toBe(1);

      // Verify ability scores with racial bonuses
      // Dwarf: +2 Constitution
      expect(character.getTotalAbilityScore('strength')).toBe(16);
      expect(character.getTotalAbilityScore('dexterity')).toBe(14);
      expect(character.getTotalAbilityScore('constitution')).toBe(17); // +2 racial
      expect(character.getTotalAbilityScore('intelligence')).toBe(10);
      expect(character.getTotalAbilityScore('wisdom')).toBe(12);
      expect(character.getTotalAbilityScore('charisma')).toBe(8);

      // Verify calculated stats
      expect(character.proficiencyBonus).toBe(2); // Level 1

      // STR 16 = +3 modifier
      expect(character.getAbilityModifier('strength')).toBe(3);
      // DEX 14 = +2 modifier
      expect(character.getAbilityModifier('dexterity')).toBe(2);
      // CON 17 = +3 modifier
      expect(character.getAbilityModifier('constitution')).toBe(3);

      // Verify saving throws (Fighter has STR and CON saves)
      expect(character.getSavingThrow('strength')).toBe(5); // +3 (mod) + 2 (prof)
      expect(character.getSavingThrow('constitution')).toBe(5); // +3 (mod) + 2 (prof)
      expect(character.getSavingThrow('dexterity')).toBe(2); // +2 (mod), no prof

      // Verify skill modifiers (Soldier gives Athletics and Intimidation)
      expect(character.getSkillModifier('Athletics')).toBe(5); // STR +3 + prof +2
      expect(character.getSkillModifier('Intimidation')).toBe(1); // CHA -1 + prof +2
    });

    it('should create an Elf Ranger with Outlander background', () => {
      const abilityScores = new AbilityScores({
        strength: 14,
        dexterity: 16,
        constitution: 12,
        intelligence: 10,
        wisdom: 14,
        charisma: 8,
      });

      const character = new Character({
        name: 'Legolas Greenleaf',
        class: CharacterClass.RANGER,
        race: Race.ELF,
        background: Background.OUTLANDER,
        abilityScores,
      });

      // Elf gives +2 DEX
      expect(character.getTotalAbilityScore('dexterity')).toBe(18);
      expect(character.getAbilityModifier('dexterity')).toBe(4);

      // Ranger has STR and DEX saves
      expect(character.getSavingThrow('strength')).toBe(4); // +2 mod + 2 prof
      expect(character.getSavingThrow('dexterity')).toBe(6); // +4 mod + 2 prof

      // Outlander gives Athletics and Survival
      expect(character.getSkillModifier('Athletics')).toBe(4); // +2 mod + 2 prof
      expect(character.getSkillModifier('Survival')).toBe(4); // +2 mod + 2 prof

      // Elf gets Perception proficiency from Keen Senses
      expect(character.getSkillModifier('Perception')).toBe(4); // WIS +2 mod + 2 prof

      // Initiative modifier (DEX modifier)
      expect(character.initiative).toBe(4);

      // HP: Ranger d10 + CON modifier (12 -> +1)
      expect(character.maxHitPoints).toBe(11); // 10 + 1
    });

    it('should create a Human Wizard with Sage background', () => {
      // Standard array
      const abilityScores = new AbilityScores({
        strength: 8,
        dexterity: 14,
        constitution: 14,
        intelligence: 15,
        wisdom: 12,
        charisma: 10,
      });

      const character = new Character({
        name: 'Gandalf the Grey',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores,
      });

      // Human gives +1 to all abilities
      expect(character.getTotalAbilityScore('strength')).toBe(9);
      expect(character.getTotalAbilityScore('dexterity')).toBe(15);
      expect(character.getTotalAbilityScore('constitution')).toBe(15);
      expect(character.getTotalAbilityScore('intelligence')).toBe(16);
      expect(character.getTotalAbilityScore('wisdom')).toBe(13);
      expect(character.getTotalAbilityScore('charisma')).toBe(11);

      // Wizard has INT and WIS saves
      expect(character.getSavingThrow('intelligence')).toBe(5); // +3 mod + 2 prof
      expect(character.getSavingThrow('wisdom')).toBe(3); // +1 mod + 2 prof

      // Sage gives Arcana and History
      expect(character.getSkillModifier('Arcana')).toBe(5); // INT +3 + 2 prof
      expect(character.getSkillModifier('History')).toBe(5); // INT +3 + 2 prof

      // HP: Wizard d6 + CON modifier (15 -> +2)
      expect(character.maxHitPoints).toBe(8); // 6 + 2
    });
  });

  describe('Level Up', () => {
    it('should level up from level 1 to level 5 with proficiency bonus increase', () => {
      const abilityScores = new AbilityScores({
        strength: 16,
        dexterity: 14,
        constitution: 14,
        intelligence: 10,
        wisdom: 12,
        charisma: 8,
      });

      const character = new Character({
        name: 'Test Fighter',
        class: CharacterClass.FIGHTER,
        race: Race.HUMAN,
        background: Background.SOLDIER,
        abilityScores,
      });

      // Start at level 1
      expect(character.level.level).toBe(1);
      expect(character.proficiencyBonus).toBe(2);

      // Add XP to reach level 5 (6500 XP needed)
      const leveledUp = character.addExperience(6500);

      expect(leveledUp).toBe(true);
      expect(character.level.level).toBe(5);
      expect(character.proficiencyBonus).toBe(3); // Proficiency increases at level 5

      // Saving throws should now have +3 proficiency
      expect(character.getSavingThrow('strength')).toBe(6); // +3 mod + 3 prof
    });

    it('should track experience correctly through multiple levels', () => {
      const abilityScores = new AbilityScores();

      const character = new Character({
        name: 'Test Character',
        class: CharacterClass.ROGUE,
        race: Race.HALFLING,
        background: Background.CRIMINAL,
        abilityScores,
      });

      expect(character.level.experience).toBe(0);

      // Add 300 XP (level 2 threshold)
      character.addExperience(300);
      expect(character.level.level).toBe(2);

      // Add 600 more XP (900 total, level 3 threshold)
      character.addExperience(600);
      expect(character.level.level).toBe(3);

      // Add 1800 more XP (2700 total, level 4 threshold)
      character.addExperience(1800);
      expect(character.level.level).toBe(4);

      // Verify Level.xpThreshold static method
      expect(Level.xpThreshold(1)).toBe(0);
      expect(Level.xpThreshold(5)).toBe(6500);
      expect(Level.xpThreshold(20)).toBe(355000);
    });

    it('should correctly calculate proficiency bonus at all levels', () => {
      // Proficiency bonus: levels 1-4 = +2, 5-8 = +3, 9-12 = +4, 13-16 = +5, 17-20 = +6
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
  });

  describe('Proficiencies', () => {
    it('should track and apply proficiencies correctly', () => {
      const abilityScores = new AbilityScores({
        dexterity: 16,
      });

      const character = new Character({
        name: 'Rogue',
        class: CharacterClass.ROGUE,
        race: Race.HALFLING, // +2 DEX
        background: Background.CRIMINAL, // Deception, Stealth
        abilityScores,
      });

      // Criminal gives Deception and Stealth
      // Halfling doesn't have any skill proficiencies
      // DEX 18 = +4 modifier

      // Add expertise in Stealth (double proficiency)
      character.addProficiency('skill', 'Stealth', { expertise: true });

      // Stealth: DEX +4 + proficiency x2 = +4 + 4 = +8
      expect(character.getSkillModifier('Stealth')).toBe(8);

      // Deception from Criminal background: CHA modifier (10 - 0) + proficiency (2) = +2
      expect(character.getSkillModifier('Deception')).toBe(2);
    });

    it('should include saving throw proficiencies from class', () => {
      const abilityScores = new AbilityScores({
        constitution: 16,
        charisma: 14,
      });

      const character = new Character({
        name: 'Sorcerer',
        class: CharacterClass.SORCERER, // CON and CHA saves
        race: Race.DRAGONBORN, // +2 STR, +1 CHA
        background: Background.SAGE,
        abilityScores,
      });

      // CON 16 = +3, plus proficiency +2 = +5
      expect(character.getSavingThrow('constitution')).toBe(5);
      // CHA 15 = +2, plus proficiency +2 = +4
      expect(character.getSavingThrow('charisma')).toBe(4);
      // STR 10 + 2 (Dragonborn bonus) = 12 = +1, no proficiency
      expect(character.getSavingThrow('strength')).toBe(1);
    });
  });

  describe('Armor Class', () => {
    it('should calculate unarmored AC correctly', () => {
      const abilityScores = new AbilityScores({
        dexterity: 16,
      });

      const character = new Character({
        name: 'Rogue',
        class: CharacterClass.ROGUE,
        race: Race.HALFLING, // +2 DEX
        background: Background.CRIMINAL,
        abilityScores,
      });

      // DEX 18 = +4 modifier
      // Unarmored AC = 10 + DEX mod = 14
      expect(character.armorClass).toBe(14);
    });

    it('should calculate Monk unarmored defense', () => {
      const abilityScores = new AbilityScores({
        dexterity: 16,
        wisdom: 16,
      });

      const character = new Character({
        name: 'Monk',
        class: CharacterClass.MONK,
        race: Race.HUMAN, // +1 to all
        background: Background.OUTLANDER,
        abilityScores,
      });

      // DEX 17 = +3 modifier, WIS 17 = +3 modifier
      // Monk unarmored defense = 10 + DEX mod + WIS mod = 10 + 3 + 3 = 16
      expect(character.armorClass).toBe(16);
    });

    it('should calculate Barbarian unarmored defense', () => {
      const abilityScores = new AbilityScores({
        dexterity: 14,
        constitution: 16,
      });

      const character = new Character({
        name: 'Barbarian',
        class: CharacterClass.BARBARIAN,
        race: Race.HALF_ORC, // +2 STR, +1 CON
        background: Background.OUTLANDER,
        abilityScores,
      });

      // DEX 14 = +2 modifier
      // CON 17 = +3 modifier
      // Barbarian unarmored defense = 10 + DEX mod + CON mod = 10 + 2 + 3 = 15
      expect(character.armorClass).toBe(15);
    });
  });

  describe('Character Serialization', () => {
    it('should serialize and deserialize a character correctly', () => {
      const abilityScores = new AbilityScores({
        strength: 16,
        dexterity: 14,
        constitution: 15,
        intelligence: 10,
        wisdom: 12,
        charisma: 8,
      });

      const original = new Character({
        name: 'Test Character',
        class: CharacterClass.FIGHTER,
        race: Race.DWARF,
        background: Background.SOLDIER,
        abilityScores,
        level: 5,
        experience: 7000,
      });

      // Add some extra proficiencies
      original.addProficiency('skill', 'Perception');
      original.addProficiency('skill', 'Insight');

      const data = original.toData();
      const restored = Character.fromData(data);

      expect(restored.name).toBe('Test Character');
      expect(restored.class.name).toBe('Fighter');
      expect(restored.race.name).toBe('Dwarf');
      expect(restored.background.name).toBe('Soldier');
      expect(restored.level.level).toBe(5);
      expect(restored.level.experience).toBe(7000);

      // Verify ability scores
      expect(restored.abilityScores.strength).toBe(16);
      expect(restored.abilityScores.constitution).toBe(15);

      // Verify calculated values
      expect(restored.getTotalAbilityScore('constitution')).toBe(17); // +2 racial
      expect(restored.proficiencyBonus).toBe(3); // Level 5
      expect(restored.getSavingThrow('strength')).toBe(6); // +3 mod + 3 prof

      // Verify proficiencies were restored
      expect(restored.proficiencies.get('skill', 'Perception')).toBeDefined();
      expect(restored.proficiencies.get('skill', 'Insight')).toBeDefined();
    });
  });

  describe('Passive Perception', () => {
    it('should calculate passive perception correctly', () => {
      const abilityScores = new AbilityScores({
        wisdom: 14,
      });

      const character = new Character({
        name: 'Ranger',
        class: CharacterClass.RANGER,
        race: Race.ELF, // Perception proficiency from Keen Senses
        background: Background.OUTLANDER,
        abilityScores,
      });

      // WIS 14 = +2 modifier
      // Proficiency +2
      // Passive Perception = 10 + 2 + 2 = 14
      expect(character.passivePerception).toBe(14);
    });

    it('should calculate passive perception without proficiency', () => {
      const abilityScores = new AbilityScores({
        wisdom: 12,
      });

      const character = new Character({
        name: 'Fighter',
        class: CharacterClass.FIGHTER,
        race: Race.HUMAN,
        background: Background.SOLDIER, // Athletics and Intimidation, not Perception
        abilityScores,
      });

      // WIS 13 = +1 modifier (Human +1)
      // No proficiency
      // Passive Perception = 10 + 1 = 11
      expect(character.passivePerception).toBe(11);
    });
  });

  describe('Hit Points', () => {
    it('should calculate hit points at level 1 for different classes', () => {
      // Fighter d10
      const fighter = new Character({
        name: 'Fighter',
        class: CharacterClass.FIGHTER,
        race: Race.HUMAN,
        background: Background.SOLDIER,
        abilityScores: new AbilityScores({ constitution: 14 }), // +2 mod
      });
      expect(fighter.maxHitPoints).toBe(12); // 10 + 2

      // Wizard d6
      const wizard = new Character({
        name: 'Wizard',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({ constitution: 12 }), // +1 mod
      });
      expect(wizard.maxHitPoints).toBe(7); // 6 + 1

      // Barbarian d12
      const barbarian = new Character({
        name: 'Barbarian',
        class: CharacterClass.BARBARIAN,
        race: Race.HALF_ORC, // +2 STR, +1 CON
        background: Background.OUTLANDER,
        abilityScores: new AbilityScores({ constitution: 14 }), // +2 mod, +1 racial = +2 total (15 CON = +2)
      });
      expect(barbarian.maxHitPoints).toBe(14); // 12 + 2
    });
  });
});