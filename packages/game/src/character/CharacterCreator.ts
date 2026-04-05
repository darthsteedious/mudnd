/**
 * CharacterCreator - Handles D&D 5e character creation
 *
 * Provides a guided character creation flow following D&D 5e rules:
 * - Name input (with random name generation)
 * - Race selection with ability bonuses
 * - Class selection with hit dice and proficiencies
 * - Background selection with skill proficiencies
 * - Ability score assignment (standard array or rolled, with re-roll)
 */

import { Character, CharacterClass, Race, Background, AbilityScores } from '@mudnd/dnd-engine';

export interface CharacterCreationState {
  name: string | null;
  race: string | null;
  characterClass: string | null;
  background: string | null;
  abilityScores: number[] | null;
}

/**
 * Fantasy name components for random name generation
 */
const NAME_PREFIXES = [
  'Ael', 'Bar', 'Cas', 'Dor', 'Elr', 'Fen', 'Gor', 'Hal', 'Ili', 'Jar',
  'Kel', 'Lyra', 'Mor', 'Nyl', 'Ori', 'Pra', 'Quin', 'Rav', 'Syl', 'Thal',
  'Ul', 'Va', 'Wyn', 'Xan', 'Yor', 'Zar'
];

const NAME_SUFFIXES = [
  'dric', 'ian', 'on', 'or', 'us', 'win', 'ard', 'en', 'is', 'or',
  'a', 'ia', 'ina', 'ys', 'elle', 'ara', 'ine', 'wen', 'thra', 'ora'
];

const DWARF_NAMES = [
  'Thordis', 'Brom', 'Greta', 'Korgan', 'Helga', 'Durin', 'Brunhild', 'Thorin',
  'Freyja', 'Magni', 'Astrid', 'Bjorn', 'Ingrid', 'Ragnar', 'Sigrid', 'Torsten'
];

const ELF_NAMES = [
  'Aerith', 'Caelum', 'Elara', 'Fenris', 'Ilyria', 'Lyrien', 'Nymira', 'Sylas',
  'Thalia', 'Varian', 'Zephyr', 'Lunara', 'Orion', 'Seraphina', 'Cedric', 'Faelan'
];

const HALFLING_NAMES = [
  'Pippin', 'Merry', 'Rosie', 'Samwise', 'Daisy', 'Frodo', 'Bilbo', 'Lobelia',
  'Drogo', 'Primula', 'Rorimac', 'Belladonna', 'Gerontius', 'Mirabella', 'Tolman'
];

const HUMAN_NAMES = [
  'Aldric', 'Brynn', 'Cedric', 'Dara', 'Edric', 'Fiona', 'Gareth', 'Helena',
  'Ivan', 'Jora', 'Kael', 'Lyra', 'Marcus', 'Nora', 'Osric', 'Petra'
];

const DRAGONBORN_NAMES = [
  'Arjhan', 'Bharash', 'Donaar', 'Ghesh', 'Heskan', 'Kava', 'Korinn', 'Mishann',
  'Nadarr', 'Pandjed', 'Patrin', 'Rhogar', 'Shamash', 'Shedinn', 'Torinn', 'Varunn'
];

const ORC_NAMES = [
  'Grum', 'Karg', 'Mog', 'Nark', 'Rok', 'Skar', 'Thok', 'Zog',
  'Bruk', 'Durg', 'Grom', 'Krug', 'Ruk', 'Tark', 'Varg', 'Zark'
];

const TIEFLING_NAMES = [
  'Astarion', 'Bael', 'Cimeries', 'Dagon', 'Eblis', 'Focalor', 'Gadreel', 'Halphas',
  'Ipos', 'Kasdeya', 'Leraje', 'Malphas', 'Naberius', 'Orias', 'Paimon', 'Vapula'
];

/**
 * CharacterCreator - Guides through D&D 5e character creation
 */
export class CharacterCreator {
  private state: CharacterCreationState = {
    name: null,
    race: null,
    characterClass: null,
    background: null,
    abilityScores: null
  };

  /**
   * Get available race options
   */
  static getAvailableRaces(): string[] {
    return [
      'Human',
      'Elf',
      'High Elf',
      'Dwarf',
      'Halfling',
      'Dragonborn',
      'Gnome',
      'Half-Elf',
      'Half-Orc',
      'Tiefling'
    ];
  }

  /**
   * Get available class options
   */
  static getAvailableClasses(): string[] {
    return [
      'Barbarian',
      'Bard',
      'Cleric',
      'Druid',
      'Fighter',
      'Monk',
      'Paladin',
      'Ranger',
      'Rogue',
      'Sorcerer',
      'Warlock',
      'Wizard'
    ];
  }

  /**
   * Get available background options
   */
  static getAvailableBackgrounds(): string[] {
    return [
      'Acolyte',
      'Criminal',
      'Folk Hero',
      'Noble',
      'Sage',
      'Soldier',
      'Outlander',
      'Entertainer',
      'Charlatan',
      'Guild Artisan'
    ];
  }

  /**
   * Generate a random fantasy name based on race
   */
  static generateRandomName(race?: string): string {
    const raceLower = race?.toLowerCase() ?? '';

    // Race-specific name pools
    if (raceLower.includes('dwarf')) {
      return DWARF_NAMES[Math.floor(Math.random() * DWARF_NAMES.length)]!;
    }
    if (raceLower.includes('elf')) {
      return ELF_NAMES[Math.floor(Math.random() * ELF_NAMES.length)]!;
    }
    if (raceLower.includes('halfling')) {
      return HALFLING_NAMES[Math.floor(Math.random() * HALFLING_NAMES.length)]!;
    }
    if (raceLower.includes('dragonborn')) {
      return DRAGONBORN_NAMES[Math.floor(Math.random() * DRAGONBORN_NAMES.length)]!;
    }
    if (raceLower.includes('orc')) {
      return ORC_NAMES[Math.floor(Math.random() * ORC_NAMES.length)]!;
    }
    if (raceLower.includes('tiefling')) {
      return TIEFLING_NAMES[Math.floor(Math.random() * TIEFLING_NAMES.length)]!;
    }
    if (raceLower.includes('human') || raceLower.includes('half')) {
      return HUMAN_NAMES[Math.floor(Math.random() * HUMAN_NAMES.length)]!;
    }

    // Generic fantasy name
    const prefix = NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)]!;
    const suffix = NAME_SUFFIXES[Math.floor(Math.random() * NAME_SUFFIXES.length)]!;
    return prefix + suffix;
  }

  /**
   * Get current creation state
   */
  getState(): CharacterCreationState {
    return { ...this.state };
  }

  /**
   * Set character name
   */
  setName(name: string): void {
    this.state.name = name.trim();
  }

  /**
   * Generate and set a random name
   */
  generateName(): string {
    const name = CharacterCreator.generateRandomName(this.state.race ?? undefined);
    this.state.name = name;
    return name;
  }

  /**
   * Set character race
   */
  setRace(race: string): void {
    this.state.race = race;
  }

  /**
   * Set character class
   */
  setClass(characterClass: string): void {
    this.state.characterClass = characterClass;
  }

  /**
   * Set character background
   */
  setBackground(background: string): void {
    this.state.background = background;
  }

  /**
   * Set ability scores (order: Str, Dex, Con, Int, Wis, Cha)
   */
  setAbilityScores(scores: number[]): void {
    if (scores.length !== 6) {
      throw new Error('Ability scores must have exactly 6 values');
    }
    this.state.abilityScores = [...scores];
  }

  /**
   * Roll 4d6 drop lowest for ability scores
   */
  rollAbilityScores(): number[] {
    const scores: number[] = [];

    for (let i = 0; i < 6; i++) {
      // Roll 4d6
      const rolls = [
        this.rollDie(6),
        this.rollDie(6),
        this.rollDie(6),
        this.rollDie(6)
      ];

      // Drop lowest
      rolls.sort((a, b) => b - a);
      rolls.pop();

      // Sum remaining 3
      scores.push(rolls.reduce((sum, roll) => sum + roll, 0));
    }

    return scores;
  }

  /**
   * Re-roll ability scores (alias for rollAbilityScores for clarity)
   */
  rerollAbilityScores(): number[] {
    return this.rollAbilityScores();
  }

  /**
   * Get the standard array of ability scores
   */
  static getStandardArray(): number[] {
    return [15, 14, 13, 12, 10, 8];
  }

  /**
   * Build the character from current state
   */
  build(): Character | null {
    if (!this.isComplete()) {
      return null;
    }

    try {
      // Get race instance
      const race = this.getRaceInstance(this.state.race!);
      if (!race) {
        console.error(`Invalid race: ${this.state.race}`);
        return null;
      }

      // Get class instance
      const characterClass = this.getClassInstance(this.state.characterClass!);
      if (!characterClass) {
        console.error(`Invalid class: ${this.state.characterClass}`);
        return null;
      }

      // Get background instance
      const background = this.getBackgroundInstance(this.state.background!);
      if (!background) {
        console.error(`Invalid background: ${this.state.background}`);
        return null;
      }

      // Create ability scores
      const abilityScores = this.createAbilityScores(this.state.abilityScores!);

      // Create character
      return new Character({
        name: this.state.name!,
        class: characterClass,
        race,
        background,
        abilityScores,
        level: 1,
        experience: 0
      });
    } catch (error) {
      console.error('Error creating character:', error);
      return null;
    }
  }

  /**
   * Check if character creation is complete
   */
  isComplete(): boolean {
    return (
      this.state.name !== null &&
      this.state.race !== null &&
      this.state.characterClass !== null &&
      this.state.background !== null &&
      this.state.abilityScores !== null
    );
  }

  /**
   * Reset the creator state
   */
  reset(): void {
    this.state = {
      name: null,
      race: null,
      characterClass: null,
      background: null,
      abilityScores: null
    };
  }

  // ========================================
  // Private Helpers
  // ========================================

  private rollDie(sides: number): number {
    return Math.floor(Math.random() * sides) + 1;
  }

  private getRaceInstance(raceName: string): Race | null {
    const races: Record<string, Race> = {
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

    return races[raceName] ?? null;
  }

  private getClassInstance(className: string): CharacterClass | null {
    const classes: Record<string, CharacterClass> = {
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

    return classes[className] ?? null;
  }

  private getBackgroundInstance(backgroundName: string): Background | null {
    const backgrounds: Record<string, Background> = {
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

    return backgrounds[backgroundName] ?? null;
  }

  private createAbilityScores(scores: number[]): AbilityScores {
    return new AbilityScores({
      strength: scores[0]!,
      dexterity: scores[1]!,
      constitution: scores[2]!,
      intelligence: scores[3]!,
      wisdom: scores[4]!,
      charisma: scores[5]!
    });
  }
}

export default CharacterCreator;