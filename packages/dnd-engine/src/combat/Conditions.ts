/**
 * D&D 5e condition types as defined in the Player's Handbook.
 */
export type ConditionType =
  | 'blinded'
  | 'charmed'
  | 'deafened'
  | 'exhausted'
  | 'frightened'
  | 'grappled'
  | 'incapacitated'
  | 'invisible'
  | 'paralyzed'
  | 'petrified'
  | 'poisoned'
  | 'prone'
  | 'restrained'
  | 'stunned'
  | 'unconscious';

/**
 * Represents a condition's effects on a character.
 * Based on D&D 5e condition rules.
 */
export interface Condition {
  /** The type of condition */
  type: ConditionType;
  /** Level of exhaustion (1-6), only for exhausted condition */
  level?: number;
  /** The creature has disadvantage on attack rolls */
  attackDisadvantage: boolean;
  /** The creature has advantage on attack rolls */
  attackAdvantage: boolean;
  /** Attacks against the creature have advantage */
  defenseAdvantage: boolean;
  /** Attacks against the creature have disadvantage */
  defenseDisadvantage: boolean;
  /** The creature has disadvantage on saving throws */
  savingThrowDisadvantage: boolean;
  /** The creature's speed is reduced to 0 */
  speedZero: boolean;
  /** The creature can't take actions */
  cantTakeActions: boolean;
  /** The creature can't move */
  cantMove: boolean;
  /** The creature can't speak */
  cantSpeak: boolean;
  /** The creature can't take reactions */
  cantTakeReactions: boolean;
  /** The creature is dead (exhaustion level 6) */
  isDead: boolean;
}

/**
 * Condition data for serialization.
 */
export interface ConditionData {
  type: ConditionType;
  level?: number;
}

/**
 * Condition definitions with their effects.
 * Based on D&D 5e rules.
 */
const CONDITION_DEFINITIONS: Record<ConditionType, Omit<Condition, 'type' | 'level'>> = {
  blinded: {
    attackDisadvantage: true,
    attackAdvantage: false,
    defenseAdvantage: true,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  charmed: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  deafened: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  exhausted: {
    // Base exhaustion effects - level-specific effects handled in createCondition
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  frightened: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  grappled: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: true,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  incapacitated: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: true,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: true,
    isDead: false,
  },
  invisible: {
    attackDisadvantage: false,
    attackAdvantage: true, // Invisible creatures have advantage on attacks
    defenseAdvantage: false,
    defenseDisadvantage: true, // Attacks against have disadvantage
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  paralyzed: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: true,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: true,
    cantMove: true, // Per PHB: can't move
    cantSpeak: false,
    cantTakeReactions: true,
    isDead: false,
  },
  petrified: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: true,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: true,
    cantMove: true, // Per PHB: can't move
    cantSpeak: true, // Per PHB: can't speak
    cantTakeReactions: true,
    isDead: false,
  },
  poisoned: {
    attackDisadvantage: true,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: false,
    savingThrowDisadvantage: true,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  prone: {
    attackDisadvantage: true,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: true,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  restrained: {
    attackDisadvantage: true,
    attackAdvantage: false,
    defenseAdvantage: false,
    defenseDisadvantage: true,
    savingThrowDisadvantage: false,
    speedZero: true,
    cantTakeActions: false,
    cantMove: false,
    cantSpeak: false,
    cantTakeReactions: false,
    isDead: false,
  },
  stunned: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: true,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: true,
    cantMove: true, // Per PHB: can't move
    cantSpeak: false,
    cantTakeReactions: true,
    isDead: false,
  },
  unconscious: {
    attackDisadvantage: false,
    attackAdvantage: false,
    defenseAdvantage: true,
    defenseDisadvantage: false,
    savingThrowDisadvantage: false,
    speedZero: false,
    cantTakeActions: true,
    cantMove: true, // Per PHB: can't move
    cantSpeak: true, // Per PHB: can't speak
    cantTakeReactions: true,
    isDead: false,
  },
};

/**
 * Creates a condition object with the appropriate effects.
 * @param type The condition type
 * @param level The exhaustion level (only for exhausted condition)
 */
function createCondition(type: ConditionType, level?: number): Condition {
  const base = CONDITION_DEFINITIONS[type];
  const condition: Condition = {
    type,
    ...base,
    level: type === 'exhausted' ? level ?? 1 : undefined,
  };

  // Handle exhaustion level-specific effects
  if (type === 'exhausted' && level !== undefined) {
    // Level 1: Disadvantage on ability checks
    if (level >= 1) {
      condition.savingThrowDisadvantage = false; // Ability checks, not saving throws
    }
    // Level 2: Speed halved (not directly modeled in Condition)
    // Level 3: Disadvantage on attack rolls and saving throws
    if (level >= 3) {
      condition.attackDisadvantage = true;
      condition.savingThrowDisadvantage = true;
    }
    // Level 4: Hit point maximum halved (not directly modeled)
    // Level 5: Speed reduced to 0
    if (level >= 5) {
      condition.speedZero = true;
    }
    // Level 6: Death
    if (level >= 6) {
      condition.isDead = true;
    }
  }

  return condition;
}

/**
 * Tracks active conditions on a character.
 * Manages D&D 5e conditions and their effects.
 */
export class Conditions {
  private activeConditions: Map<ConditionType, Condition> = new Map();

  /**
   * Adds a condition to the character.
   * @param type The condition type to add
   * @param level The exhaustion level (only for exhausted condition)
   */
  addCondition(type: ConditionType, level?: number): void {
    // For exhaustion, we can have different levels - update if different level
    const existingCondition = this.activeConditions.get(type);

    // For exhaustion, update the level if different
    if (type === 'exhausted' && existingCondition) {
      const currentLevel = existingCondition.level ?? 1;
      const newLevel = level ?? currentLevel;
      // Use the higher exhaustion level
      if (newLevel > currentLevel) {
        this.activeConditions.set(type, createCondition(type, newLevel));
      }
    } else if (!existingCondition) {
      this.activeConditions.set(type, createCondition(type, level));
    }
  }

  /**
   * Removes a condition from the character.
   * @param type The condition type to remove
   */
  removeCondition(type: ConditionType): void {
    this.activeConditions.delete(type);
  }

  /**
   * Checks if the character has a specific condition.
   * @param type The condition type to check
   */
  hasCondition(type: ConditionType): boolean {
    return this.activeConditions.has(type);
  }

  /**
   * Gets the details of a specific condition.
   * @param type The condition type to get
   */
  getCondition(type: ConditionType): Condition | undefined {
    return this.activeConditions.get(type);
  }

  /**
   * Gets all active conditions.
   */
  getAllConditions(): Condition[] {
    return Array.from(this.activeConditions.values());
  }

  /**
   * Removes all conditions.
   */
  clear(): void {
    this.activeConditions.clear();
  }

  /**
   * Checks if the character has disadvantage on attack rolls.
   */
  hasAttackDisadvantage(): boolean {
    for (const condition of this.activeConditions.values()) {
      if (condition.attackDisadvantage) return true;
    }
    return false;
  }

  /**
   * Checks if the character has advantage on attack rolls.
   */
  hasAttackAdvantage(): boolean {
    for (const condition of this.activeConditions.values()) {
      if (condition.attackAdvantage) return true;
    }
    return false;
  }

  /**
   * Checks if attacks against the character have advantage.
   */
  hasDefenseAdvantage(): boolean {
    for (const condition of this.activeConditions.values()) {
      if (condition.defenseAdvantage) return true;
    }
    return false;
  }

  /**
   * Checks if attacks against the character have disadvantage.
   */
  hasDefenseDisadvantage(): boolean {
    for (const condition of this.activeConditions.values()) {
      if (condition.defenseDisadvantage) return true;
    }
    return false;
  }

  /**
   * Checks if the character has disadvantage on saving throws.
   */
  hasSavingThrowDisadvantage(): boolean {
    for (const condition of this.activeConditions.values()) {
      if (condition.savingThrowDisadvantage) return true;
    }
    return false;
  }

  /**
   * Serializes conditions to JSON format.
   */
  toJSON(): ConditionData[] {
    return this.getAllConditions().map(c => ({
      type: c.type,
      ...(c.level !== undefined && { level: c.level }),
    }));
  }

  /**
   * Creates a Conditions instance from JSON data.
   * @param data Array of condition data
   */
  static fromJSON(data: ConditionData[]): Conditions {
    const conditions = new Conditions();
    for (const item of data) {
      conditions.addCondition(item.type, item.level);
    }
    return conditions;
  }
}