/**
 * Spellcasting ability types
 */
export type SpellcastingAbility = 'intelligence' | 'wisdom' | 'charisma';

/**
 * Options for creating a Spellcasting instance
 */
export interface SpellcastingOptions {
  ability: SpellcastingAbility;
  proficiencyBonus: number;
  abilityModifier: number;
}

/**
 * Serialized spellcasting data
 */
export interface SpellcastingData {
  ability: SpellcastingAbility;
  proficiencyBonus: number;
  abilityModifier: number;
}

/**
 * Manages spellcasting ability for a character.
 *
 * Spell attack modifier = proficiency bonus + spellcasting ability modifier
 * Spell save DC = 8 + proficiency bonus + spellcasting ability modifier
 *
 * Intelligence casters: Wizard, Artificer
 * Wisdom casters: Cleric, Druid, Ranger, Paladin, Monk (some features)
 * Charisma casters: Bard, Sorcerer, Warlock, Paladin
 */
export class Spellcasting {
  readonly ability: SpellcastingAbility;
  private _proficiencyBonus: number;
  private _abilityModifier: number;

  constructor(options: SpellcastingOptions) {
    this.ability = options.ability;
    this._proficiencyBonus = options.proficiencyBonus;
    this._abilityModifier = options.abilityModifier;
  }

  /**
   * Get the proficiency bonus
   */
  get proficiencyBonus(): number {
    return this._proficiencyBonus;
  }

  /**
   * Get the ability modifier
   */
  get abilityModifier(): number {
    return this._abilityModifier;
  }

  /**
   * Calculate the spell attack modifier.
   * This is added to attack rolls for spells.
   * Formula: proficiency bonus + ability modifier
   */
  get spellAttackModifier(): number {
    return this._proficiencyBonus + this._abilityModifier;
  }

  /**
   * Calculate the spell save DC.
   * This is the DC for saving throws against the character's spells.
   * Formula: 8 + proficiency bonus + ability modifier
   */
  get spellSaveDC(): number {
    return 8 + this._proficiencyBonus + this._abilityModifier;
  }

  /**
   * Update the proficiency bonus (mutates this instance)
   */
  updateProficiency(bonus: number): void {
    this._proficiencyBonus = bonus;
  }

  /**
   * Update the ability modifier (mutates this instance)
   */
  updateAbilityModifier(modifier: number): void {
    this._abilityModifier = modifier;
  }

  /**
   * Create a new Spellcasting with updated proficiency bonus
   */
  withProficiency(bonus: number): Spellcasting {
    return new Spellcasting({
      ability: this.ability,
      proficiencyBonus: bonus,
      abilityModifier: this._abilityModifier
    });
  }

  /**
   * Create a new Spellcasting with updated ability modifier
   */
  withAbilityModifier(modifier: number): Spellcasting {
    return new Spellcasting({
      ability: this.ability,
      proficiencyBonus: this._proficiencyBonus,
      abilityModifier: modifier
    });
  }

  /**
   * Serialize to data object
   */
  toData(): SpellcastingData {
    return {
      ability: this.ability,
      proficiencyBonus: this._proficiencyBonus,
      abilityModifier: this._abilityModifier
    };
  }

  /**
   * Create from serialized data
   */
  static fromData(data: SpellcastingData): Spellcasting {
    return new Spellcasting({
      ability: data.ability,
      proficiencyBonus: data.proficiencyBonus,
      abilityModifier: data.abilityModifier
    });
  }

  // ============================================
  // Static Helper Methods
  // ============================================

  /**
   * Map of classes to their spellcasting abilities
   */
  private static readonly CLASS_SPELLCASTING_ABILITIES: Record<string, SpellcastingAbility> = {
    // Intelligence-based casters
    wizard: 'intelligence',
    artificer: 'intelligence',

    // Wisdom-based casters
    cleric: 'wisdom',
    druid: 'wisdom',
    ranger: 'wisdom',
    paladin: 'charisma', // Paladin uses Charisma!

    // Charisma-based casters
    bard: 'charisma',
    sorcerer: 'charisma',
    warlock: 'charisma'
  };

  /**
   * Get the spellcasting ability for a class
   * @returns The spellcasting ability or undefined if the class is not a spellcaster
   */
  static getSpellcastingAbility(className: string): SpellcastingAbility | undefined {
    return this.CLASS_SPELLCASTING_ABILITIES[className.toLowerCase()];
  }

  /**
   * Check if a class is a spellcaster
   */
  static isSpellcaster(className: string): boolean {
    return className.toLowerCase() in this.CLASS_SPELLCASTING_ABILITIES;
  }

  /**
   * Create a Spellcasting instance for a specific class
   */
  static forClass(
    className: string,
    proficiencyBonus: number,
    abilityModifier: number
  ): Spellcasting {
    const ability = this.getSpellcastingAbility(className);

    if (!ability) {
      throw new Error(`${className} is not a spellcasting class`);
    }

    return new Spellcasting({
      ability,
      proficiencyBonus,
      abilityModifier
    });
  }
}