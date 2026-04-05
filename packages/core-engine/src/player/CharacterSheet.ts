import {
  AbilityScores,
  type Ability,
  CharacterClass,
  Race,
  Background,
  Proficiency,
  type ProficiencyType,
  SpellSlots,
  type SpellSlotsData,
  SlotProgression,
  Weapon,
  Armor,
  Gear,
  Spell,
  type ClassFeature,
  type RaceTrait
} from '@mudnd/dnd-engine';

/**
 * Represents a feature that provides an ability to the character
 */
export interface CharacterFeature {
  name: string;
  description: string;
  source: 'class' | 'race' | 'background' | 'feat' | 'other';
  level?: number;
}

/**
 * Equipment item in inventory
 */
export interface EquipmentItem {
  id: string;
  name: string;
  weight: number;
  quantity: number;
}

/**
 * Options for creating a CharacterSheet
 */
export interface CharacterSheetOptions {
  id: string;
  name: string;
  class: CharacterClass;
  race: Race;
  background: Background;
  abilityScores: AbilityScores;
  level?: number;
  experience?: number;
}

/**
 * Serialized character sheet data for persistence
 */
export interface CharacterSheetData {
  id: string;
  name: string;
  className: string;
  raceName: string;
  backgroundName: string;
  abilityScores: Record<string, number>;
  level: number;
  experience: number;
  currentHitPoints: number;
  maxHitPoints: number;
  temporaryHitPoints: number;
  deathSaveSuccesses: number;
  deathSaveFailures: number;
  gold: number;
  equippedWeaponId: string | null;
  armorId: string | null;
  shieldId: string | null;
  weapons: string[];
  gear: string[];
  features: Array<{ name: string; description: string; source: string; level?: number }>;
  knownSpells: string[];
  spellSlotsData?: SpellSlotsData | null;
  proficiencies: Array<{ type: string; name: string; expertise: boolean }>;
}

// Registry for looking up classes by name
const CLASS_REGISTRY: Record<string, CharacterClass> = {
  'Barbarian': CharacterClass.BARBARIAN,
  'Bard': CharacterClass.BARD,
  'Cleric': CharacterClass.CLERIC,
  'Druid': CharacterClass.DRUID,
  'Fighter': CharacterClass.FIGHTER,
  'Monk': CharacterClass.MONK,
  'Paladin': CharacterClass.PALADIN,
  'Ranger': CharacterClass.RANGER,
  'Rogue': CharacterClass.ROGUE,
  'Sorcerer': CharacterClass.SORCERER,
  'Warlock': CharacterClass.WARLOCK,
  'Wizard': CharacterClass.WIZARD
};

const RACE_REGISTRY: Record<string, Race> = {
  'Human': Race.HUMAN,
  'Elf': Race.ELF,
  'High Elf': Race.HIGH_ELF,
  'Dwarf': Race.DWARF,
  'Halfling': Race.HALFLING,
  'Dragonborn': Race.DRAGONBORN,
  'Gnome': Race.GNOME,
  'Half-Elf': Race.HALF_ELF,
  'Half-Orc': Race.HALF_ORC,
  'Tiefling': Race.TIEFLING
};

const BACKGROUND_REGISTRY: Record<string, Background> = {
  'Acolyte': Background.ACOLYTE,
  'Criminal': Background.CRIMINAL,
  'Folk Hero': Background.FOLK_HERO,
  'Noble': Background.NOBLE,
  'Sage': Background.SAGE,
  'Soldier': Background.SOLDIER,
  'Outlander': Background.OUTLANDER,
  'Entertainer': Background.ENTERTAINER,
  'Charlatan': Background.CHARLATAN,
  'Guild Artisan': Background.GUILD_ARTISAN
};

/**
 * D&D 5e Character Sheet - comprehensive character data tracking
 *
 * This class represents a full D&D 5e character sheet with:
 * - Identity (name, race, class, background)
 * - Ability scores and modifiers
 * - Hit points (current, max, temporary) and death saves
 * - Armor class and speed
 * - Proficiencies (skills, saving throws, weapons, armor)
 * - Equipment (weapons, armor, gear, gold)
 * - Features (class features, racial traits, feats)
 * - Spell slots for caster classes
 */
export class CharacterSheet {
  // Identity
  readonly id: string;
  readonly name: string;
  private _class: CharacterClass;
  private _race: Race;
  private _background: Background;

  // Ability scores
  readonly abilityScores: AbilityScores;

  // Level and experience
  private _level: number;
  private _experience: number;

  // Hit points
  private _currentHitPoints: number;
  private _maxHitPoints: number;
  private _temporaryHitPoints: number;

  // Death saves
  private _deathSaveSuccesses: number;
  private _deathSaveFailures: number;

  // Equipment
  private _gold: number;
  private _equippedWeapon: Weapon | null;
  private _armor: Armor | null;
  private _shield: Armor | null;
  private _weapons: Weapon[];
  private _gear: Gear[];

  // Features
  private _features: CharacterFeature[];

  // Proficiencies
  private _proficiencies: Proficiency.List;

  // Spellcasting
  private _knownSpells: Spell[];
  private _spellSlots: SpellSlots | null;

  constructor(options: CharacterSheetOptions) {
    this.id = options.id;
    this.name = options.name;
    this._class = options.class;
    this._race = options.race;
    this._background = options.background;
    this.abilityScores = options.abilityScores;
    this._level = options.level ?? 1;
    this._experience = options.experience ?? 0;

    // Initialize HP
    this._currentHitPoints = this.calculateMaxHP();
    this._maxHitPoints = this._currentHitPoints;
    this._temporaryHitPoints = 0;

    // Initialize death saves
    this._deathSaveSuccesses = 0;
    this._deathSaveFailures = 0;

    // Initialize equipment
    this._gold = 0;
    this._equippedWeapon = null;
    this._armor = null;
    this._shield = null;
    this._weapons = [];
    this._gear = [];

    // Initialize features
    this._features = [];

    // Initialize proficiencies
    this._proficiencies = new Proficiency.List();
    this.initializeProficiencies();

    // Initialize spellcasting if applicable
    this._knownSpells = [];
    this._spellSlots = this.initializeSpellSlots();
  }

  // ============================================
  // Identity Properties
  // ============================================

  get className(): string {
    return this._class.name;
  }

  get raceName(): string {
    return this._race.name;
  }

  get backgroundName(): string {
    return this._background.name;
  }

  get level(): number {
    return this._level;
  }

  get experience(): number {
    return this._experience;
  }

  // ============================================
  // Ability Score Methods
  // ============================================

  getAbilityModifier(ability: Ability): number {
    return AbilityScores.modifier(this.getTotalAbilityScore(ability));
  }

  getTotalAbilityScore(ability: Ability): number {
    const base = this.abilityScores.getScore(ability);
    const racial = this._race.getAbilityBonus(ability);
    return base + racial;
  }

  get proficiencyBonus(): number {
    return Math.ceil(this._level / 4) + 1;
  }

  // ============================================
  // Hit Points Methods
  // ============================================

  get currentHitPoints(): number {
    return this._currentHitPoints;
  }

  get maxHitPoints(): number {
    return this._maxHitPoints;
  }

  get temporaryHitPoints(): number {
    return this._temporaryHitPoints;
  }

  private calculateMaxHP(): number {
    const conMod = this.getAbilityModifier('constitution');
    // Level 1: hit die + CON mod
    return this._class.hitDie + conMod;
  }

  takeDamage(amount: number): void {
    // Temp HP absorbs damage first
    if (this._temporaryHitPoints > 0) {
      if (this._temporaryHitPoints >= amount) {
        this._temporaryHitPoints -= amount;
        return;
      } else {
        amount -= this._temporaryHitPoints;
        this._temporaryHitPoints = 0;
      }
    }

    this._currentHitPoints = Math.max(0, this._currentHitPoints - amount);
  }

  heal(amount: number): void {
    this._currentHitPoints = Math.min(this._maxHitPoints, this._currentHitPoints + amount);
  }

  addTemporaryHitPoints(amount: number): void {
    // Temp HP doesn't stack - take the higher value
    this._temporaryHitPoints = Math.max(this._temporaryHitPoints, amount);
  }

  setHitPoints(amount: number): void {
    this._currentHitPoints = Math.min(this._maxHitPoints, Math.max(0, amount));
  }

  resetHitPoints(): void {
    this._currentHitPoints = this._maxHitPoints;
    this._temporaryHitPoints = 0;
  }

  // ============================================
  // Death Saves Methods
  // ============================================

  get deathSaveSuccesses(): number {
    return this._deathSaveSuccesses;
  }

  get deathSaveFailures(): number {
    return this._deathSaveFailures;
  }

  addDeathSaveSuccess(): void {
    this._deathSaveSuccesses = Math.min(3, this._deathSaveSuccesses + 1);
  }

  addDeathSaveFailure(): void {
    this._deathSaveFailures = Math.min(3, this._deathSaveFailures + 1);
  }

  resetDeathSaves(): void {
    this._deathSaveSuccesses = 0;
    this._deathSaveFailures = 0;
  }

  isStable(): boolean {
    return this._deathSaveSuccesses >= 3;
  }

  isDead(): boolean {
    return this._deathSaveFailures >= 3;
  }

  // ============================================
  // Armor Class and Speed
  // ============================================

  get armorClass(): number {
    let ac = 10; // Base unarmored AC

    if (this._armor) {
      const dexMod = this.getAbilityModifier('dexterity');
      ac = this._armor.calculateAC(dexMod);
    } else {
      // Unarmored defense
      ac = 10 + this.getAbilityModifier('dexterity');

      // Monk unarmored defense
      if (this._class.name === 'Monk') {
        ac = 10 + this.getAbilityModifier('dexterity') + this.getAbilityModifier('wisdom');
      }
      // Barbarian unarmored defense
      else if (this._class.name === 'Barbarian') {
        ac = 10 + this.getAbilityModifier('dexterity') + this.getAbilityModifier('constitution');
      }
    }

    // Add shield bonus
    if (this._shield) {
      ac += this._shield.baseAC;
    }

    return ac;
  }

  get speed(): number {
    return this._race.speed;
  }

  // ============================================
  // Proficiencies Methods
  // ============================================

  private initializeProficiencies(): void {
    // Add class saving throw proficiencies
    this._class.savingThrows.forEach(ability => {
      this._proficiencies.add('savingThrow', ability, { source: this._class.name });
    });

    // Add background skill proficiencies
    this._background.skillProficiencies.forEach(skill => {
      this._proficiencies.add('skill', skill, { source: this._background.name });
    });

    // Add racial skill proficiencies
    this._race.skillProficiencies.forEach(skill => {
      this._proficiencies.add('skill', skill, { source: this._race.name });
    });

    // Add racial weapon proficiencies
    this._race.weaponProficiencies.forEach(weapon => {
      this._proficiencies.add('weapon', weapon, { source: this._race.name });
    });

    // Add racial armor proficiencies
    this._race.armorProficiencies.forEach(armor => {
      this._proficiencies.add('armor', armor, { source: this._race.name });
    });
  }

  hasProficiency(type: ProficiencyType, name: string): boolean {
    return this._proficiencies.has(type, name);
  }

  addProficiency(type: ProficiencyType, name: string, options?: { expertise?: boolean; source?: string }): void {
    this._proficiencies.add(type, name, options);
  }

  removeProficiency(type: ProficiencyType, name: string): void {
    this._proficiencies.remove(type, name);
  }

  getSkillModifier(skill: string): number {
    // Skill to ability mapping
    const skillAbilities: Record<string, Ability> = {
      'Acrobatics': 'dexterity',
      'Animal Handling': 'wisdom',
      'Arcana': 'intelligence',
      'Athletics': 'strength',
      'Deception': 'charisma',
      'History': 'intelligence',
      'Insight': 'wisdom',
      'Intimidation': 'charisma',
      'Investigation': 'intelligence',
      'Medicine': 'wisdom',
      'Nature': 'intelligence',
      'Perception': 'wisdom',
      'Performance': 'charisma',
      'Persuasion': 'charisma',
      'Religion': 'intelligence',
      'Sleight of Hand': 'dexterity',
      'Stealth': 'dexterity',
      'Survival': 'wisdom'
    };

    const ability = skillAbilities[skill] ?? 'intelligence';
    const modifier = this.getAbilityModifier(ability);
    const prof = this._proficiencies.get('skill', skill);

    if (prof) {
      return modifier + (this.proficiencyBonus * prof.bonusMultiplier);
    }
    return modifier;
  }

  getSavingThrow(ability: Ability): number {
    const modifier = this.getAbilityModifier(ability);
    const prof = this._proficiencies.get('savingThrow', ability);

    if (prof) {
      return modifier + this.proficiencyBonus;
    }
    return modifier;
  }

  // ============================================
  // Equipment Methods
  // ============================================

  get gold(): number {
    return this._gold;
  }

  get equippedWeapon(): Weapon | null {
    return this._equippedWeapon;
  }

  get armor(): Armor | null {
    return this._armor;
  }

  get shield(): Armor | null {
    return this._shield;
  }

  get weapons(): Weapon[] {
    return [...this._weapons];
  }

  get gear(): Gear[] {
    return [...this._gear];
  }

  addGold(amount: number): void {
    this._gold += amount;
  }

  spendGold(amount: number): boolean {
    if (this._gold < amount) {
      return false;
    }
    this._gold -= amount;
    return true;
  }

  equipWeapon(weapon: Weapon): void {
    if (!this._weapons.find(w => w.id === weapon.id)) {
      this._weapons.push(weapon);
    }
    this._equippedWeapon = weapon;
  }

  equipArmor(armor: Armor): void {
    this._armor = armor;
  }

  equipShield(shield: Armor): void {
    this._shield = shield;
  }

  unequipWeapon(): void {
    this._equippedWeapon = null;
  }

  unequipArmor(): void {
    this._armor = null;
  }

  unequipShield(): void {
    this._shield = null;
  }

  addGear(gear: Gear): void {
    this._gear.push(gear);
  }

  removeGear(gearId: string): Gear | undefined {
    const index = this._gear.findIndex(g => g.id === gearId);
    if (index === -1) return undefined;
    return this._gear.splice(index, 1)[0];
  }

  get equipmentWeight(): number {
    let weight = 0;

    // Weapons
    this._weapons.forEach(w => {
      weight += w.weight ?? 0;
    });

    // Armor
    if (this._armor) {
      weight += this._armor.weight ?? 0;
    }

    // Shield
    if (this._shield) {
      weight += this._shield.weight ?? 0;
    }

    // Gear
    this._gear.forEach(g => {
      weight += g.weight ?? 0;
    });

    return weight;
  }

  get currentWeight(): number {
    return this.equipmentWeight;
  }

  get carryingCapacity(): number {
    // Carrying capacity = Strength score * 15 (in pounds)
    return this.getTotalAbilityScore('strength') * 15;
  }

  get pushDragLiftCapacity(): number {
    // Push, drag, or lift = Strength score * 30
    return this.getTotalAbilityScore('strength') * 30;
  }

  isEncumbered(): boolean {
    return this.currentWeight > this.carryingCapacity;
  }

  // ============================================
  // Features Methods
  // ============================================

  getClassFeatures(): ClassFeature[] {
    return this._class.getFeaturesUpTo(this._level);
  }

  getRacialTraits(): RaceTrait[] {
    return this._race.traits;
  }

  addFeature(feature: CharacterFeature): void {
    if (!this._features.some(f => f.name === feature.name && f.source === feature.source)) {
      this._features.push(feature);
    }
  }

  removeFeature(name: string, source?: string): void {
    this._features = this._features.filter(f => {
      if (source) {
        return !(f.name === name && f.source === source);
      }
      return f.name !== name;
    });
  }

  getFeatures(): CharacterFeature[] {
    return [
      ...this.getClassFeatures().map(f => ({
        name: f.name,
        description: f.description,
        source: 'class' as const,
        level: f.level
      })),
      ...this.getRacialTraits().map(t => ({
        name: t.name,
        description: t.description,
        source: 'race' as const
      })),
      ...this._features
    ];
  }

  getFeaturesBySource(source: CharacterFeature['source']): CharacterFeature[] {
    return this.getFeatures().filter(f => f.source === source);
  }

  // ============================================
  // Spellcasting Methods
  // ============================================

  hasSpellcasting(): boolean {
    return SlotProgression.isCaster(this._class.name);
  }

  get spellSlots(): SpellSlots | null {
    return this._spellSlots;
  }

  private initializeSpellSlots(): SpellSlots | null {
    if (!this.hasSpellcasting()) {
      return null;
    }

    return new SpellSlots({
      className: this._class.name,
      level: this._level
    });
  }

  getAvailableSpellSlots(level: number): number {
    if (!this._spellSlots) return 0;
    return this._spellSlots.getAvailableSlots(level);
  }

  useSpellSlot(level: number): boolean {
    if (!this._spellSlots) return false;
    return this._spellSlots.useSlot(level);
  }

  longRest(): void {
    // Restore all HP
    this._currentHitPoints = this._maxHitPoints;
    this._temporaryHitPoints = 0;

    // Reset death saves
    this.resetDeathSaves();

    // Restore spell slots
    if (this._spellSlots) {
      this._spellSlots.longRest();
    }
  }

  shortRest(): void {
    // Warlock spell slots recover on short rest
    if (this._spellSlots && this._class.name === 'Warlock') {
      this._spellSlots.shortRest();
    }
  }

  learnSpell(spell: Spell): void {
    if (!this.hasSpellcasting()) {
      throw new Error(`${this.className} cannot learn spells`);
    }

    if (!this._knownSpells.some(s => s.id === spell.id)) {
      this._knownSpells.push(spell);
    }
  }

  unlearnSpell(spellId: string): void {
    this._knownSpells = this._knownSpells.filter(s => s.id !== spellId);
  }

  knowsSpell(spellId: string): boolean {
    return this._knownSpells.some(s => s.id === spellId);
  }

  get knownSpells(): Spell[] {
    return [...this._knownSpells];
  }

  // ============================================
  // Level Up Methods
  // ============================================

  addExperience(xp: number): { leveledUp: boolean; newLevel: number } {
    this._experience += xp;

    const xpThresholds = [
      0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
      85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 320000, 355000
    ];

    const oldLevel = this._level;

    // Find new level based on XP
    for (let i = xpThresholds.length - 1; i >= 0; i--) {
      if (this._experience >= xpThresholds[i]) {
        this._level = i + 1;
        break;
      }
    }

    // Cap at level 20
    this._level = Math.min(this._level, 20);

    const leveledUp = this._level > oldLevel;

    if (leveledUp) {
      // Increase max HP (average of hit die + CON mod)
      const hpGain = Math.floor(this._class.hitDie / 2) + 1 + this.getAbilityModifier('constitution');
      this._maxHitPoints += hpGain;
      this._currentHitPoints += hpGain;

      // Update spell slots
      if (this.hasSpellcasting()) {
        this._spellSlots = new SpellSlots({
          className: this._class.name,
          level: this._level
        });
      }
    }

    return { leveledUp, newLevel: this._level };
  }

  // ============================================
  // Initiative and Passive Perception
  // ============================================

  get initiative(): number {
    return this.getAbilityModifier('dexterity');
  }

  get passivePerception(): number {
    return 10 + this.getSkillModifier('Perception');
  }

  // ============================================
  // Display Methods
  // ============================================

  getSummary(): string {
    return `${this.name} - ${this.raceName} ${this.className} (Level ${this._level})`;
  }

  getHPDisplay(): string {
    let display = `HP: ${this._currentHitPoints}/${this._maxHitPoints}`;
    if (this._temporaryHitPoints > 0) {
      display += ` (+${this._temporaryHitPoints} temp)`;
    }
    return display;
  }

  // ============================================
  // Serialization
  // ============================================

  toData(): CharacterSheetData {
    return {
      id: this.id,
      name: this.name,
      className: this._class.name,
      raceName: this._race.name,
      backgroundName: this._background.name,
      abilityScores: {
        strength: this.abilityScores.strength,
        dexterity: this.abilityScores.dexterity,
        constitution: this.abilityScores.constitution,
        intelligence: this.abilityScores.intelligence,
        wisdom: this.abilityScores.wisdom,
        charisma: this.abilityScores.charisma
      },
      level: this._level,
      experience: this._experience,
      currentHitPoints: this._currentHitPoints,
      maxHitPoints: this._maxHitPoints,
      temporaryHitPoints: this._temporaryHitPoints,
      deathSaveSuccesses: this._deathSaveSuccesses,
      deathSaveFailures: this._deathSaveFailures,
      gold: this._gold,
      equippedWeaponId: this._equippedWeapon?.id ?? null,
      armorId: this._armor?.id ?? null,
      shieldId: this._shield?.id ?? null,
      weapons: this._weapons.map(w => w.id),
      gear: this._gear.map(g => g.id),
      features: this._features.map(f => ({
        name: f.name,
        description: f.description,
        source: f.source,
        level: f.level
      })),
      knownSpells: this._knownSpells.map(s => s.id),
      spellSlotsData: this._spellSlots?.toData() ?? null,
      proficiencies: this._proficiencies.getAll().map(p => ({
        type: p.type,
        name: p.name,
        expertise: p.expertise
      }))
    };
  }

  static fromData(data: CharacterSheetData): CharacterSheet {
    const charClass = CLASS_REGISTRY[data.className];
    if (!charClass) {
      throw new Error(`Unknown class: ${data.className}`);
    }

    const race = RACE_REGISTRY[data.raceName];
    if (!race) {
      throw new Error(`Unknown race: ${data.raceName}`);
    }

    const background = BACKGROUND_REGISTRY[data.backgroundName];
    if (!background) {
      throw new Error(`Unknown background: ${data.backgroundName}`);
    }

    const abilityScores = new AbilityScores({
      strength: data.abilityScores.strength,
      dexterity: data.abilityScores.dexterity,
      constitution: data.abilityScores.constitution,
      intelligence: data.abilityScores.intelligence,
      wisdom: data.abilityScores.wisdom,
      charisma: data.abilityScores.charisma
    });

    const sheet = new CharacterSheet({
      id: data.id,
      name: data.name,
      class: charClass,
      race,
      background,
      abilityScores,
      level: data.level,
      experience: data.experience
    });

    // Restore HP
    sheet._currentHitPoints = data.currentHitPoints;
    sheet._maxHitPoints = data.maxHitPoints;
    sheet._temporaryHitPoints = data.temporaryHitPoints;

    // Restore death saves
    sheet._deathSaveSuccesses = data.deathSaveSuccesses;
    sheet._deathSaveFailures = data.deathSaveFailures;

    // Restore gold
    sheet._gold = data.gold;

    // Restore equipment (weapons, armor, gear would need weapon/armor registries)
    // For now, we restore IDs and let caller handle full restoration

    // Restore features
    sheet._features = data.features.map(f => ({
      name: f.name,
      description: f.description,
      source: f.source as CharacterFeature['source'],
      level: f.level
    }));

    // Restore known spells would need spell registry
    // For now, we restore IDs and let caller handle full restoration

    // Restore spell slots
    if (data.spellSlotsData) {
      sheet._spellSlots = SpellSlots.fromData(data.spellSlotsData);
    }

    // Restore proficiencies
    for (const prof of data.proficiencies) {
      sheet.addProficiency(prof.type as ProficiencyType, prof.name, { expertise: prof.expertise });
    }

    return sheet;
  }
}