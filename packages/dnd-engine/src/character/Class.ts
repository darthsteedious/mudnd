import type { Ability } from './AbilityScores';

export interface ClassFeature {
  level: number;
  name: string;
  description: string;
}

export interface CharacterClassOptions {
  name: string;
  hitDie: number;
  primaryAbility: Ability;
  savingThrows: Ability[];
  features?: ClassFeature[];
  skillChoices?: number;
  availableSkills?: string[];
  armorProficiencies?: string[];
  weaponProficiencies?: string[];
}

export class CharacterClass {
  readonly name: string;
  readonly hitDie: number;
  readonly primaryAbility: Ability;
  readonly savingThrows: Ability[];
  readonly features: ClassFeature[];
  readonly skillChoices: number;
  readonly availableSkills: string[];
  readonly armorProficiencies: string[];
  readonly weaponProficiencies: string[];

  constructor(options: CharacterClassOptions) {
    this.name = options.name;
    this.hitDie = options.hitDie;
    this.primaryAbility = options.primaryAbility;
    this.savingThrows = options.savingThrows;
    this.features = options.features ?? [];
    this.skillChoices = options.skillChoices ?? 0;
    this.availableSkills = options.availableSkills ?? [];
    this.armorProficiencies = options.armorProficiencies ?? [];
    this.weaponProficiencies = options.weaponProficiencies ?? [];
  }

  getFeatures(level: number): ClassFeature[] {
    return this.features.filter(f => f.level === level);
  }

  getFeaturesUpTo(level: number): ClassFeature[] {
    return this.features.filter(f => f.level <= level);
  }

  hitPointsAtLevel1(conModifier: number): number {
    return this.hitDie + conModifier;
  }

  // Standard D&D classes
  static readonly BARBARIAN = new CharacterClass({
    name: 'Barbarian',
    hitDie: 12,
    primaryAbility: 'strength',
    savingThrows: ['strength', 'constitution'],
    skillChoices: 2,
    availableSkills: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival']
  });

  static readonly BARD = new CharacterClass({
    name: 'Bard',
    hitDie: 8,
    primaryAbility: 'charisma',
    savingThrows: ['dexterity', 'charisma'],
    skillChoices: 3,
    availableSkills: ['Any'] // Bards can choose from any skill
  });

  static readonly CLERIC = new CharacterClass({
    name: 'Cleric',
    hitDie: 8,
    primaryAbility: 'wisdom',
    savingThrows: ['wisdom', 'charisma'],
    skillChoices: 2,
    availableSkills: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion']
  });

  static readonly DRUID = new CharacterClass({
    name: 'Druid',
    hitDie: 8,
    primaryAbility: 'wisdom',
    savingThrows: ['intelligence', 'wisdom'],
    skillChoices: 2,
    availableSkills: ['Arcana', 'Animal Handling', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival']
  });

  static readonly FIGHTER = new CharacterClass({
    name: 'Fighter',
    hitDie: 10,
    primaryAbility: 'strength',
    savingThrows: ['strength', 'constitution'],
    skillChoices: 2,
    availableSkills: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Perception', 'Survival']
  });

  static readonly MONK = new CharacterClass({
    name: 'Monk',
    hitDie: 8,
    primaryAbility: 'dexterity',
    savingThrows: ['strength', 'dexterity'],
    skillChoices: 2,
    availableSkills: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth']
  });

  static readonly PALADIN = new CharacterClass({
    name: 'Paladin',
    hitDie: 10,
    primaryAbility: 'strength',
    savingThrows: ['wisdom', 'charisma'],
    skillChoices: 2,
    availableSkills: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion']
  });

  static readonly RANGER = new CharacterClass({
    name: 'Ranger',
    hitDie: 10,
    primaryAbility: 'dexterity',
    savingThrows: ['strength', 'dexterity'],
    skillChoices: 3,
    availableSkills: ['Animal Handling', 'Athletics', 'Insight', 'Nature', 'Perception', 'Stealth', 'Survival']
  });

  static readonly ROGUE = new CharacterClass({
    name: 'Rogue',
    hitDie: 8,
    primaryAbility: 'dexterity',
    savingThrows: ['dexterity', 'intelligence'],
    skillChoices: 4,
    availableSkills: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Performance', 'Persuasion', 'Sleight of Hand', 'Stealth']
  });

  static readonly SORCERER = new CharacterClass({
    name: 'Sorcerer',
    hitDie: 6,
    primaryAbility: 'charisma',
    savingThrows: ['constitution', 'charisma'],
    skillChoices: 2,
    availableSkills: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion']
  });

  static readonly WARLOCK = new CharacterClass({
    name: 'Warlock',
    hitDie: 8,
    primaryAbility: 'charisma',
    savingThrows: ['wisdom', 'charisma'],
    skillChoices: 2,
    availableSkills: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion']
  });

  static readonly WIZARD = new CharacterClass({
    name: 'Wizard',
    hitDie: 6,
    primaryAbility: 'intelligence',
    savingThrows: ['intelligence', 'wisdom'],
    skillChoices: 2,
    availableSkills: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Religion']
  });
}