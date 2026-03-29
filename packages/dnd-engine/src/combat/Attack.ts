import { Die } from '../dice/Die';

/**
 * Interface for entities that can make attacks.
 */
export interface Attacker {
  id: string;
  proficiencyBonus: number;
  attackAbilityModifier: number;
}

/**
 * Interface for entities that can be targeted by attacks.
 */
export interface Target {
  id: string;
  armorClass: number;
}

/**
 * Options for creating an Attack instance.
 */
export interface AttackOptions<T extends Attacker, U extends Target> {
  /** The attacker making the attack */
  attacker: T;
  /** The target being attacked */
  target: U;
  /** Optional weapon name */
  weapon?: string;
  /** Whether the attack has advantage */
  advantage?: boolean;
  /** Whether the attack has disadvantage */
  disadvantage?: boolean;
  /** Factory function for creating dice (for testing) */
  dieFactory?: () => Die;
}

/**
 * Result of an attack roll.
 */
export interface AttackResult<T extends Attacker, U extends Target> {
  /** The attacker who made the attack */
  attacker: T;
  /** The target of the attack */
  target: U;
  /** Weapon used (if specified) */
  weapon?: string;
  /** The natural d20 roll(s) - single roll normally, two rolls for advantage/disadvantage */
  rolls: number[];
  /** The natural roll used (higher for advantage, lower for disadvantage) */
  naturalRoll: number;
  /** Total attack roll (natural + proficiency + ability modifier) */
  roll: number;
  /** Proficiency bonus added to the roll */
  proficiencyBonus: number;
  /** Ability modifier added to the roll */
  abilityModifier: number;
  /** Target's AC */
  targetAC: number;
  /** Whether the attack hit */
  hit: boolean;
  /** Whether the attack was a critical hit (natural 20) */
  criticalHit: boolean;
  /** Whether the attack was a critical miss (natural 1) */
  criticalMiss: boolean;
  /** Whether the attack had advantage */
  advantage: boolean;
  /** Whether the attack had disadvantage */
  disadvantage: boolean;
}

/**
 * Handles attack rolls in D&D 5e combat.
 *
 * Attack Roll: d20 + proficiency bonus + ability modifier
 *
 * Special cases:
 * - Natural 20: Automatic hit (critical hit)
 * - Natural 1: Automatic miss (critical miss)
 * - Advantage: Roll twice, take higher
 * - Disadvantage: Roll twice, take lower
 */
export class Attack<T extends Attacker, U extends Target> {
  readonly attacker: T;
  readonly target: U;
  readonly weapon?: string;
  readonly advantage: boolean;
  readonly disadvantage: boolean;
  private dieFactory: () => Die;

  constructor(options: AttackOptions<T, U>) {
    this.attacker = options.attacker;
    this.target = options.target;
    this.weapon = options.weapon;
    this.advantage = options.advantage ?? false;
    this.disadvantage = options.disadvantage ?? false;
    this.dieFactory = options.dieFactory ?? (() => Die.d20);

    if (this.advantage && this.disadvantage) {
      throw new Error('Cannot have both advantage and disadvantage');
    }
  }

  /**
   * Makes an attack roll against the target.
   * @returns The attack result
   */
  makeAttack(): AttackResult<T, U> {
    const die = this.dieFactory();
    let rolls: number[];
    let naturalRoll: number;

    if (this.advantage || this.disadvantage) {
      // Roll twice for advantage/disadvantage
      const roll1 = die.roll();
      const roll2 = die.roll();
      rolls = [roll1, roll2];
      naturalRoll = this.advantage ? Math.max(roll1, roll2) : Math.min(roll1, roll2);
    } else {
      // Single roll
      naturalRoll = die.roll();
      rolls = [naturalRoll];
    }

    // Check for critical hit/miss
    const isCriticalHit = rolls.includes(20);
    const isCriticalMiss = rolls.includes(1);

    // Calculate total attack roll
    const totalRoll = naturalRoll + this.attacker.proficiencyBonus + this.attacker.attackAbilityModifier;

    // Determine hit/miss
    // Natural 20 always hits, natural 1 always misses
    let hit: boolean;
    if (isCriticalMiss) {
      hit = false;
    } else if (isCriticalHit) {
      hit = true;
    } else {
      hit = totalRoll >= this.target.armorClass;
    }

    return {
      attacker: this.attacker,
      target: this.target,
      weapon: this.weapon,
      rolls,
      naturalRoll,
      roll: totalRoll,
      proficiencyBonus: this.attacker.proficiencyBonus,
      abilityModifier: this.attacker.attackAbilityModifier,
      targetAC: this.target.armorClass,
      hit,
      criticalHit: isCriticalHit,
      criticalMiss: isCriticalMiss,
      advantage: this.advantage,
      disadvantage: this.disadvantage
    };
  }
}