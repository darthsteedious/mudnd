/**
 * Spell slot data for a specific level
 */
export interface SlotData {
  level: number;
  max: number;
  available: number;
}

/**
 * Serialized spell slots data
 */
export interface SpellSlotsData {
  className: string;
  level: number;
  slots: { [level: number]: { max: number; available: number } };
}

/**
 * Options for creating SpellSlots
 */
export interface SpellSlotsOptions {
  className: string;
  level: number;
}

/**
 * Multi-class configuration
 */
export interface MulticlassEntry {
  className: string;
  level: number;
}

/**
 * Slot progression tables for D&D 5e
 * Full casters: Bard, Cleric, Druid, Sorcerer, Wizard
 * Half casters: Paladin, Ranger (round down for caster level)
 * Third casters: Eldritch Knight (Fighter), Arcane Trickster (Rogue)
 * Pact Magic: Warlock (separate progression)
 */
export class SlotProgression {
  // Full caster slot progression by character level
  // Index is level (1-20), value is array of [1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th]
  private static readonly FULL_CASTER_SLOTS: { [level: number]: number[] } = {
    1: [2, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [3, 0, 0, 0, 0, 0, 0, 0, 0],
    3: [4, 2, 0, 0, 0, 0, 0, 0, 0],
    4: [4, 3, 0, 0, 0, 0, 0, 0, 0],
    5: [4, 3, 2, 0, 0, 0, 0, 0, 0],
    6: [4, 3, 3, 0, 0, 0, 0, 0, 0],
    7: [4, 3, 3, 1, 0, 0, 0, 0, 0],
    8: [4, 3, 3, 2, 0, 0, 0, 0, 0],
    9: [4, 3, 3, 3, 1, 0, 0, 0, 0],
    10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
    11: [4, 3, 3, 3, 2, 1, 0, 0, 0],
    12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
    13: [4, 3, 3, 3, 2, 1, 1, 0, 0],
    14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
    15: [4, 3, 3, 3, 2, 1, 1, 1, 0],
    16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
    17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
    18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
    19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
    20: [4, 3, 3, 3, 3, 2, 2, 1, 1]
  };

  // Half caster slot progression (Paladin, Ranger)
  // Level is halved and rounded down for slot calculation
  private static readonly HALF_CASTER_SLOTS: { [level: number]: number[] } = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [2, 0, 0, 0, 0, 0, 0, 0, 0],
    3: [3, 0, 0, 0, 0, 0, 0, 0, 0],
    4: [3, 0, 0, 0, 0, 0, 0, 0, 0],
    5: [4, 2, 0, 0, 0, 0, 0, 0, 0],
    6: [4, 2, 0, 0, 0, 0, 0, 0, 0],
    7: [4, 3, 0, 0, 0, 0, 0, 0, 0],
    8: [4, 3, 0, 0, 0, 0, 0, 0, 0],
    9: [4, 3, 2, 0, 0, 0, 0, 0, 0],
    10: [4, 3, 2, 0, 0, 0, 0, 0, 0],
    11: [4, 3, 3, 0, 0, 0, 0, 0, 0],
    12: [4, 3, 3, 0, 0, 0, 0, 0, 0],
    13: [4, 3, 3, 1, 0, 0, 0, 0, 0],
    14: [4, 3, 3, 1, 0, 0, 0, 0, 0],
    15: [4, 3, 3, 2, 0, 0, 0, 0, 0],
    16: [4, 3, 3, 2, 0, 0, 0, 0, 0],
    17: [4, 3, 3, 3, 1, 0, 0, 0, 0],
    18: [4, 3, 3, 3, 1, 0, 0, 0, 0],
    19: [4, 3, 3, 3, 1, 0, 0, 0, 0],
    20: [4, 3, 3, 3, 1, 0, 0, 0, 0]
  };

  // Warlock (Pact Magic) slot progression
  // Warlock slots are different - they're all at the same level
  private static readonly WARLOCK_SLOTS: { [level: number]: { count: number; level: number } } = {
    1: { count: 1, level: 1 },
    2: { count: 2, level: 1 },
    3: { count: 2, level: 2 },
    4: { count: 2, level: 2 },
    5: { count: 2, level: 3 },
    6: { count: 2, level: 3 },
    7: { count: 2, level: 4 },
    8: { count: 2, level: 4 },
    9: { count: 2, level: 5 },
    10: { count: 2, level: 5 },
    11: { count: 3, level: 5 },
    12: { count: 3, level: 5 },
    13: { count: 3, level: 5 },
    14: { count: 3, level: 5 },
    15: { count: 3, level: 5 },
    16: { count: 3, level: 5 },
    17: { count: 4, level: 5 },
    18: { count: 4, level: 5 },
    19: { count: 4, level: 5 },
    20: { count: 4, level: 5 }
  };

  // Full caster classes
  private static readonly FULL_CASTERS = ['bard', 'cleric', 'druid', 'sorcerer', 'wizard'];

  // Half caster classes (paladin and ranger)
  private static readonly HALF_CASTERS = ['paladin', 'ranger'];

  // Warlock (Pact Magic)
  private static readonly WARLOCK = 'warlock';

  /**
   * Get spell slots for a class at a given level
   */
  static getSlotsForLevel(className: string, level: number): { [level: number]: number } {
    const normalizedClass = className.toLowerCase();

    if (normalizedClass === this.WARLOCK) {
      const warlockData = this.WARLOCK_SLOTS[level];
      if (!warlockData) {
        return {};
      }
      return { [warlockData.level]: warlockData.count };
    }

    let slots: number[];

    if (this.FULL_CASTERS.includes(normalizedClass)) {
      slots = this.FULL_CASTER_SLOTS[level] || [];
    } else if (this.HALF_CASTERS.includes(normalizedClass)) {
      slots = this.HALF_CASTER_SLOTS[level] || [];
    } else {
      // Non-caster or Eldritch Knight/Arcane Trickster
      return {};
    }

    const result: { [level: number]: number } = {};
    slots.forEach((count, index) => {
      if (count > 0) {
        result[index + 1] = count;
      }
    });

    return result;
  }

  /**
   * Calculate effective caster level for multi-classing
   */
  static getEffectiveCasterLevel(classes: MulticlassEntry[]): number {
    let casterLevel = 0;

    for (const entry of classes) {
      const normalizedClass = entry.className.toLowerCase();

      if (this.FULL_CASTERS.includes(normalizedClass)) {
        casterLevel += entry.level;
      } else if (this.HALF_CASTERS.includes(normalizedClass)) {
        casterLevel += Math.floor(entry.level / 2);
      }
      // Eldritch Knight and Arcane Trickster add 1/3 level, but for simplicity
      // we're treating them as non-casters here
    }

    return Math.min(casterLevel, 20);
  }

  /**
   * Check if a class is a caster
   */
  static isCaster(className: string): boolean {
    const normalizedClass = className.toLowerCase();
    return this.FULL_CASTERS.includes(normalizedClass) ||
           this.HALF_CASTERS.includes(normalizedClass) ||
           normalizedClass === this.WARLOCK;
  }
}

/**
 * Manages spell slots for a character
 */
export class SpellSlots {
  readonly className: string;
  readonly level: number;
  private slots: Map<number, { max: number; available: number }>;

  constructor(options: SpellSlotsOptions) {
    this.className = options.className.toLowerCase();
    this.level = options.level;

    // Initialize slots from progression
    const progression = SlotProgression.getSlotsForLevel(this.className, this.level);

    this.slots = new Map();

    for (const [level, count] of Object.entries(progression)) {
      const slotLevel = parseInt(level, 10);
      this.slots.set(slotLevel, { max: count, available: count });
    }
  }

  /**
   * Get the maximum number of slots for a spell level
   */
  getMaxSlots(spellLevel: number): number {
    this.validateSpellLevel(spellLevel);
    const slot = this.slots.get(spellLevel);
    return slot?.max ?? 0;
  }

  /**
   * Get the number of available slots for a spell level
   */
  getAvailableSlots(spellLevel: number): number {
    this.validateSpellLevel(spellLevel);
    const slot = this.slots.get(spellLevel);
    return slot?.available ?? 0;
  }

  /**
   * Check if a slot is available for a spell level
   */
  hasSlotAvailable(spellLevel: number): boolean {
    return this.getAvailableSlots(spellLevel) > 0;
  }

  /**
   * Use a spell slot
   * @returns true if the slot was used, false if no slots available
   */
  useSlot(spellLevel: number): boolean {
    this.validateSpellLevel(spellLevel);
    const slot = this.slots.get(spellLevel);

    if (!slot || slot.available <= 0) {
      return false;
    }

    slot.available--;
    return true;
  }

  /**
   * Recover slots on a long rest
   */
  longRest(): void {
    for (const [level, slot] of this.slots) {
      slot.available = slot.max;
    }
  }

  /**
   * Recover slots on a short rest
   * For Warlock (Pact Magic), short rest restores all slots
   * For other casters, short rest does not restore slots
   */
  shortRest(): void {
    if (this.className === 'warlock') {
      this.longRest();
    }
  }

  /**
   * Recover specific slots (for features like Arcane Recovery)
   */
  recoverSlots(spellLevel: number, count: number): void {
    this.validateSpellLevel(spellLevel);
    const slot = this.slots.get(spellLevel);

    if (slot) {
      slot.available = Math.min(slot.available + count, slot.max);
    }
  }

  /**
   * Get all available slots by level
   */
  getAllAvailableSlots(): { [level: number]: number } {
    const result: { [level: number]: number } = {};
    for (const [level, slot] of this.slots) {
      if (slot.available > 0) {
        result[level] = slot.available;
      }
    }
    return result;
  }

  /**
   * Get all max slots by level
   */
  getAllMaxSlots(): { [level: number]: number } {
    const result: { [level: number]: number } = {};
    for (const [level, slot] of this.slots) {
      result[level] = slot.max;
    }
    return result;
  }

  /**
   * Validate that a spell level is valid (1-9)
   */
  private validateSpellLevel(spellLevel: number): void {
    if (spellLevel < 1 || spellLevel > 9) {
      throw new Error(`Invalid spell level: ${spellLevel}. Must be between 1 and 9.`);
    }
  }

  /**
   * Serialize to data object
   */
  toData(): SpellSlotsData {
    const slots: { [level: number]: { max: number; available: number } } = {};
    for (const [level, slot] of this.slots) {
      slots[level] = { max: slot.max, available: slot.available };
    }
    return {
      className: this.className,
      level: this.level,
      slots
    };
  }

  /**
   * Create from serialized data
   */
  static fromData(data: SpellSlotsData): SpellSlots {
    const spellSlots = new SpellSlots({
      className: data.className,
      level: data.level
    });

    // Restore the available slots from saved data
    for (const [level, slotData] of Object.entries(data.slots)) {
      const levelNum = parseInt(level, 10);
      const slot = spellSlots.slots.get(levelNum);
      if (slot) {
        slot.available = slotData.available;
      }
    }

    return spellSlots;
  }

  /**
   * Create spell slots from a multi-class configuration
   */
  static fromMulticlass(classes: MulticlassEntry[]): SpellSlots {
    // Get effective caster level
    const effectiveLevel = SlotProgression.getEffectiveCasterLevel(classes);

    // For multiclassing, we use the full caster progression table
    // regardless of which classes are combined, use 'wizard' as the canonical full caster
    const progression = SlotProgression.getSlotsForLevel('wizard', effectiveLevel);

    const spellSlots = Object.create(SpellSlots.prototype);
    spellSlots.className = 'multiclass';
    spellSlots.level = effectiveLevel;
    spellSlots.slots = new Map();

    for (const [level, count] of Object.entries(progression)) {
      const slotLevel = parseInt(level, 10);
      if (count > 0) {
        spellSlots.slots.set(slotLevel, { max: count, available: count });
      }
    }

    return spellSlots;
  }
}