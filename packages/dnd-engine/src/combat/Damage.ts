import { Die } from '../dice/Die';

/**
 * Damage types as defined in D&D 5e.
 */
export type DamageType =
  | 'slashing'
  | 'piercing'
  | 'bludgeoning'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'thunder'
  | 'acid'
  | 'poison'
  | 'psychic'
  | 'necrotic'
  | 'radiant'
  | 'force';

/**
 * Options for creating a Damage instance.
 */
export interface DamageOptions {
  /** Dice to roll for damage */
  dice: Array<{ count: number; die: Die }>;
  /** Ability modifier to add to damage */
  abilityModifier?: number;
  /** Whether this is a critical hit (doubles the dice) */
  criticalHit?: boolean;
  /** Whether the target has resistance to this damage type */
  resistance?: boolean;
  /** Whether the target has vulnerability to this damage type */
  vulnerability?: boolean;
  /** Whether the target is immune to this damage type */
  immunity?: boolean;
  /** Type of damage */
  damageType?: DamageType;
  /** Factory function for creating dice (for testing) */
  dieFactory?: () => Die;
}

/**
 * Detailed breakdown of damage calculation.
 */
export interface DamageBreakdown {
  /** Individual dice rolls */
  diceRolls: number[];
  /** Sum of all dice rolls */
  diceTotal: number;
  /** Ability modifier */
  modifier: number;
  /** Subtotal before resistance/vulnerability */
  subtotal: number;
  /** Whether resistance was applied */
  resistance: boolean;
  /** Whether vulnerability was applied */
  vulnerability: boolean;
  /** Final total after all modifiers */
  finalTotal: number;
}

/**
 * Result of a damage calculation.
 */
export interface DamageResult {
  /** Individual dice rolls */
  rolls: number[];
  /** Ability modifier */
  modifier: number;
  /** Total damage after all modifiers */
  total: number;
  /** Whether this was a critical hit */
  criticalHit: boolean;
  /** Whether resistance was applied */
  resistance: boolean;
  /** Whether vulnerability was applied */
  vulnerability: boolean;
  /** Whether immunity was applied */
  immunity: boolean;
  /** Type of damage (if specified) */
  damageType?: DamageType;
  /** Detailed breakdown of calculation */
  breakdown: DamageBreakdown;
}

/**
 * Handles damage calculation in D&D 5e.
 *
 * Damage Formula: roll weapon dice + ability modifier
 *
 * Special cases:
 * - Critical hit: Double the dice (not the modifier)
 * - Resistance: Half damage (rounded down)
 * - Vulnerability: Double damage
 * - Immunity: No damage
 * - Minimum damage: 1 (before resistance/vulnerability)
 */
export class Damage {
  readonly dice: Array<{ count: number; die: Die }>;
  readonly abilityModifier: number;
  readonly criticalHit: boolean;
  readonly resistance: boolean;
  readonly vulnerability: boolean;
  readonly immunity: boolean;
  readonly damageType?: DamageType;
  private dieFactory?: () => Die;

  constructor(options: DamageOptions) {
    this.dice = options.dice;
    this.abilityModifier = options.abilityModifier ?? 0;
    this.criticalHit = options.criticalHit ?? false;
    this.resistance = options.resistance ?? false;
    this.vulnerability = options.vulnerability ?? false;
    this.immunity = options.immunity ?? false;
    this.damageType = options.damageType;
    this.dieFactory = options.dieFactory;

    // Validation
    if (this.resistance && this.vulnerability) {
      throw new Error('Cannot have both resistance and vulnerability');
    }
    if (this.immunity && (this.resistance || this.vulnerability)) {
      throw new Error('Immunity overrides resistance and vulnerability');
    }
  }

  /**
   * Calculates the damage result.
   * @returns The damage result with rolls, total, and breakdown
   */
  calculate(): DamageResult {
    // If immune, return 0 damage
    if (this.immunity) {
      return {
        rolls: [],
        modifier: 0,
        total: 0,
        criticalHit: this.criticalHit,
        resistance: false,
        vulnerability: false,
        immunity: true,
        damageType: this.damageType,
        breakdown: {
          diceRolls: [],
          diceTotal: 0,
          modifier: 0,
          subtotal: 0,
          resistance: false,
          vulnerability: false,
          finalTotal: 0
        }
      };
    }

    // Roll the dice
    const rolls: number[] = [];
    const diceMultiplier = this.criticalHit ? 2 : 1;

    for (const { count, die } of this.dice) {
      const totalDice = count * diceMultiplier;
      for (let i = 0; i < totalDice; i++) {
        const roll = this.dieFactory ? this.dieFactory().roll() : die.roll();
        rolls.push(roll);
      }
    }

    // Calculate totals
    const diceTotal = rolls.reduce((sum, roll) => sum + roll, 0);
    const subtotal = Math.max(1, diceTotal + this.abilityModifier);

    // Apply resistance or vulnerability
    let finalTotal: number;
    if (this.resistance) {
      finalTotal = Math.floor(subtotal / 2);
    } else if (this.vulnerability) {
      finalTotal = subtotal * 2;
    } else {
      finalTotal = subtotal;
    }

    return {
      rolls,
      modifier: this.abilityModifier,
      total: finalTotal,
      criticalHit: this.criticalHit,
      resistance: this.resistance,
      vulnerability: this.vulnerability,
      immunity: false,
      damageType: this.damageType,
      breakdown: {
        diceRolls: rolls,
        diceTotal,
        modifier: this.abilityModifier,
        subtotal,
        resistance: this.resistance,
        vulnerability: this.vulnerability,
        finalTotal
      }
    };
  }
}