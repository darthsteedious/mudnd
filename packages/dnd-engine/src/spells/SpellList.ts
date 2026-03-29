import { Spell } from './Spell';

/**
 * Type of spell list
 * - 'known': Spells known by spontaneous casters (Sorcerer, Bard, Ranger)
 * - 'prepared': Spells prepared by prepared casters (Wizard, Cleric, Druid)
 */
export type SpellListType = 'known' | 'prepared';

/**
 * Options for creating a SpellList
 */
export interface SpellListOptions {
  type: SpellListType;
  maxKnown?: number;
  maxPrepared?: number;
  maxCantrips?: number;
  spellbook?: boolean;
  ritualCasting?: boolean;
}

/**
 * Serialized spell list data
 */
export interface SpellListData {
  type: SpellListType;
  maxKnown?: number;
  maxPrepared?: number;
  maxCantrips?: number;
  hasSpellbook: boolean;
  canCastRituals: boolean;
  cantripIds: string[];
  knownSpellIds?: string[];
  preparedSpellIds?: string[];
  spellbookIds?: string[];
}

/**
 * Manages a character's known or prepared spells.
 *
 * Known spells (Sorcerer, Bard, Ranger):
 * - Spells learned on level up
 * - Fixed number of known spells
 *
 * Prepared spells (Wizard, Cleric, Druid):
 * - Spells prepared after long rest
 * - Number prepared = spellcasting ability modifier + class level
 *
 * Cantrips:
 * - Tracked separately from leveled spells
 * - Known/learned separately
 *
 * Spellbook (Wizards):
 * - Contains all spells wizard knows
 * - Can prepare from spellbook
 *
 * Ritual Casting:
 * - Can cast ritual spells without preparing them (if have spellbook)
 */
export class SpellList {
  readonly type: SpellListType;
  readonly maxKnown?: number;
  readonly maxPrepared?: number;
  readonly maxCantrips?: number;
  readonly hasSpellbook: boolean;
  readonly canCastRituals: boolean;

  private _cantrips: Spell[] = [];
  private _knownSpells: Spell[] = [];
  private _preparedSpells: Spell[] = [];
  private _spellbook: Spell[] = [];

  constructor(options: SpellListOptions) {
    this.type = options.type;
    this.maxKnown = options.maxKnown;
    this.maxPrepared = options.maxPrepared;
    this.maxCantrips = options.maxCantrips;
    this.hasSpellbook = options.spellbook ?? false;
    this.canCastRituals = options.ritualCasting ?? false;
  }

  // ============================================
  // Cantrips
  // ============================================

  /**
   * Get all known cantrips
   */
  get cantrips(): Spell[] {
    return [...this._cantrips];
  }

  /**
   * Learn a cantrip
   * @returns true if learned, false if max reached or already known
   */
  learnCantrip(spell: Spell): boolean {
    if (spell.level !== 0) {
      return false; // Not a cantrip
    }

    if (this._cantrips.some(s => s.id === spell.id)) {
      return false; // Already known
    }

    if (this.maxCantrips !== undefined && this._cantrips.length >= this.maxCantrips) {
      return false; // Max cantrips reached
    }

    this._cantrips.push(spell);
    return true;
  }

  /**
   * Forget a cantrip
   * @returns true if forgotten, false if not known
   */
  forgetCantrip(spellId: string): boolean {
    const index = this._cantrips.findIndex(s => s.id === spellId);
    if (index === -1) {
      return false;
    }
    this._cantrips.splice(index, 1);
    return true;
  }

  /**
   * Check if a cantrip is known
   */
  knowsCantrip(spellId: string): boolean {
    return this._cantrips.some(s => s.id === spellId);
  }

  // ============================================
  // Known Spells (for spontaneous casters)
  // ============================================

  /**
   * Get all known spells (not cantrips)
   */
  get knownSpells(): Spell[] {
    return [...this._knownSpells];
  }

  /**
   * Learn a spell (works for both leveled spells and cantrips)
   * For cantrips, uses the cantrip limit; for leveled spells, uses the known limit
   * @returns true if learned, false if max reached or already known
   */
  learnSpell(spell: Spell): boolean {
    // Cantrips are handled separately with their own limit
    if (spell.level === 0) {
      return this.learnCantrip(spell);
    }

    if (this._knownSpells.some(s => s.id === spell.id)) {
      return false; // Already known
    }

    if (this.maxKnown !== undefined && this._knownSpells.length >= this.maxKnown) {
      return false; // Max spells reached
    }

    this._knownSpells.push(spell);
    return true;
  }

  /**
   * Forget a spell
   * @returns true if forgotten, false if not known
   */
  forgetSpell(spellId: string): boolean {
    const index = this._knownSpells.findIndex(s => s.id === spellId);
    if (index === -1) {
      return false;
    }
    this._knownSpells.splice(index, 1);
    return true;
  }

  /**
   * Check if a spell is known
   */
  knowsSpell(spellId: string): boolean {
    return this._knownSpells.some(s => s.id === spellId);
  }

  // ============================================
  // Prepared Spells (for prepared casters)
  // ============================================

  /**
   * Get all prepared spells
   */
  get preparedSpells(): Spell[] {
    return [...this._preparedSpells];
  }

  /**
   * Prepare a spell
   * @returns true if prepared, false if max reached or already prepared
   */
  prepareSpell(spell: Spell): boolean {
    if (this._preparedSpells.some(s => s.id === spell.id)) {
      return false; // Already prepared
    }

    if (this.maxPrepared !== undefined && this._preparedSpells.length >= this.maxPrepared) {
      return false; // Max prepared reached
    }

    this._preparedSpells.push(spell);
    return true;
  }

  /**
   * Unprepare a spell
   * @returns true if unprepared, false if not prepared
   */
  unprepareSpell(spellId: string): boolean {
    const index = this._preparedSpells.findIndex(s => s.id === spellId);
    if (index === -1) {
      return false;
    }
    this._preparedSpells.splice(index, 1);
    return true;
  }

  /**
   * Check if a spell is prepared
   */
  isPrepared(spellId: string): boolean {
    return this._preparedSpells.some(s => s.id === spellId);
  }

  /**
   * Clear all prepared spells
   */
  clearPrepared(): void {
    this._preparedSpells = [];
  }

  // ============================================
  // Spellbook (for Wizards)
  // ============================================

  /**
   * Get all spells in the spellbook
   */
  get spellbook(): Spell[] {
    return [...this._spellbook];
  }

  /**
   * Add a spell to the spellbook
   * @returns true if added, false if already present
   */
  addToSpellbook(spell: Spell): boolean {
    if (this._spellbook.some(s => s.id === spell.id)) {
      return false; // Already in spellbook
    }
    this._spellbook.push(spell);
    return true;
  }

  /**
   * Remove a spell from the spellbook
   * @returns true if removed, false if not present
   */
  removeFromSpellbook(spellId: string): boolean {
    const index = this._spellbook.findIndex(s => s.id === spellId);
    if (index === -1) {
      return false;
    }
    this._spellbook.splice(index, 1);
    return true;
  }

  /**
   * Check if a spell is in the spellbook
   */
  isInSpellbook(spellId: string): boolean {
    return this._spellbook.some(s => s.id === spellId);
  }

  /**
   * Prepare a spell from the spellbook
   * @returns true if prepared, false if not in spellbook or max reached
   */
  prepareFromSpellbook(spellId: string): boolean {
    const spell = this._spellbook.find(s => s.id === spellId);
    if (!spell) {
      return false; // Not in spellbook
    }
    return this.prepareSpell(spell);
  }

  // ============================================
  // Ritual Casting
  // ============================================

  /**
   * Get all ritual spells in spellbook (for ritual casting)
   */
  getRitualSpells(): Spell[] {
    if (!this.canCastRituals || !this.hasSpellbook) {
      return [];
    }
    return this._spellbook.filter(s => s.ritual);
  }

  /**
   * Check if a ritual can be cast (without being prepared)
   */
  canCastRitual(spellId: string): boolean {
    if (!this.canCastRituals || !this.hasSpellbook) {
      return false;
    }
    const spell = this._spellbook.find(s => s.id === spellId);
    return spell?.ritual ?? false;
  }

  // ============================================
  // Spell Level Filtering
  // ============================================

  /**
   * Get all known/prepared spells of a specific level
   * For cantrips (level 0), checks the cantrips list
   * For leveled spells, checks the known/prepared spells list
   */
  getSpellsByLevel(level: number): Spell[] {
    if (level === 0) {
      return [...this._cantrips];
    }
    const spells = this.type === 'known' ? this._knownSpells : this._preparedSpells;
    return spells.filter(s => s.level === level);
  }

  /**
   * Get prepared spells of a specific level
   */
  getPreparedByLevel(level: number): Spell[] {
    return this._preparedSpells.filter(s => s.level === level);
  }

  // ============================================
  // Serialization
  // ============================================

  /**
   * Serialize to data object
   */
  toData(): SpellListData {
    const data: SpellListData = {
      type: this.type,
      hasSpellbook: this.hasSpellbook,
      canCastRituals: this.canCastRituals,
      cantripIds: this._cantrips.map(s => s.id)
    };

    if (this.maxKnown !== undefined) {
      data.maxKnown = this.maxKnown;
    }

    if (this.maxPrepared !== undefined) {
      data.maxPrepared = this.maxPrepared;
    }

    if (this.maxCantrips !== undefined) {
      data.maxCantrips = this.maxCantrips;
    }

    if (this.type === 'known') {
      data.knownSpellIds = this._knownSpells.map(s => s.id);
    } else {
      data.preparedSpellIds = this._preparedSpells.map(s => s.id);
    }

    if (this.hasSpellbook) {
      data.spellbookIds = this._spellbook.map(s => s.id);
    }

    return data;
  }

  /**
   * Create from serialized data
   * Note: Requires a spell lookup function to restore Spell objects from IDs
   */
  static fromData(
    data: SpellListData,
    spellLookup: (id: string) => Spell | undefined = SpellList.defaultSpellLookup
  ): SpellList {
    const spellList = new SpellList({
      type: data.type,
      maxKnown: data.maxKnown,
      maxPrepared: data.maxPrepared,
      maxCantrips: data.maxCantrips,
      spellbook: data.hasSpellbook,
      ritualCasting: data.canCastRituals
    });

    // Restore cantrips
    for (const id of data.cantripIds) {
      const spell = spellLookup(id);
      if (spell && spell.level === 0) {
        spellList._cantrips.push(spell);
      }
    }

    // Restore known or prepared spells
    if (data.type === 'known' && data.knownSpellIds) {
      for (const id of data.knownSpellIds) {
        const spell = spellLookup(id);
        if (spell && spell.level > 0) {
          spellList._knownSpells.push(spell);
        }
      }
    } else if (data.type === 'prepared' && data.preparedSpellIds) {
      for (const id of data.preparedSpellIds) {
        const spell = spellLookup(id);
        if (spell) {
          spellList._preparedSpells.push(spell);
        }
      }
    }

    // Restore spellbook
    if (data.spellbookIds) {
      for (const id of data.spellbookIds) {
        const spell = spellLookup(id);
        if (spell) {
          spellList._spellbook.push(spell);
        }
      }
    }

    return spellList;
  }

  /**
   * Default spell lookup using static Spell instances
   */
  private static defaultSpellLookup(id: string): Spell | undefined {
    const staticSpells: Record<string, Spell> = {
      'fire-bolt': Spell.FIRE_BOLT,
      'mage-hand': Spell.MAGE_HAND,
      'ray-of-frost': Spell.RAY_OF_FROST,
      'magic-missile': Spell.MAGIC_MISSILE,
      'shield': Spell.SHIELD,
      'healing-word': Spell.HEALING_WORD,
      'cure-wounds': Spell.CURE_WOUNDS,
      'detect-magic': Spell.DETECT_MAGIC,
      'misty-step': Spell.MISTY_STEP,
      'hold-person': Spell.HOLD_PERSON,
      'fireball': Spell.FIREBALL,
      'counterspell': Spell.COUNTERSPELL,
      'haste': Spell.HASTE,
      'dimension-door': Spell.DIMENSION_DOOR,
      'wish': Spell.WISH
    };
    return staticSpells[id];
  }
}