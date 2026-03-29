/**
 * Spell level type (0 = cantrip, 1-9 = spell levels)
 */
export type SpellLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/**
 * Schools of magic in D&D 5e
 */
export type SpellSchool =
  | 'abjuration'
  | 'conjuration'
  | 'divination'
  | 'enchantment'
  | 'evocation'
  | 'illusion'
  | 'necromancy'
  | 'transmutation';

/**
 * Casting time can be action types or minutes
 */
export type CastingTime = 'action' | 'bonus_action' | 'reaction' | number;

/**
 * Spell range options
 */
export type SpellRange = 'touch' | 'self' | 'sight' | { feet: number };

/**
 * Component types for spells
 */
export type ComponentType = 'V' | 'S' | 'M';

/**
 * Options for creating a Spell
 */
export interface SpellOptions {
  id: string;
  name: string;
  level: SpellLevel;
  school: SpellSchool;
  castingTime: CastingTime;
  range: SpellRange;
  components: ComponentType[];
  materials?: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  classes: string[];
}

/**
 * Serialized spell data for persistence
 */
export interface SpellData {
  id: string;
  name: string;
  level: SpellLevel;
  school: SpellSchool;
  castingTime: CastingTime;
  range: SpellRange;
  components: ComponentType[];
  materials?: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  classes: string[];
}

/**
 * Represents a D&D 5e spell with all its properties.
 */
export class Spell {
  readonly id: string;
  readonly name: string;
  readonly level: SpellLevel;
  readonly school: SpellSchool;
  readonly castingTime: CastingTime;
  readonly range: SpellRange;
  readonly components: ComponentType[];
  readonly materials?: string;
  readonly duration: string;
  readonly concentration: boolean;
  readonly ritual: boolean;
  readonly description: string;
  readonly classes: string[];

  constructor(options: SpellOptions) {
    this.id = options.id;
    this.name = options.name;
    this.level = options.level;
    this.school = options.school;
    this.castingTime = options.castingTime;
    this.range = options.range;
    this.components = options.components;
    this.materials = options.materials;
    this.duration = options.duration;
    this.concentration = options.concentration;
    this.ritual = options.ritual;
    this.description = options.description;
    this.classes = options.classes;
  }

  /**
   * Returns true if this is a cantrip (level 0 spell)
   */
  isCantrip(): boolean {
    return this.level === 0;
  }

  /**
   * Returns true if the spell requires material components
   */
  requiresMaterials(): boolean {
    return this.components.includes('M');
  }

  /**
   * Get a human-readable description of the casting time
   */
  get castingTimeDescription(): string {
    if (this.castingTime === 'action') {
      return '1 action';
    } else if (this.castingTime === 'bonus_action') {
      return '1 bonus action';
    } else if (this.castingTime === 'reaction') {
      return '1 reaction';
    } else {
      return `${this.castingTime} minute${this.castingTime === 1 ? '' : 's'}`;
    }
  }

  /**
   * Get a human-readable description of the range
   */
  get rangeDescription(): string {
    if (this.range === 'touch') {
      return 'Touch';
    } else if (this.range === 'self') {
      return 'Self';
    } else if (this.range === 'sight') {
      return 'Sight';
    } else {
      return `${this.range.feet} feet`;
    }
  }

  /**
   * Serialize the spell to a data object
   */
  toData(): SpellData {
    const data: SpellData = {
      id: this.id,
      name: this.name,
      level: this.level,
      school: this.school,
      castingTime: this.castingTime,
      range: this.range,
      components: this.components,
      duration: this.duration,
      concentration: this.concentration,
      ritual: this.ritual,
      description: this.description,
      classes: this.classes
    };

    if (this.materials) {
      data.materials = this.materials;
    }

    return data;
  }

  /**
   * Create a Spell from serialized data
   */
  static fromData(data: SpellData): Spell {
    return new Spell({
      id: data.id,
      name: data.name,
      level: data.level,
      school: data.school,
      castingTime: data.castingTime,
      range: data.range,
      components: data.components,
      materials: data.materials,
      duration: data.duration,
      concentration: data.concentration,
      ritual: data.ritual,
      description: data.description,
      classes: data.classes
    });
  }

  // ============================================
  // Static Spell Instances (Common D&D 5e Spells)
  // ============================================

  // Cantrips (Level 0)
  static readonly FIRE_BOLT = new Spell({
    id: 'fire-bolt',
    name: 'Fire Bolt',
    level: 0,
    school: 'evocation',
    castingTime: 'action',
    range: { feet: 120 },
    components: ['V', 'S'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'You hurl a mote of flame at a creature or object within range.',
    classes: ['Sorcerer', 'Wizard']
  });

  static readonly MAGE_HAND = new Spell({
    id: 'mage-hand',
    name: 'Mage Hand',
    level: 0,
    school: 'conjuration',
    castingTime: 'action',
    range: { feet: 30 },
    components: ['V', 'S'],
    duration: '1 minute',
    concentration: false,
    ritual: false,
    description: 'A spectral, floating hand appears at a point you choose within range.',
    classes: ['Bard', 'Sorcerer', 'Warlock', 'Wizard']
  });

  static readonly RAY_OF_FROST = new Spell({
    id: 'ray-of-frost',
    name: 'Ray of Frost',
    level: 0,
    school: 'evocation',
    castingTime: 'action',
    range: { feet: 60 },
    components: ['V', 'S'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'A frigid beam of blue-white light streaks toward a creature within range.',
    classes: ['Sorcerer', 'Wizard']
  });

  // 1st Level Spells
  static readonly MAGIC_MISSILE = new Spell({
    id: 'magic-missile',
    name: 'Magic Missile',
    level: 1,
    school: 'evocation',
    castingTime: 'action',
    range: { feet: 120 },
    components: ['V', 'S'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'You create three glowing darts of magical force.',
    classes: ['Sorcerer', 'Wizard']
  });

  static readonly SHIELD = new Spell({
    id: 'shield',
    name: 'Shield',
    level: 1,
    school: 'abjuration',
    castingTime: 'reaction',
    range: 'self',
    components: ['V', 'S'],
    duration: '1 round',
    concentration: false,
    ritual: false,
    description: 'An invisible barrier of magical force appears and protects you.',
    classes: ['Sorcerer', 'Wizard']
  });

  static readonly HEALING_WORD = new Spell({
    id: 'healing-word',
    name: 'Healing Word',
    level: 1,
    school: 'evocation',
    castingTime: 'bonus_action',
    range: { feet: 60 },
    components: ['V'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'A creature of your choice regains hit points equal to 1d4 + your spellcasting ability modifier.',
    classes: ['Bard', 'Cleric', 'Druid']
  });

  static readonly CURE_WOUNDS = new Spell({
    id: 'cure-wounds',
    name: 'Cure Wounds',
    level: 1,
    school: 'evocation',
    castingTime: 'action',
    range: 'touch',
    components: ['V', 'S'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier.',
    classes: ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger']
  });

  static readonly DETECT_MAGIC = new Spell({
    id: 'detect-magic',
    name: 'Detect Magic',
    level: 1,
    school: 'divination',
    castingTime: 'action',
    range: 'self',
    components: ['V', 'S'],
    duration: '10 minutes',
    concentration: true,
    ritual: true,
    description: 'For the duration, you sense the presence of magic within 30 feet of you.',
    classes: ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Wizard']
  });

  // 2nd Level Spells
  static readonly MISTY_STEP = new Spell({
    id: 'misty-step',
    name: 'Misty Step',
    level: 2,
    school: 'conjuration',
    castingTime: 'bonus_action',
    range: 'self',
    components: ['V'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space.',
    classes: ['Sorcerer', 'Warlock', 'Wizard']
  });

  static readonly HOLD_PERSON = new Spell({
    id: 'hold-person',
    name: 'Hold Person',
    level: 2,
    school: 'enchantment',
    castingTime: 'action',
    range: { feet: 60 },
    components: ['V', 'S', 'M'],
    materials: 'a small straight piece of iron',
    duration: '1 minute',
    concentration: true,
    ritual: false,
    description: 'Choose a humanoid that you can see within range. The target must succeed on a wisdom saving throw or be paralyzed.',
    classes: ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Warlock', 'Wizard']
  });

  // 3rd Level Spells
  static readonly FIREBALL = new Spell({
    id: 'fireball',
    name: 'Fireball',
    level: 3,
    school: 'evocation',
    castingTime: 'action',
    range: { feet: 150 },
    components: ['V', 'S', 'M'],
    materials: 'a tiny ball of bat guano and sulfur',
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'A bright streak flashes from your pointing finger to a point you choose within range and then blossoms into a fiery explosion.',
    classes: ['Sorcerer', 'Wizard']
  });

  static readonly COUNTERSPELL = new Spell({
    id: 'counterspell',
    name: 'Counterspell',
    level: 3,
    school: 'abjuration',
    castingTime: 'reaction',
    range: { feet: 60 },
    components: ['S'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'You attempt to interrupt a creature in the process of casting a spell.',
    classes: ['Sorcerer', 'Warlock', 'Wizard']
  });

  static readonly HASTE = new Spell({
    id: 'haste',
    name: 'Haste',
    level: 3,
    school: 'transmutation',
    castingTime: 'action',
    range: { feet: 30 },
    components: ['V', 'S', 'M'],
    materials: 'a shaving of licorice root',
    duration: '1 minute',
    concentration: true,
    ritual: false,
    description: 'Choose a willing creature that you can see within range. Until the spell ends, the target\'s speed is doubled.',
    classes: ['Sorcerer', 'Wizard']
  });

  // Higher Level Spells
  static readonly DIMENSION_DOOR = new Spell({
    id: 'dimension-door',
    name: 'Dimension Door',
    level: 4,
    school: 'conjuration',
    castingTime: 'action',
    range: { feet: 500 },
    components: ['V'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'You teleport yourself from your current location to any other spot within range.',
    classes: ['Bard', 'Sorcerer', 'Warlock', 'Wizard']
  });

  static readonly WISH = new Spell({
    id: 'wish',
    name: 'Wish',
    level: 9,
    school: 'conjuration',
    castingTime: 'action',
    range: 'self',
    components: ['V'],
    duration: 'instantaneous',
    concentration: false,
    ritual: false,
    description: 'Wish is the mightiest spell a mortal creature can cast.',
    classes: ['Sorcerer', 'Wizard']
  });
}