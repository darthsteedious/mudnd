import { Die, RandomGenerator } from '../dice/Die';

/**
 * Represents an entry in the initiative order.
 */
export interface InitiativeEntry<T> {
  /** The combatant entity */
  combatant: T;
  /** The rolled initiative value */
  initiative: number;
  /** The DEX modifier used as tiebreaker */
  dexterityModifier: number;
}

/**
 * Interface for objects that can participate in combat.
 * Generic type T must have id and dexterityModifier properties.
 */
export interface Combatant {
  id: string;
  dexterityModifier: number;
}

/**
 * Manages initiative order for combat encounters.
 * Tracks combatants, their initiative rolls, and turn order.
 * Handles ties by using DEX modifier as tiebreaker.
 */
export class Initiative<T extends Combatant> {
  private entries: InitiativeEntry<T>[] = [];
  private currentIndex: number = 0;
  private round: number = 1;
  private dieFactory: () => Die;

  /**
   * Creates a new Initiative tracker.
   * @param dieFactory Optional factory function to create Die instances (for seeded rolls)
   */
  constructor(dieFactory?: () => Die) {
    this.dieFactory = dieFactory ?? (() => Die.d20);
  }

  /**
   * Adds a combatant to the initiative order.
   * If no initiative is provided, rolls d20 + DEX modifier.
   * @param combatant The combatant to add
   * @param initiative Optional pre-rolled initiative value
   */
  addCombatant(combatant: T, initiative?: number): void {
    const initiativeValue = initiative ?? this.rollInitiative(combatant.dexterityModifier);

    this.entries.push({
      combatant,
      initiative: initiativeValue,
      dexterityModifier: combatant.dexterityModifier
    });

    this.sortEntries();
  }

  /**
   * Rolls initiative: d20 + DEX modifier
   */
  private rollInitiative(dexModifier: number): number {
    const die = this.dieFactory();
    return die.roll() + dexModifier;
  }

  /**
   * Sorts entries by initiative descending, then by DEX modifier descending.
   * Maintains stable sort order for ties in both.
   */
  private sortEntries(): void {
    // Use a stable sort with indices to maintain insertion order for ties
    const indexed = this.entries.map((entry, index) => ({ ...entry, _index: index }));

    indexed.sort((a, b) => {
      // First by initiative descending
      if (b.initiative !== a.initiative) {
        return b.initiative - a.initiative;
      }
      // Then by DEX modifier descending
      if (b.dexterityModifier !== a.dexterityModifier) {
        return b.dexterityModifier - a.dexterityModifier;
      }
      // Maintain stable order (insertion order)
      return a._index - b._index;
    });

    this.entries = indexed.map(({ _index, ...entry }) => entry) as InitiativeEntry<T>[];
  }

  /**
   * Removes a combatant from the initiative order.
   * @param id The ID of the combatant to remove
   */
  removeCombatant(id: string): void {
    const index = this.entries.findIndex(e => e.combatant.id === id);
    if (index !== -1) {
      // Adjust currentIndex if needed
      if (index < this.currentIndex) {
        this.currentIndex--;
      } else if (index === this.currentIndex && this.currentIndex === this.entries.length - 1) {
        // If removing the last combatant on their turn, go back to start
        this.currentIndex = 0;
      }
      this.entries.splice(index, 1);
    }
  }

  /**
   * Returns the current initiative order.
   */
  getOrder(): readonly InitiativeEntry<T>[] {
    return this.entries;
  }

  /**
   * Gets the combatant whose turn it currently is.
   * @returns The current combatant entry, or undefined if no combatants
   */
  getCurrentCombatant(): InitiativeEntry<T> | undefined {
    return this.entries[this.currentIndex];
  }

  /**
   * Advances to the next turn.
   * @returns The next combatant entry, or undefined if no combatants
   */
  nextTurn(): InitiativeEntry<T> | undefined {
    if (this.entries.length === 0) {
      return undefined;
    }

    this.currentIndex++;
    if (this.currentIndex >= this.entries.length) {
      this.currentIndex = 0;
      this.round++;
    }

    return this.getCurrentCombatant();
  }

  /**
   * Returns the current round number.
   */
  getRound(): number {
    return this.round;
  }

  /**
   * Returns the current turn index in the initiative order.
   */
  getTurnIndex(): number {
    return this.currentIndex;
  }

  /**
   * Resets the turn order to the beginning without removing combatants.
   */
  reset(): void {
    this.currentIndex = 0;
    this.round = 1;
  }

  /**
   * Rerolls initiative for a specific combatant.
   * @param id The ID of the combatant
   */
  rerollInitiative(id: string): void {
    const entry = this.entries.find(e => e.combatant.id === id);
    if (entry) {
      entry.initiative = this.rollInitiative(entry.dexterityModifier);
      this.sortEntries();
    }
  }

  /**
   * Rerolls initiative for all combatants.
   */
  rerollAll(): void {
    for (const entry of this.entries) {
      entry.initiative = this.rollInitiative(entry.dexterityModifier);
    }
    this.sortEntries();
    this.reset();
  }

  /**
   * Gets the initiative entry for a specific combatant.
   * @param id The ID of the combatant
   * @returns The entry, or undefined if not found
   */
  getCombatant(id: string): InitiativeEntry<T> | undefined {
    return this.entries.find(e => e.combatant.id === id);
  }
}