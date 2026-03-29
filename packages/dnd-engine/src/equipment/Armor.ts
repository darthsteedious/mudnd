/**
 * Armor category types in D&D 5e
 */
export type ArmorCategory = 'light' | 'medium' | 'heavy' | 'shield';

/**
 * Dex bonus rules for armor types
 * - 'full': Light armor - add full DEX modifier
 * - 'max2': Medium armor - add DEX modifier, max +2
 * - 'none': Heavy armor - no DEX bonus
 */
export type DexBonusRule = 'full' | 'max2' | 'none';

/**
 * Cost in gold pieces
 */
export interface ArmorCost {
  gold: number;
}

/**
 * Options for creating Armor
 */
export interface ArmorOptions {
  id: string;
  name: string;
  category: ArmorCategory;
  baseAC: number;
  dexBonus: DexBonusRule;
  strengthRequirement?: number;
  stealthDisadvantage?: boolean;
  weight?: number;
  cost?: ArmorCost;
}

/**
 * Serialized armor data for persistence
 */
export interface ArmorData {
  id: string;
  name: string;
  category: ArmorCategory;
  baseAC: number;
  dexBonus: DexBonusRule;
  strengthRequirement?: number;
  stealthDisadvantage?: boolean;
  weight?: number;
  cost?: ArmorCost;
}

/**
 * Represents D&D 5e armor or shield with all its properties.
 */
export class Armor {
  readonly id: string;
  readonly name: string;
  readonly category: ArmorCategory;
  readonly baseAC: number;
  readonly dexBonus: DexBonusRule;
  readonly strengthRequirement?: number;
  readonly stealthDisadvantage?: boolean;
  readonly weight?: number;
  readonly cost?: ArmorCost;

  constructor(options: ArmorOptions) {
    this.id = options.id;
    this.name = options.name;
    this.category = options.category;
    this.baseAC = options.baseAC;
    this.dexBonus = options.dexBonus;
    this.strengthRequirement = options.strengthRequirement;
    this.stealthDisadvantage = options.stealthDisadvantage;
    this.weight = options.weight;
    this.cost = options.cost;
  }

  /**
   * Calculate AC for this armor given a DEX modifier
   */
  calculateAC(dexModifier: number): number {
    let totalAC = this.baseAC;

    if (this.dexBonus === 'full') {
      totalAC += dexModifier;
    } else if (this.dexBonus === 'max2') {
      // Medium armor: add DEX modifier, but max +2
      totalAC += Math.min(dexModifier, 2);
    }
    // Heavy armor and shields: no DEX bonus

    return totalAC;
  }

  /**
   * Returns true if this is a shield
   */
  isShield(): boolean {
    return this.category === 'shield';
  }

  /**
   * Returns true if this is heavy armor
   */
  isHeavyArmor(): boolean {
    return this.category === 'heavy';
  }

  /**
   * Returns true if this is medium armor
   */
  isMediumArmor(): boolean {
    return this.category === 'medium';
  }

  /**
   * Returns true if this is light armor
   */
  isLightArmor(): boolean {
    return this.category === 'light';
  }

  /**
   * Serialize the armor to a data object
   */
  toData(): ArmorData {
    const data: ArmorData = {
      id: this.id,
      name: this.name,
      category: this.category,
      baseAC: this.baseAC,
      dexBonus: this.dexBonus
    };

    if (this.strengthRequirement !== undefined) {
      data.strengthRequirement = this.strengthRequirement;
    }
    if (this.stealthDisadvantage !== undefined) {
      data.stealthDisadvantage = this.stealthDisadvantage;
    }
    if (this.weight !== undefined) {
      data.weight = this.weight;
    }
    if (this.cost !== undefined) {
      data.cost = this.cost;
    }

    return data;
  }

  /**
   * Create Armor from serialized data
   */
  static fromData(data: ArmorData): Armor {
    return new Armor({
      id: data.id,
      name: data.name,
      category: data.category,
      baseAC: data.baseAC,
      dexBonus: data.dexBonus,
      strengthRequirement: data.strengthRequirement,
      stealthDisadvantage: data.stealthDisadvantage,
      weight: data.weight,
      cost: data.cost
    });
  }

  // ============================================
  // Static Armor Instances (Common D&D 5e Armor)
  // ============================================

  // Light Armor
  static readonly PADDED = new Armor({
    id: 'padded',
    name: 'Padded',
    category: 'light',
    baseAC: 11,
    dexBonus: 'full',
    stealthDisadvantage: true,
    weight: 8,
    cost: { gold: 5 }
  });

  static readonly LEATHER = new Armor({
    id: 'leather',
    name: 'Leather',
    category: 'light',
    baseAC: 11,
    dexBonus: 'full',
    weight: 10,
    cost: { gold: 10 }
  });

  static readonly STUDDED_LEATHER = new Armor({
    id: 'studded-leather',
    name: 'Studded Leather',
    category: 'light',
    baseAC: 12,
    dexBonus: 'full',
    weight: 13,
    cost: { gold: 45 }
  });

  // Medium Armor
  static readonly HIDE = new Armor({
    id: 'hide',
    name: 'Hide',
    category: 'medium',
    baseAC: 12,
    dexBonus: 'max2',
    weight: 12,
    cost: { gold: 10 }
  });

  static readonly CHAIN_SHIRT = new Armor({
    id: 'chain-shirt',
    name: 'Chain Shirt',
    category: 'medium',
    baseAC: 13,
    dexBonus: 'max2',
    weight: 20,
    cost: { gold: 50 }
  });

  static readonly SCALE_MAIL = new Armor({
    id: 'scale-mail',
    name: 'Scale Mail',
    category: 'medium',
    baseAC: 14,
    dexBonus: 'max2',
    stealthDisadvantage: true,
    weight: 45,
    cost: { gold: 50 }
  });

  static readonly BREASTPLATE = new Armor({
    id: 'breastplate',
    name: 'Breastplate',
    category: 'medium',
    baseAC: 14,
    dexBonus: 'max2',
    weight: 20,
    cost: { gold: 400 }
  });

  static readonly HALF_PLATE = new Armor({
    id: 'half-plate',
    name: 'Half Plate',
    category: 'medium',
    baseAC: 15,
    dexBonus: 'max2',
    stealthDisadvantage: true,
    weight: 40,
    cost: { gold: 750 }
  });

  // Heavy Armor
  static readonly RING_MAIL = new Armor({
    id: 'ring-mail',
    name: 'Ring Mail',
    category: 'heavy',
    baseAC: 14,
    dexBonus: 'none',
    stealthDisadvantage: true,
    weight: 40,
    cost: { gold: 30 }
  });

  static readonly CHAIN_MAIL = new Armor({
    id: 'chain-mail',
    name: 'Chain Mail',
    category: 'heavy',
    baseAC: 16,
    dexBonus: 'none',
    strengthRequirement: 13,
    stealthDisadvantage: true,
    weight: 55,
    cost: { gold: 75 }
  });

  static readonly SPLINT = new Armor({
    id: 'splint',
    name: 'Splint',
    category: 'heavy',
    baseAC: 17,
    dexBonus: 'none',
    strengthRequirement: 15,
    stealthDisadvantage: true,
    weight: 60,
    cost: { gold: 200 }
  });

  static readonly PLATE = new Armor({
    id: 'plate',
    name: 'Plate',
    category: 'heavy',
    baseAC: 18,
    dexBonus: 'none',
    strengthRequirement: 15,
    stealthDisadvantage: true,
    weight: 65,
    cost: { gold: 1500 }
  });

  // Shields
  static readonly SHIELD = new Armor({
    id: 'shield',
    name: 'Shield',
    category: 'shield',
    baseAC: 2,
    dexBonus: 'none',
    weight: 6,
    cost: { gold: 10 }
  });
}