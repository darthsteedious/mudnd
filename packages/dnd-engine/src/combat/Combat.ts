import { Initiative, InitiativeEntry, Combatant as InitiativeCombatant } from './Initiative';
import { Conditions } from './Conditions';

/**
 * Combatant interface for the Combat class.
 * Extends the Initiative Combatant with conditions tracking.
 */
export interface Combatant extends InitiativeCombatant {
  /** The conditions affecting this combatant */
  conditions: Conditions;
}

/**
 * Represents a combatant's state in the initiative order.
 */
export interface CombatantState {
  /** Unique identifier */
  id: string;
  /** Initiative roll value */
  initiative: number;
  /** Dexterity modifier (for tiebreaking) */
  dexterityModifier: number;
}

/**
 * Represents the current state of combat for serialization.
 */
export interface CombatState {
  /** Current round number */
  round: number;
  /** ID of the combatant whose turn it is */
  currentCombatantId: string | undefined;
  /** Initiative order */
  order: CombatantState[];
}

/**
 * Manages a combat encounter with multiple combatants.
 * Uses Initiative for turn order and tracks conditions on combatants.
 */
export class Combat<T extends Combatant> {
  private initiative: Initiative<T>;
  private combatants: Map<string, T> = new Map();

  /**
   * Creates a new Combat encounter.
   */
  constructor() {
    this.initiative = new Initiative<T>();
  }

  /**
   * Adds a combatant to the encounter.
   * @param combatant The combatant to add
   * @param initiative Optional pre-rolled initiative value
   */
  addCombatant(combatant: T, initiative?: number): void {
    this.combatants.set(combatant.id, combatant);
    this.initiative.addCombatant(combatant, initiative);
  }

  /**
   * Removes a combatant from the encounter.
   * @param id The ID of the combatant to remove
   */
  removeCombatant(id: string): void {
    this.combatants.delete(id);
    this.initiative.removeCombatant(id);
  }

  /**
   * Gets a combatant by ID.
   * @param id The ID of the combatant
   * @returns The combatant, or undefined if not found
   */
  getCombatant(id: string): T | undefined {
    return this.combatants.get(id);
  }

  /**
   * Advances to the next turn in combat.
   * @returns The next combatant, or undefined if no combatants
   */
  nextTurn(): T | undefined {
    const entry = this.initiative.nextTurn();
    return entry?.combatant;
  }

  /**
   * Gets the combatant whose turn it currently is.
   * @returns The current combatant, or undefined if no combatants
   */
  getCurrentCombatant(): T | undefined {
    const entry = this.initiative.getCurrentCombatant();
    return entry?.combatant;
  }

  /**
   * Gets the current round number.
   */
  getRound(): number {
    return this.initiative.getRound();
  }

  /**
   * Gets the initiative order.
   * @returns Array of initiative entries in order
   */
  getOrder(): readonly InitiativeEntry<T>[] {
    return this.initiative.getOrder();
  }

  /**
   * Resets combat to the beginning of the encounter.
   * Does not remove combatants.
   */
  reset(): void {
    this.initiative.reset();
  }

  /**
   * Gets the current combat state for serialization.
   */
  getState(): CombatState {
    const order = this.initiative.getOrder();
    const currentEntry = this.initiative.getCurrentCombatant();

    return {
      round: this.initiative.getRound(),
      currentCombatantId: currentEntry?.combatant.id,
      order: order.map(entry => ({
        id: entry.combatant.id,
        initiative: entry.initiative,
        dexterityModifier: entry.dexterityModifier,
      })),
    };
  }
}