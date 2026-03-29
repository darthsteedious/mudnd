import { describe, it, expect } from 'vitest';
import { CharacterClass, ClassFeature } from './Class';

describe('CharacterClass', () => {
  it('should create a class with hit die', () => {
    const fighter = new CharacterClass({
      name: 'Fighter',
      hitDie: 10,
      primaryAbility: 'strength',
      savingThrows: ['strength', 'constitution']
    });
    expect(fighter.name).toBe('Fighter');
    expect(fighter.hitDie).toBe(10);
    expect(fighter.primaryAbility).toBe('strength');
  });

  it('should track class features by level', () => {
    const rogue = new CharacterClass({
      name: 'Rogue',
      hitDie: 8,
      primaryAbility: 'dexterity',
      savingThrows: ['dexterity', 'intelligence'],
      features: [
        { level: 1, name: 'Sneak Attack', description: 'Deal extra damage' },
        { level: 1, name: 'Cunning Action', description: 'Dash/Disengage/Hide as bonus' },
        { level: 2, name: 'Cunning Action', description: 'Enhanced' }
      ]
    });

    const level1Features = rogue.getFeatures(1);
    expect(level1Features).toHaveLength(2);
    expect(level1Features[0].name).toBe('Sneak Attack');

    const level2Features = rogue.getFeatures(2);
    expect(level2Features).toHaveLength(1);
  });

  it('should provide skill proficiencies', () => {
    const ranger = new CharacterClass({
      name: 'Ranger',
      hitDie: 10,
      primaryAbility: 'dexterity',
      savingThrows: ['strength', 'dexterity'],
      skillChoices: 3,
      availableSkills: ['Animal Handling', 'Athletics', 'Insight', 'Nature', 'Perception', 'Stealth', 'Survival']
    });

    expect(ranger.skillChoices).toBe(3);
    expect(ranger.availableSkills).toContain('Stealth');
  });

  it('should calculate hit points at level 1', () => {
    const fighter = new CharacterClass({
      name: 'Fighter',
      hitDie: 10,
      primaryAbility: 'strength',
      savingThrows: ['strength', 'constitution']
    });

    // Level 1: hit die + CON modifier
    expect(fighter.hitPointsAtLevel1(2)).toBe(12); // 10 + 2
  });

  it('should have all 12 standard D&D classes as static instances', () => {
    expect(CharacterClass.BARBARIAN.name).toBe('Barbarian');
    expect(CharacterClass.BARBARIAN.hitDie).toBe(12);

    expect(CharacterClass.BARD.name).toBe('Bard');
    expect(CharacterClass.BARD.hitDie).toBe(8);

    expect(CharacterClass.CLERIC.name).toBe('Cleric');
    expect(CharacterClass.CLERIC.hitDie).toBe(8);

    expect(CharacterClass.DRUID.name).toBe('Druid');
    expect(CharacterClass.DRUID.hitDie).toBe(8);

    expect(CharacterClass.FIGHTER.name).toBe('Fighter');
    expect(CharacterClass.FIGHTER.hitDie).toBe(10);

    expect(CharacterClass.MONK.name).toBe('Monk');
    expect(CharacterClass.MONK.hitDie).toBe(8);

    expect(CharacterClass.PALADIN.name).toBe('Paladin');
    expect(CharacterClass.PALADIN.hitDie).toBe(10);

    expect(CharacterClass.RANGER.name).toBe('Ranger');
    expect(CharacterClass.RANGER.hitDie).toBe(10);

    expect(CharacterClass.ROGUE.name).toBe('Rogue');
    expect(CharacterClass.ROGUE.hitDie).toBe(8);

    expect(CharacterClass.SORCERER.name).toBe('Sorcerer');
    expect(CharacterClass.SORCERER.hitDie).toBe(6);

    expect(CharacterClass.WARLOCK.name).toBe('Warlock');
    expect(CharacterClass.WARLOCK.hitDie).toBe(8);

    expect(CharacterClass.WIZARD.name).toBe('Wizard');
    expect(CharacterClass.WIZARD.hitDie).toBe(6);
  });

  it('should have correct saving throws for each class', () => {
    expect(CharacterClass.BARBARIAN.savingThrows).toEqual(['strength', 'constitution']);
    expect(CharacterClass.BARD.savingThrows).toEqual(['dexterity', 'charisma']);
    expect(CharacterClass.CLERIC.savingThrows).toEqual(['wisdom', 'charisma']);
    expect(CharacterClass.DRUID.savingThrows).toEqual(['intelligence', 'wisdom']);
    expect(CharacterClass.FIGHTER.savingThrows).toEqual(['strength', 'constitution']);
    expect(CharacterClass.MONK.savingThrows).toEqual(['strength', 'dexterity']);
    expect(CharacterClass.PALADIN.savingThrows).toEqual(['wisdom', 'charisma']);
    expect(CharacterClass.RANGER.savingThrows).toEqual(['strength', 'dexterity']);
    expect(CharacterClass.ROGUE.savingThrows).toEqual(['dexterity', 'intelligence']);
    expect(CharacterClass.SORCERER.savingThrows).toEqual(['constitution', 'charisma']);
    expect(CharacterClass.WARLOCK.savingThrows).toEqual(['wisdom', 'charisma']);
    expect(CharacterClass.WIZARD.savingThrows).toEqual(['intelligence', 'wisdom']);
  });

  it('should get features up to a level', () => {
    const paladin = new CharacterClass({
      name: 'Paladin',
      hitDie: 10,
      primaryAbility: 'strength',
      savingThrows: ['wisdom', 'charisma'],
      features: [
        { level: 1, name: 'Divine Sense', description: 'Detect celestials/fiends/undead' },
        { level: 1, name: 'Lay on Hands', description: 'Heal with pool of HP' },
        { level: 2, name: 'Fighting Style', description: 'Choose a fighting style' },
        { level: 2, name: 'Spellcasting', description: 'Cast paladin spells' },
        { level: 3, name: 'Divine Smite', description: 'Divine smite on hit' }
      ]
    });

    const featuresUpTo2 = paladin.getFeaturesUpTo(2);
    expect(featuresUpTo2).toHaveLength(4);
  });
});