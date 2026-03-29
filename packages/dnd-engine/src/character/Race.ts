import type { Ability } from './AbilityScores';

export interface RaceTrait {
  name: string;
  description: string;
}

export interface RaceOptions {
  name: string;
  abilityBonuses: Partial<Record<Ability, number>>;
  size: 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';
  speed: number;
  traits: RaceTrait[];
  skillProficiencies?: string[];
  weaponProficiencies?: string[];
  armorProficiencies?: string[];
  languages?: string[];
  parentRace?: string;
}

export class Race {
  readonly name: string;
  readonly abilityBonuses: Partial<Record<Ability, number>>;
  readonly size: RaceOptions['size'];
  readonly speed: number;
  readonly traits: RaceTrait[];
  readonly skillProficiencies: string[];
  readonly weaponProficiencies: string[];
  readonly armorProficiencies: string[];
  readonly languages: string[];
  readonly parentRace?: string;

  constructor(options: RaceOptions) {
    this.name = options.name;
    this.abilityBonuses = options.abilityBonuses;
    this.size = options.size;
    this.speed = options.speed;
    this.traits = options.traits;
    this.skillProficiencies = options.skillProficiencies ?? [];
    this.weaponProficiencies = options.weaponProficiencies ?? [];
    this.armorProficiencies = options.armorProficiencies ?? [];
    this.languages = options.languages ?? ['Common'];
    this.parentRace = options.parentRace;
  }

  getAbilityBonus(ability: Ability): number {
    return this.abilityBonuses[ability] ?? 0;
  }

  // Standard D&D races
  static readonly HUMAN = new Race({
    name: 'Human',
    abilityBonuses: { strength: 1, dexterity: 1, constitution: 1, intelligence: 1, wisdom: 1, charisma: 1 },
    size: 'medium',
    speed: 30,
    traits: []
  });

  static readonly ELF = new Race({
    name: 'Elf',
    abilityBonuses: { dexterity: 2 },
    size: 'medium',
    speed: 30,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Keen Senses', description: 'Proficiency in Perception' },
      { name: 'Fey Ancestry', description: 'Advantage on charms, can\'t be put to sleep' }
    ],
    skillProficiencies: ['Perception']
  });

  static readonly HIGH_ELF = new Race({
    name: 'High Elf',
    parentRace: 'Elf',
    abilityBonuses: { dexterity: 2, intelligence: 1 },
    size: 'medium',
    speed: 30,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Keen Senses', description: 'Proficiency in Perception' },
      { name: 'Fey Ancestry', description: 'Advantage on charms, can\'t be put to sleep' },
      { name: 'Elf Weapon Training', description: 'Proficiency with longsword, shortsword, shortbow, longbow' },
      { name: 'Cantrip', description: 'Know one wizard cantrip' }
    ],
    skillProficiencies: ['Perception'],
    weaponProficiencies: ['Longsword', 'Shortsword', 'Shortbow', 'Longbow']
  });

  static readonly DWARF = new Race({
    name: 'Dwarf',
    abilityBonuses: { constitution: 2 },
    size: 'medium',
    speed: 25,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Dwarven Resilience', description: 'Advantage on poison saves, resistance to poison damage' },
      { name: 'Dwarven Combat Training', description: 'Proficiency with battleaxe, handaxe, light hammer, warhammer' },
      { name: 'Tool Proficiency', description: 'Proficiency with smith\'s, brewer\'s, or mason\'s tools' },
      { name: 'Stonecunning', description: 'Double proficiency on History checks related to stonework' }
    ],
    weaponProficiencies: ['Battleaxe', 'Handaxe', 'Light Hammer', 'Warhammer']
  });

  static readonly HALFLING = new Race({
    name: 'Halfling',
    abilityBonuses: { dexterity: 2 },
    size: 'small',
    speed: 25,
    traits: [
      { name: 'Lucky', description: 'Reroll 1s on attack, ability check, or saving throw' },
      { name: 'Brave', description: 'Advantage on saving throws against being frightened' },
      { name: 'Halfling Nimbleness', description: 'Move through larger creatures\' space' }
    ]
  });

  static readonly DRAGONBORN = new Race({
    name: 'Dragonborn',
    abilityBonuses: { strength: 2, charisma: 1 },
    size: 'medium',
    speed: 30,
    traits: [
      { name: 'Draconic Ancestry', description: 'Choose dragon type for breath weapon and resistance' },
      { name: 'Breath Weapon', description: 'Use action to exhale destructive energy' },
      { name: 'Damage Resistance', description: 'Resistance to damage type of draconic ancestry' }
    ]
  });

  static readonly GNOME = new Race({
    name: 'Gnome',
    abilityBonuses: { intelligence: 2 },
    size: 'small',
    speed: 25,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Gnome Cunning', description: 'Advantage on Intelligence, Wisdom, and Charisma saves' }
    ]
  });

  static readonly HALF_ELF = new Race({
    name: 'Half-Elf',
    abilityBonuses: { charisma: 2 },
    size: 'medium',
    speed: 30,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Fey Ancestry', description: 'Advantage on charms, can\'t be put to sleep' },
      { name: 'Skill Versatility', description: 'Proficiency in two skills of choice' }
    ]
  });

  static readonly HALF_ORC = new Race({
    name: 'Half-Orc',
    abilityBonuses: { strength: 2, constitution: 1 },
    size: 'medium',
    speed: 30,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Savage Attacks', description: 'Roll extra weapon die on critical hit' },
      { name: 'Relentless Endurance', description: 'Drop to 1 HP instead of 0 once per day' },
      { name: 'Menacing', description: 'Proficiency in Intimidation' }
    ],
    skillProficiencies: ['Intimidation']
  });

  static readonly TIEFLING = new Race({
    name: 'Tiefling',
    abilityBonuses: { intelligence: 1, charisma: 2 },
    size: 'medium',
    speed: 30,
    traits: [
      { name: 'Darkvision', description: 'See in dim light within 60 feet' },
      { name: 'Hellish Resistance', description: 'Resistance to fire damage' },
      { name: 'Infernal Legacy', description: 'Know Thaumaturgy cantrip' }
    ]
  });
}