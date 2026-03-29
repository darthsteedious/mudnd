/**
 * Armor types as defined in D&D 5e.
 */
export type ArmorType = 'unarmored' | 'light' | 'medium' | 'heavy';

/**
 * Types of unarmored defense features.
 */
export type UnarmoredDefenseType = 'monk' | 'barbarian';

/**
 * Armor configuration.
 */
export interface ArmorConfig {
  /** Type of armor */
  type: 'light' | 'medium' | 'heavy';
  /** Base AC provided by the armor */
  baseAC: number;
}

/**
 * Natural armor configuration.
 */
export interface NaturalArmorConfig {
  /** Base AC provided by natural armor */
  baseAC: number;
}

/**
 * AC calculation breakdown for transparency.
 */
export interface ACBreakdown {
  /** Base AC (10 for unarmored, armor base AC otherwise) */
  base: number;
  /** DEX modifier applied (may be capped by armor type) */
  dexterityModifier: number;
  /** WIS modifier (Monk unarmored defense only) */
  wisdomModifier?: number;
  /** CON modifier (Barbarian unarmored defense only) */
  constitutionModifier?: number;
  /** Shield bonus (+2 if equipped) */
  shield: number;
  /** Magic bonus */
  magicBonus: number;
  /** Total AC */
  total: number;
}

/**
 * Options for creating an AC instance.
 */
export interface ACOptions {
  /** DEX modifier */
  dexterityModifier: number;
  /** WIS modifier (for Monk unarmored defense) */
  wisdomModifier?: number;
  /** CON modifier (for Barbarian unarmored defense) */
  constitutionModifier?: number;
  /** Equipped armor */
  armor?: ArmorConfig;
  /** Whether a shield is equipped */
  shield?: boolean;
  /** Magic bonus to AC */
  magicBonus?: number;
  /** Natural armor (for creatures/traits like Lizardfolk) */
  naturalArmor?: NaturalArmorConfig;
  /** Unarmored defense feature type */
  unarmoredDefense?: UnarmoredDefenseType;
}

/**
 * Calculates Armor Class (AC) for a character or creature.
 *
 * Supports:
 * - Unarmored defense (10 + DEX)
 * - Monk unarmored defense (10 + DEX + WIS)
 * - Barbarian unarmored defense (10 + DEX + CON)
 * - Light armor (base AC + DEX)
 * - Medium armor (base AC + DEX, max +2)
 * - Heavy armor (base AC, no DEX)
 * - Shields (+2 AC)
 * - Natural armor (base AC + DEX)
 * - Magic bonuses
 */
export class AC {
  private dexterityModifier: number;
  private wisdomModifier: number;
  private constitutionModifier: number;
  private armor?: ArmorConfig;
  private shield: boolean;
  private magicBonus: number;
  private naturalArmor?: NaturalArmorConfig;
  private unarmoredDefense?: UnarmoredDefenseType;

  constructor(options: ACOptions) {
    this.dexterityModifier = options.dexterityModifier ?? 0;
    this.wisdomModifier = options.wisdomModifier ?? 0;
    this.constitutionModifier = options.constitutionModifier ?? 0;
    this.armor = options.armor;
    this.shield = options.shield ?? false;
    this.magicBonus = options.magicBonus ?? 0;
    this.naturalArmor = options.naturalArmor;
    this.unarmoredDefense = options.unarmoredDefense;
  }

  /**
   * Calculates and returns the total AC.
   */
  getValue(): number {
    let base: number;
    let dexMod: number;

    if (this.naturalArmor) {
      // Natural armor takes precedence
      base = this.naturalArmor.baseAC;
      dexMod = this.dexterityModifier;
    } else if (this.armor) {
      // Wearing armor
      base = this.armor.baseAC;
      dexMod = this.applyDexCap(this.dexterityModifier, this.armor.type);
    } else {
      // Unarmored
      base = 10;
      dexMod = this.dexterityModifier;
    }

    let total = base + dexMod;

    // Add shield bonus
    if (this.shield) {
      total += 2;
    }

    // Add magic bonus
    total += this.magicBonus;

    // Add unarmored defense bonus (only when not wearing armor and no natural armor)
    if (!this.armor && !this.naturalArmor && this.unarmoredDefense) {
      if (this.unarmoredDefense === 'monk') {
        total += this.wisdomModifier;
      } else if (this.unarmoredDefense === 'barbarian') {
        total += this.constitutionModifier;
      }
    }

    // Minimum AC is 1
    return Math.max(1, total);
  }

  /**
   * Applies the DEX modifier cap based on armor type.
   */
  private applyDexCap(dexMod: number, armorType: ArmorType): number {
    switch (armorType) {
      case 'light':
        return dexMod; // Full DEX
      case 'medium':
        return Math.min(dexMod, 2); // Max +2
      case 'heavy':
        return 0; // No DEX
      case 'unarmored':
      default:
        return dexMod;
    }
  }

  /**
   * Returns the current armor type.
   */
  getArmorType(): ArmorType {
    if (this.naturalArmor) {
      return 'unarmored'; // Natural armor is considered unarmored for type purposes
    }
    if (this.armor) {
      return this.armor.type;
    }
    return 'unarmored';
  }

  /**
   * Returns a detailed breakdown of the AC calculation.
   */
  getBreakdown(): ACBreakdown {
    let base: number;
    let dexMod: number;
    let wisdomMod = 0;
    let conMod = 0;

    if (this.naturalArmor) {
      base = this.naturalArmor.baseAC;
      dexMod = this.dexterityModifier;
    } else if (this.armor) {
      base = this.armor.baseAC;
      dexMod = this.applyDexCap(this.dexterityModifier, this.armor.type);
    } else {
      base = 10;
      dexMod = this.dexterityModifier;
    }

    // Calculate unarmored defense modifiers
    if (!this.armor && !this.naturalArmor && this.unarmoredDefense) {
      if (this.unarmoredDefense === 'monk') {
        wisdomMod = this.wisdomModifier;
      } else if (this.unarmoredDefense === 'barbarian') {
        conMod = this.constitutionModifier;
      }
    }

    const total = base + dexMod + wisdomMod + conMod +
      (this.shield ? 2 : 0) +
      this.magicBonus;

    const breakdown: ACBreakdown = {
      base,
      dexterityModifier: dexMod,
      shield: this.shield ? 2 : 0,
      magicBonus: this.magicBonus,
      total: Math.max(1, total)
    };

    if (wisdomMod !== 0) {
      breakdown.wisdomModifier = wisdomMod;
    }
    if (conMod !== 0) {
      breakdown.constitutionModifier = conMod;
    }

    return breakdown;
  }

  /**
   * Creates a copy of this AC instance.
   */
  clone(): AC {
    return new AC({
      dexterityModifier: this.dexterityModifier,
      wisdomModifier: this.wisdomModifier,
      constitutionModifier: this.constitutionModifier,
      armor: this.armor ? { ...this.armor } : undefined,
      shield: this.shield,
      magicBonus: this.magicBonus,
      naturalArmor: this.naturalArmor ? { ...this.naturalArmor } : undefined,
      unarmoredDefense: this.unarmoredDefense
    });
  }

  /**
   * Sets new armor configuration.
   */
  setArmor(armor: ArmorConfig | undefined): void {
    this.armor = armor ? { ...armor } : undefined;
  }

  /**
   * Sets whether a shield is equipped.
   */
  setShield(shield: boolean): void {
    this.shield = shield;
  }

  /**
   * Sets the magic bonus.
   */
  setMagicBonus(bonus: number): void {
    this.magicBonus = bonus;
  }

  /**
   * Sets the DEX modifier.
   */
  setDexterityModifier(modifier: number): void {
    this.dexterityModifier = modifier;
  }

  /**
   * Sets the WIS modifier (for Monk unarmored defense).
   */
  setWisdomModifier(modifier: number): void {
    this.wisdomModifier = modifier;
  }

  /**
   * Sets the CON modifier (for Barbarian unarmored defense).
   */
  setConstitutionModifier(modifier: number): void {
    this.constitutionModifier = modifier;
  }
}