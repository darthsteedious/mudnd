import {
  Race,
  CharacterClass,
  Background,
  Character,
  AbilityScores,
  type Ability,
  type RaceTrait,
  type ClassFeature,
  ABILITIES
} from '@mudnd/dnd-engine';
import type { CharacterOptions } from '@mudnd/dnd-engine';

/**
 * Point-buy configuration for ability scores
 */
export interface PointBuyConfig {
  type: 'pointBuy';
  scores: Partial<Record<Ability, number>>;
}

/**
 * Standard array configuration for ability scores
 */
export interface StandardArrayConfig {
  type: 'standardArray';
  assignments: Partial<Record<Ability, number>>;
}

/**
 * Ability score generation method
 */
export type AbilityScoreMethod = PointBuyConfig | StandardArrayConfig;

/**
 * Options for character creation
 */
export interface CharacterCreationOptions {
  name: string;
  raceId: string;
  classId: string;
  backgroundId: string;
  abilityScoreMethod: AbilityScoreMethod;
  skillChoices?: string[];
}

/**
 * Result of character creation
 */
export interface CharacterCreationResult {
  character: Character | null;
  errors: string[];
}

/**
 * Validation result for point-buy or standard array
 */
export interface ValidationResult {
  valid: boolean;
  message?: string;
  totalCost?: number;
}

/**
 * Starting equipment for a character
 */
export interface StartingEquipment {
  weapons: string[];
  armor: string[];
  gear: string[];
  gold: number;
}

/**
 * Point-buy costs per D&D 5e rules
 */
const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9
};

const POINT_BUY_TOTAL = 27;
const MIN_ABILITY_SCORE = 8;
const MAX_ABILITY_SCORE = 15;
const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
const MAX_NAME_LENGTH = 50;

/**
 * Default starting equipment per class
 * Based on D&D 5e Player's Handbook
 */
const CLASS_STARTING_EQUIPMENT: Record<string, StartingEquipment> = {
  Barbarian: {
    weapons: ['Greataxe'],
    armor: [],
    gear: ['Handaxe', 'Handaxe', 'Javelin', 'Javelin', 'Javelin', 'Javelin'],
    gold: 2
  },
  Bard: {
    weapons: ['Rapier'],
    armor: ['Leather'],
    gear: ['Spellbook'],
    gold: 5
  },
  Cleric: {
    weapons: ['Mace'],
    armor: ['Scale Mail', 'Shield'],
    gear: ['Holy Symbol'],
    gold: 10
  },
  Druid: {
    weapons: ['Wooden Shield', 'Scimitar'],
    armor: ['Leather'],
    gear: ['Druidic Focus'],
    gold: 2
  },
  Fighter: {
    weapons: ['Longsword', 'Handaxe', 'Handaxe'],
    armor: ['Chain Mail', 'Shield'],
    gear: ['Crossbow Bolt', 'Crossbow Bolt', 'Crossbow Bolt', 'Crossbow Bolt', 'Crossbow Bolt'],
    gold: 10
  },
  Monk: {
    weapons: ['Shortsword'],
    armor: [],
    gear: ['Dart', 'Dart', 'Dart', 'Dart', 'Dart', 'Dart', 'Dart', 'Dart', 'Dart', 'Dart'],
    gold: 5
  },
  Paladin: {
    weapons: ['Longsword', 'Javelin', 'Javelin', 'Javelin', 'Javelin', 'Javelin'],
    armor: ['Chain Mail', 'Shield'],
    gear: ['Holy Symbol'],
    gold: 15
  },
  Ranger: {
    weapons: ['Longbow', 'Shortsword', 'Shortsword'],
    armor: ['Leather'],
    gear: ['Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow', 'Arrow'],
    gold: 5
  },
  Rogue: {
    weapons: ['Rapier', 'Shortsword', 'Dagger', 'Dagger'],
    armor: ['Leather'],
    gear: ['Thieves Tools', 'Crowbar'],
    gold: 10
  },
  Sorcerer: {
    weapons: ['Light Crossbow', 'Dagger', 'Dagger'],
    armor: [],
    gear: ['Component Pouch'],
    gold: 10
  },
  Warlock: {
    weapons: ['Light Crossbow', 'Dagger', 'Dagger'],
    armor: ['Leather'],
    gear: ['Arcane Focus'],
    gold: 10
  },
  Wizard: {
    weapons: ['Quarterstaff', 'Dagger'],
    armor: [],
    gear: ['Spellbook', 'Arcane Focus'],
    gold: 10
  }
};

/**
 * Character creation utility class for D&D 5e characters
 * Provides a step-by-step creation flow with validation
 */
export class CharacterCreator {
  /**
   * Get all available races
   */
  static getAvailableRaces(): Race[] {
    return [
      Race.HUMAN,
      Race.ELF,
      Race.HIGH_ELF,
      Race.DWARF,
      Race.HALFLING,
      Race.DRAGONBORN,
      Race.GNOME,
      Race.HALF_ELF,
      Race.HALF_ORC,
      Race.TIEFLING
    ];
  }

  /**
   * Get all available classes
   */
  static getAvailableClasses(): CharacterClass[] {
    return [
      CharacterClass.BARBARIAN,
      CharacterClass.BARD,
      CharacterClass.CLERIC,
      CharacterClass.DRUID,
      CharacterClass.FIGHTER,
      CharacterClass.MONK,
      CharacterClass.PALADIN,
      CharacterClass.RANGER,
      CharacterClass.ROGUE,
      CharacterClass.SORCERER,
      CharacterClass.WARLOCK,
      CharacterClass.WIZARD
    ];
  }

  /**
   * Get all available backgrounds
   */
  static getAvailableBackgrounds(): Background[] {
    return [
      Background.ACOLYTE,
      Background.CRIMINAL,
      Background.FOLK_HERO,
      Background.NOBLE,
      Background.SAGE,
      Background.SOLDIER,
      Background.OUTLANDER,
      Background.ENTERTAINER,
      Background.CHARLATAN,
      Background.GUILD_ARTISAN
    ];
  }

  /**
   * Get a race by its ID (name)
   */
  static getRaceById(raceId: string): Race | undefined {
    return this.getAvailableRaces().find(r => r.name === raceId);
  }

  /**
   * Get a class by its ID (name)
   */
  static getClassById(classId: string): CharacterClass | undefined {
    return this.getAvailableClasses().find(c => c.name === classId);
  }

  /**
   * Get a background by its ID (name)
   */
  static getBackgroundById(backgroundId: string): Background | undefined {
    return this.getAvailableBackgrounds().find(b => b.name === backgroundId);
  }

  /**
   * Get racial traits for a race
   */
  static getRacialTraits(raceId: string): RaceTrait[] {
    const race = this.getRaceById(raceId);
    if (!race) {
      return [];
    }
    return race.traits;
  }

  /**
   * Get class features for a class at a given level
   */
  static getClassFeatures(classId: string, level: number): ClassFeature[] {
    const charClass = this.getClassById(classId);
    if (!charClass) {
      return [];
    }
    return charClass.getFeatures(level);
  }

  /**
   * Calculate starting HP for a class with given CON modifier
   */
  static calculateHP(classId: string, constitutionModifier: number): number {
    const charClass = this.getClassById(classId);
    if (!charClass) {
      return 0;
    }
    const hp = charClass.hitDie + constitutionModifier;
    return Math.max(1, hp);
  }

  /**
   * Get starting equipment for a class
   */
  static getStartingEquipment(classId: string): StartingEquipment {
    return CLASS_STARTING_EQUIPMENT[classId] ?? { weapons: [], armor: [], gear: [], gold: 0 };
  }

  /**
   * Get the point-buy cost for an ability score
   */
  static getPointBuyCost(score: number): number {
    return POINT_BUY_COSTS[score] ?? 0;
  }

  /**
   * Validate a point-buy configuration
   */
  static validatePointBuy(config: PointBuyConfig): ValidationResult {
    const scores = config.scores;
    const missingAbilities: Ability[] = [];

    // Check all abilities are present
    for (const ability of ABILITIES) {
      if (scores[ability] === undefined) {
        missingAbilities.push(ability);
      }
    }

    if (missingAbilities.length > 0) {
      return {
        valid: false,
        message: `Missing ability scores for: ${missingAbilities.join(', ')}`
      };
    }

    // Calculate total cost and validate individual scores
    let totalCost = 0;
    for (const ability of ABILITIES) {
      const score = scores[ability]!;

      if (score < MIN_ABILITY_SCORE) {
        return {
          valid: false,
          message: `${ability} score ${score} is below minimum of ${MIN_ABILITY_SCORE}`
        };
      }

      if (score > MAX_ABILITY_SCORE) {
        return {
          valid: false,
          message: `${ability} score ${score} is above maximum of ${MAX_ABILITY_SCORE}`
        };
      }

      totalCost += this.getPointBuyCost(score);
    }

    if (totalCost > POINT_BUY_TOTAL) {
      return {
        valid: false,
        totalCost,
        message: `Total point cost ${totalCost} exceeds available ${POINT_BUY_TOTAL} points`
      };
    }

    return {
      valid: true,
      totalCost
    };
  }

  /**
   * Validate a standard array configuration
   */
  static validateStandardArray(config: StandardArrayConfig): ValidationResult {
    const assignments = config.assignments;
    const missingAbilities: Ability[] = [];
    const usedValues: number[] = [];

    // Check all abilities are present
    for (const ability of ABILITIES) {
      if (assignments[ability] === undefined) {
        missingAbilities.push(ability);
      } else {
        usedValues.push(assignments[ability]!);
      }
    }

    if (missingAbilities.length > 0) {
      return {
        valid: false,
        message: `Missing ability scores for: ${missingAbilities.join(', ')}`
      };
    }

    // Check that all standard array values are used exactly once
    const sortedAssigned = [...usedValues].sort((a, b) => b - a);
    const sortedStandard = [...STANDARD_ARRAY].sort((a, b) => b - a);

    for (let i = 0; i < sortedStandard.length; i++) {
      if (sortedAssigned[i] !== sortedStandard[i]) {
        return {
          valid: false,
          message: `Standard array values must be [15, 14, 13, 12, 10, 8]. Got: ${sortedAssigned.join(', ')}`
        };
      }
    }

    return {
      valid: true
    };
  }

  /**
   * Validate character name
   */
  static validateName(name: string): ValidationResult {
    if (!name || name.trim().length === 0) {
      return {
        valid: false,
        message: 'Character name is required'
      };
    }

    if (name.length > MAX_NAME_LENGTH) {
      return {
        valid: false,
        message: `Character name must be ${MAX_NAME_LENGTH} characters or less`
      };
    }

    return { valid: true };
  }

  /**
   * Create ability scores from configuration
   */
  private static createAbilityScores(method: AbilityScoreMethod): AbilityScores | null {
    if (method.type === 'pointBuy') {
      const validation = this.validatePointBuy(method);
      if (!validation.valid) {
        return null;
      }

      return new AbilityScores({
        strength: method.scores.strength,
        dexterity: method.scores.dexterity,
        constitution: method.scores.constitution,
        intelligence: method.scores.intelligence,
        wisdom: method.scores.wisdom,
        charisma: method.scores.charisma
      });
    }

    if (method.type === 'standardArray') {
      const validation = this.validateStandardArray(method);
      if (!validation.valid) {
        return null;
      }

      return new AbilityScores({
        strength: method.assignments.strength,
        dexterity: method.assignments.dexterity,
        constitution: method.assignments.constitution,
        intelligence: method.assignments.intelligence,
        wisdom: method.assignments.wisdom,
        charisma: method.assignments.charisma
      });
    }

    return null;
  }

  /**
   * Create a character with validation
   */
  static createCharacter(options: CharacterCreationOptions): CharacterCreationResult {
    const errors: string[] = [];

    // Validate name
    const nameValidation = this.validateName(options.name);
    if (!nameValidation.valid) {
      errors.push(nameValidation.message!);
    }

    // Validate race
    const race = this.getRaceById(options.raceId);
    if (!race) {
      errors.push(`Invalid race: ${options.raceId}`);
    }

    // Validate class
    const charClass = this.getClassById(options.classId);
    if (!charClass) {
      errors.push(`Invalid class: ${options.classId}`);
    }

    // Validate background
    const background = this.getBackgroundById(options.backgroundId);
    if (!background) {
      errors.push(`Invalid background: ${options.backgroundId}`);
    }

    // Validate ability scores
    const abilityScores = this.createAbilityScores(options.abilityScoreMethod);
    if (!abilityScores) {
      if (options.abilityScoreMethod.type === 'pointBuy') {
        const validation = this.validatePointBuy(options.abilityScoreMethod);
        errors.push(validation.message ?? 'Invalid point-buy configuration');
      } else if (options.abilityScoreMethod.type === 'standardArray') {
        const validation = this.validateStandardArray(options.abilityScoreMethod);
        errors.push(validation.message ?? 'Invalid standard array configuration');
      }
    }

    // Return errors if any validation failed
    if (errors.length > 0) {
      return {
        character: null,
        errors
      };
    }

    // Create the character
    const characterOptions: CharacterOptions = {
      name: options.name.trim(),
      race: race!,
      class: charClass!,
      background: background!,
      abilityScores: abilityScores!,
      level: 1
    };

    const character = new Character(characterOptions);

    // Add class skill proficiencies if skill choices were provided
    if (options.skillChoices && options.skillChoices.length > 0 && charClass) {
      for (const skill of options.skillChoices) {
        // Verify skill is in class's available skills (or 'Any' for Bard)
        if (charClass.availableSkills.includes('Any') || charClass.availableSkills.includes(skill)) {
          character.addProficiency('skill', skill);
        }
      }
    }

    return {
      character,
      errors: []
    };
  }

  /**
   * Create a character with a quick preset
   * Uses standard array with default assignments based on class
   */
  static createQuickCharacter(options: {
    name: string;
    raceId: string;
    classId: string;
    backgroundId: string;
  }): CharacterCreationResult {
    // Default ability score assignments based on class's primary ability
    const classDefaults: Record<string, Partial<Record<Ability, number>>> = {
      Barbarian: { strength: 15, constitution: 14, dexterity: 13, wisdom: 12, charisma: 10, intelligence: 8 },
      Bard: { charisma: 15, dexterity: 14, constitution: 13, wisdom: 12, intelligence: 10, strength: 8 },
      Cleric: { wisdom: 15, constitution: 14, strength: 13, charisma: 12, dexterity: 10, intelligence: 8 },
      Druid: { wisdom: 15, constitution: 14, dexterity: 13, intelligence: 12, wisdom: 10, charisma: 8 },
      Fighter: { strength: 15, constitution: 14, dexterity: 13, wisdom: 12, charisma: 10, intelligence: 8 },
      Monk: { dexterity: 15, wisdom: 14, constitution: 13, strength: 12, charisma: 10, intelligence: 8 },
      Paladin: { strength: 15, charisma: 14, constitution: 13, wisdom: 12, dexterity: 10, intelligence: 8 },
      Ranger: { dexterity: 15, wisdom: 14, constitution: 13, strength: 12, charisma: 10, intelligence: 8 },
      Rogue: { dexterity: 15, constitution: 14, intelligence: 13, wisdom: 12, charisma: 10, strength: 8 },
      Sorcerer: { charisma: 15, constitution: 14, dexterity: 13, wisdom: 12, intelligence: 10, strength: 8 },
      Warlock: { charisma: 15, constitution: 14, dexterity: 13, wisdom: 12, intelligence: 10, strength: 8 },
      Wizard: { intelligence: 15, constitution: 14, dexterity: 13, wisdom: 12, charisma: 10, strength: 8 }
    };

    const defaults = classDefaults[options.classId];
    if (!defaults) {
      return {
        character: null,
        errors: [`Unknown class: ${options.classId}`]
      };
    }

    return this.createCharacter({
      name: options.name,
      raceId: options.raceId,
      classId: options.classId,
      backgroundId: options.backgroundId,
      abilityScoreMethod: {
        type: 'standardArray',
        assignments: defaults
      }
    });
  }
}