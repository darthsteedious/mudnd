/**
 * Weapon category types in D&D 5e
 */
export type WeaponCategory = 'simple' | 'martial';

/**
 * Weapon type (melee or ranged)
 */
export type WeaponType = 'melee' | 'ranged';

/**
 * Damage types for weapons
 */
export type DamageType = 'bludgeoning' | 'piercing' | 'slashing';

/**
 * Weapon properties in D&D 5e
 */
export type WeaponProperty =
  | 'finesse'
  | 'light'
  | 'heavy'
  | 'reach'
  | 'thrown'
  | 'twoHanded'
  | 'versatile'
  | 'ammunition'
  | 'loading'
  | 'special';

/**
 * Range information for ranged/thrown weapons
 */
export interface WeaponRange {
  min: number;
  max?: number;
}

/**
 * Damage configuration for weapons
 */
export interface WeaponDamage {
  dice: string;
  type: DamageType;
}

/**
 * Cost in gold pieces
 */
export interface WeaponCost {
  gold: number;
}

/**
 * Options for creating a Weapon
 */
export interface WeaponOptions {
  id: string;
  name: string;
  category: WeaponCategory;
  type: WeaponType;
  damage: WeaponDamage;
  properties: WeaponProperty[];
  versatileDamage?: string;
  weight?: number;
  cost?: WeaponCost;
  range?: WeaponRange;
}

/**
 * Serialized weapon data for persistence
 */
export interface WeaponData {
  id: string;
  name: string;
  category: WeaponCategory;
  type: WeaponType;
  damage: WeaponDamage;
  properties: WeaponProperty[];
  versatileDamage?: string;
  weight?: number;
  cost?: WeaponCost;
  range?: WeaponRange;
}

/**
 * Represents a D&D 5e weapon with all its properties.
 */
export class Weapon {
  readonly id: string;
  readonly name: string;
  readonly category: WeaponCategory;
  readonly type: WeaponType;
  readonly damage: WeaponDamage;
  readonly properties: WeaponProperty[];
  readonly versatileDamage?: string;
  readonly weight?: number;
  readonly cost?: WeaponCost;
  readonly range?: WeaponRange;

  constructor(options: WeaponOptions) {
    this.id = options.id;
    this.name = options.name;
    this.category = options.category;
    this.type = options.type;
    this.damage = options.damage;
    this.properties = options.properties;
    this.versatileDamage = options.versatileDamage;
    this.weight = options.weight;
    this.cost = options.cost;
    this.range = options.range;
  }

  /**
   * Check if the weapon has a specific property
   */
  hasProperty(property: WeaponProperty): boolean {
    return this.properties.includes(property);
  }

  /**
   * Returns true if this is a finesse weapon
   */
  isFinesse(): boolean {
    return this.hasProperty('finesse');
  }

  /**
   * Returns true if this is a ranged weapon
   */
  isRanged(): boolean {
    return this.type === 'ranged';
  }

  /**
   * Returns true if this is a two-handed weapon
   */
  isTwoHanded(): boolean {
    return this.hasProperty('twoHanded');
  }

  /**
   * Serialize the weapon to a data object
   */
  toData(): WeaponData {
    const data: WeaponData = {
      id: this.id,
      name: this.name,
      category: this.category,
      type: this.type,
      damage: this.damage,
      properties: this.properties
    };

    if (this.versatileDamage !== undefined) {
      data.versatileDamage = this.versatileDamage;
    }
    if (this.weight !== undefined) {
      data.weight = this.weight;
    }
    if (this.cost !== undefined) {
      data.cost = this.cost;
    }
    if (this.range !== undefined) {
      data.range = this.range;
    }

    return data;
  }

  /**
   * Create a Weapon from serialized data
   */
  static fromData(data: WeaponData): Weapon {
    return new Weapon({
      id: data.id,
      name: data.name,
      category: data.category,
      type: data.type,
      damage: data.damage,
      properties: data.properties,
      versatileDamage: data.versatileDamage,
      weight: data.weight,
      cost: data.cost,
      range: data.range
    });
  }

  // ============================================
  // Static Weapon Instances (Common D&D 5e Weapons)
  // ============================================

  // Simple Melee Weapons
  static readonly DAGGER = new Weapon({
    id: 'dagger',
    name: 'Dagger',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d4', type: 'piercing' },
    properties: ['finesse', 'light', 'thrown'],
    weight: 1,
    cost: { gold: 2 },
    range: { min: 20, max: 60 }
  });

  static readonly HANDAXE = new Weapon({
    id: 'handaxe',
    name: 'Handaxe',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d6', type: 'slashing' },
    properties: ['light', 'thrown'],
    weight: 2,
    cost: { gold: 5 },
    range: { min: 20, max: 60 }
  });

  static readonly LIGHT_HAMMER = new Weapon({
    id: 'light-hammer',
    name: 'Light Hammer',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d4', type: 'bludgeoning' },
    properties: ['light', 'thrown'],
    weight: 2,
    cost: { gold: 2 },
    range: { min: 20, max: 60 }
  });

  static readonly MACE = new Weapon({
    id: 'mace',
    name: 'Mace',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d6', type: 'bludgeoning' },
    properties: [],
    weight: 4,
    cost: { gold: 5 }
  });

  static readonly QUARTERSTAFF = new Weapon({
    id: 'quarterstaff',
    name: 'Quarterstaff',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d6', type: 'bludgeoning' },
    properties: ['versatile'],
    versatileDamage: '1d8',
    weight: 4,
    cost: { gold: 2 }
  });

  static readonly SHORTSWORD = new Weapon({
    id: 'shortsword',
    name: 'Shortsword',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d6', type: 'piercing' },
    properties: ['finesse', 'light'],
    weight: 2,
    cost: { gold: 10 }
  });

  static readonly SPEAR = new Weapon({
    id: 'spear',
    name: 'Spear',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d6', type: 'piercing' },
    properties: ['thrown', 'versatile'],
    versatileDamage: '1d8',
    weight: 3,
    cost: { gold: 1 },
    range: { min: 20, max: 60 }
  });

  // Simple Ranged Weapons
  static readonly LIGHT_CROSSBOW = new Weapon({
    id: 'light-crossbow',
    name: 'Light Crossbow',
    category: 'simple',
    type: 'ranged',
    damage: { dice: '1d8', type: 'piercing' },
    properties: ['ammunition', 'loading', 'twoHanded'],
    weight: 5,
    cost: { gold: 25 },
    range: { min: 80, max: 320 }
  });

  static readonly SHORTBOW = new Weapon({
    id: 'shortbow',
    name: 'Shortbow',
    category: 'simple',
    type: 'ranged',
    damage: { dice: '1d6', type: 'piercing' },
    properties: ['ammunition', 'twoHanded'],
    weight: 2,
    cost: { gold: 25 },
    range: { min: 80, max: 320 }
  });

  static readonly SLING = new Weapon({
    id: 'sling',
    name: 'Sling',
    category: 'simple',
    type: 'ranged',
    damage: { dice: '1d4', type: 'bludgeoning' },
    properties: ['ammunition'],
    weight: 0,
    cost: { gold: 0.1 },
    range: { min: 30, max: 120 }
  });

  // Martial Melee Weapons
  static readonly BATTLEAXE = new Weapon({
    id: 'battleaxe',
    name: 'Battleaxe',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'slashing' },
    properties: ['versatile'],
    versatileDamage: '1d10',
    weight: 4,
    cost: { gold: 10 }
  });

  static readonly FLAIL = new Weapon({
    id: 'flail',
    name: 'Flail',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'bludgeoning' },
    properties: [],
    weight: 2,
    cost: { gold: 10 }
  });

  static readonly GLAIVE = new Weapon({
    id: 'glaive',
    name: 'Glaive',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d10', type: 'slashing' },
    properties: ['heavy', 'reach', 'twoHanded'],
    weight: 6,
    cost: { gold: 20 }
  });

  static readonly GREATAXE = new Weapon({
    id: 'greataxe',
    name: 'Greataxe',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d12', type: 'slashing' },
    properties: ['heavy', 'twoHanded'],
    weight: 7,
    cost: { gold: 30 }
  });

  static readonly GREATCLUB = new Weapon({
    id: 'greatclub',
    name: 'Greatclub',
    category: 'simple',
    type: 'melee',
    damage: { dice: '1d8', type: 'bludgeoning' },
    properties: ['twoHanded'],
    weight: 10,
    cost: { gold: 0.02 }
  });

  static readonly GREATSWORD = new Weapon({
    id: 'greatsword',
    name: 'Greatsword',
    category: 'martial',
    type: 'melee',
    damage: { dice: '2d6', type: 'slashing' },
    properties: ['heavy', 'twoHanded'],
    weight: 6,
    cost: { gold: 50 }
  });

  static readonly HALBERD = new Weapon({
    id: 'halberd',
    name: 'Halberd',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d10', type: 'slashing' },
    properties: ['heavy', 'reach', 'twoHanded'],
    weight: 6,
    cost: { gold: 20 }
  });

  static readonly LANCE = new Weapon({
    id: 'lance',
    name: 'Lance',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d12', type: 'piercing' },
    properties: ['reach', 'special'],
    weight: 6,
    cost: { gold: 10 }
  });

  static readonly LONGSWORD = new Weapon({
    id: 'longsword',
    name: 'Longsword',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'slashing' },
    properties: ['versatile'],
    versatileDamage: '1d10',
    weight: 3,
    cost: { gold: 15 }
  });

  static readonly MAUL = new Weapon({
    id: 'maul',
    name: 'Maul',
    category: 'martial',
    type: 'melee',
    damage: { dice: '2d6', type: 'bludgeoning' },
    properties: ['heavy', 'twoHanded'],
    weight: 10,
    cost: { gold: 10 }
  });

  static readonly MORNINGSTAR = new Weapon({
    id: 'morningstar',
    name: 'Morningstar',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'piercing' },
    properties: [],
    weight: 4,
    cost: { gold: 15 }
  });

  static readonly PIKE = new Weapon({
    id: 'pike',
    name: 'Pike',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d10', type: 'piercing' },
    properties: ['heavy', 'reach', 'twoHanded'],
    weight: 18,
    cost: { gold: 5 }
  });

  static readonly RAPIER = new Weapon({
    id: 'rapier',
    name: 'Rapier',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'piercing' },
    properties: ['finesse'],
    weight: 2,
    cost: { gold: 25 }
  });

  static readonly SCIMITAR = new Weapon({
    id: 'scimitar',
    name: 'Scimitar',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d6', type: 'slashing' },
    properties: ['finesse', 'light'],
    weight: 3,
    cost: { gold: 25 }
  });

  static readonly TRIDENT = new Weapon({
    id: 'trident',
    name: 'Trident',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d6', type: 'piercing' },
    properties: ['thrown', 'versatile'],
    versatileDamage: '1d8',
    weight: 4,
    cost: { gold: 5 },
    range: { min: 20, max: 60 }
  });

  static readonly WAR_PICK = new Weapon({
    id: 'war-pick',
    name: 'War Pick',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'piercing' },
    properties: [],
    weight: 2,
    cost: { gold: 5 }
  });

  static readonly WARHAMMER = new Weapon({
    id: 'warhammer',
    name: 'Warhammer',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d8', type: 'bludgeoning' },
    properties: ['versatile'],
    versatileDamage: '1d10',
    weight: 2,
    cost: { gold: 15 }
  });

  static readonly WHIP = new Weapon({
    id: 'whip',
    name: 'Whip',
    category: 'martial',
    type: 'melee',
    damage: { dice: '1d4', type: 'slashing' },
    properties: ['finesse', 'reach'],
    weight: 3,
    cost: { gold: 2 }
  });

  // Martial Ranged Weapons
  static readonly BLOWGUN = new Weapon({
    id: 'blowgun',
    name: 'Blowgun',
    category: 'martial',
    type: 'ranged',
    damage: { dice: '1', type: 'piercing' },
    properties: ['ammunition', 'loading'],
    weight: 1,
    cost: { gold: 10 },
    range: { min: 25, max: 100 }
  });

  static readonly HAND_CROSSBOW = new Weapon({
    id: 'hand-crossbow',
    name: 'Hand Crossbow',
    category: 'martial',
    type: 'ranged',
    damage: { dice: '1d6', type: 'piercing' },
    properties: ['ammunition', 'light', 'loading'],
    weight: 3,
    cost: { gold: 75 },
    range: { min: 30, max: 120 }
  });

  static readonly HEAVY_CROSSBOW = new Weapon({
    id: 'heavy-crossbow',
    name: 'Heavy Crossbow',
    category: 'martial',
    type: 'ranged',
    damage: { dice: '1d10', type: 'piercing' },
    properties: ['ammunition', 'heavy', 'loading', 'twoHanded'],
    weight: 18,
    cost: { gold: 50 },
    range: { min: 100, max: 400 }
  });

  static readonly LONGBOW = new Weapon({
    id: 'longbow',
    name: 'Longbow',
    category: 'martial',
    type: 'ranged',
    damage: { dice: '1d8', type: 'piercing' },
    properties: ['ammunition', 'heavy', 'twoHanded'],
    weight: 2,
    cost: { gold: 50 },
    range: { min: 150, max: 600 }
  });

  static readonly NET = new Weapon({
    id: 'net',
    name: 'Net',
    category: 'martial',
    type: 'ranged',
    damage: { dice: '0', type: 'bludgeoning' },
    properties: ['special', 'thrown'],
    weight: 3,
    cost: { gold: 1 },
    range: { min: 5, max: 15 }
  });
}