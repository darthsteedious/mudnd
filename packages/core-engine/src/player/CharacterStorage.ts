/**
 * CharacterStorage - Character persistence using file-based JSON storage
 *
 * Handles saving, loading, deleting, and listing characters
 * stored as individual JSON files in ~/.mudnd/characters/
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Ability scores for a character
 */
export interface AbilityScores {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

/**
 * Proficiency entry
 */
export interface ProficiencyEntry {
  type: 'skill' | 'savingThrow' | 'weapon' | 'armor' | 'tool' | 'language';
  name: string;
  expertise: boolean;
}

/**
 * Equipment item
 */
export interface EquipmentItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  weight?: number;
  value?: number;
}

/**
 * Character feature
 */
export interface CharacterFeature {
  name: string;
  description: string;
  source?: string; // e.g., 'Fighter', 'Human'
}

/**
 * Spell information (optional for spellcasters)
 */
export interface CharacterSpell {
  name: string;
  level: number;
  school?: string;
  prepared?: boolean;
}

/**
 * Hit points tracking
 */
export interface HitPoints {
  current: number;
  max: number;
  temp?: number;
}

/**
 * Full character sheet data for storage
 */
export interface CharacterSheet {
  // Identity
  id: string;
  name: string;
  race: string;
  className: string;
  level: number;
  background: string;

  // Stats
  abilityScores: AbilityScores;
  hitPoints: HitPoints;
  armorClass: number;
  speed: number;
  experience?: number;

  // Proficiencies
  proficiencies: ProficiencyEntry[];

  // Equipment
  equipment: EquipmentItem[];
  gold: number;

  // Features
  features: CharacterFeature[];

  // Spells (optional)
  spells?: CharacterSpell[];

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  lastPlayed: Date;

  // Optional notes/backstory
  notes?: string;
  backstory?: string;
}

/**
 * Summary of a character for listing
 */
export interface CharacterSummary {
  id: string;
  name: string;
  race: string;
  className: string;
  level: number;
  lastPlayed: Date;
}

/**
 * Validation result for character data
 */
export interface CharacterValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Options for CharacterStorage
 */
export interface CharacterStorageOptions {
  /** Path to storage directory (defaults to ~/.mudnd/characters) */
  storagePath?: string;
}

/**
 * Default options for CharacterStorage
 */
const DEFAULT_OPTIONS: CharacterStorageOptions = {
  storagePath: undefined,
};

/**
 * CharacterStorage manages persistence of character sheets
 */
export class CharacterStorage {
  private options: CharacterStorageOptions;
  private storagePath: string;

  constructor(options?: Partial<CharacterStorageOptions>) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.storagePath = this.options.storagePath ?? path.join(os.homedir(), '.mudnd', 'characters');
  }

  /**
   * Get the storage path
   */
  getStoragePath(): string {
    return this.storagePath;
  }

  /**
   * Ensure the storage directory exists
   */
  private ensureDirectory(): void {
    if (!fs.existsSync(this.storagePath)) {
      fs.mkdirSync(this.storagePath, { recursive: true });
    }
  }

  /**
   * Get the file path for a character
   */
  private getCharacterPath(id: string): string {
    return path.join(this.storagePath, `${id}.json`);
  }

  /**
   * Save a character to storage
   * Creates a new character or updates an existing one
   */
  async saveCharacter(character: CharacterSheet): Promise<void> {
    try {
      this.ensureDirectory();

      // Update timestamps
      const characterToSave: CharacterSheet = {
        ...character,
        updatedAt: new Date(),
        lastPlayed: new Date(),
      };

      const characterPath = this.getCharacterPath(character.id);
      const json = JSON.stringify(characterToSave, (key, value) => {
        if (value instanceof Date) {
          return value.toISOString();
        }
        return value;
      }, 2);

      await fs.promises.writeFile(characterPath, json, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to save character: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load a character from storage
   * Returns null if character does not exist
   */
  async loadCharacter(id: string): Promise<CharacterSheet | null> {
    const characterPath = this.getCharacterPath(id);

    if (!fs.existsSync(characterPath)) {
      return null;
    }

    try {
      const content = await fs.promises.readFile(characterPath, 'utf-8');
      const data = JSON.parse(content, (key, value) => {
        // Convert date strings back to Date objects
        if (key === 'createdAt' || key === 'updatedAt' || key === 'lastPlayed') {
          return value ? new Date(value) : new Date();
        }
        return value;
      });

      // Validate the loaded data
      const validation = this.validateCharacter(data);
      if (!validation.valid) {
        throw new Error(`Invalid character data: ${validation.errors.join(', ')}`);
      }

      return data as CharacterSheet;
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`Failed to parse character file: ${error.message}`);
      }
      throw new Error(`Failed to load character: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a character from storage
   */
  async deleteCharacter(id: string): Promise<void> {
    const characterPath = this.getCharacterPath(id);

    if (!fs.existsSync(characterPath)) {
      return; // Character doesn't exist, nothing to delete
    }

    try {
      await fs.promises.unlink(characterPath);
    } catch (error) {
      throw new Error(`Failed to delete character: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * List all saved characters
   * Returns summary information for each character
   */
  async listCharacters(): Promise<CharacterSummary[]> {
    if (!fs.existsSync(this.storagePath)) {
      return [];
    }

    try {
      const entries = await fs.promises.readdir(this.storagePath, { withFileTypes: true });
      const characterFiles = entries.filter(entry =>
        entry.isFile() && entry.name.endsWith('.json')
      );

      const summaries: CharacterSummary[] = [];

      for (const file of characterFiles) {
        try {
          const filePath = path.join(this.storagePath, file.name);
          const content = await fs.promises.readFile(filePath, 'utf-8');
          const data = JSON.parse(content);

          // Extract summary fields
          summaries.push({
            id: data.id,
            name: data.name,
            race: data.race,
            className: data.className,
            level: data.level,
            lastPlayed: data.lastPlayed ? new Date(data.lastPlayed) : new Date(),
          });
        } catch {
          // Skip corrupted files, but continue processing others
          console.warn(`Warning: Could not read character file ${file.name}`);
        }
      }

      // Sort by last played (most recent first)
      summaries.sort((a, b) => b.lastPlayed.getTime() - a.lastPlayed.getTime());

      return summaries;
    } catch (error) {
      console.error('Error listing characters:', error);
      return [];
    }
  }

  /**
   * Export a character to a specific format
   * Currently supports JSON format
   */
  async exportCharacter(id: string, format: 'json'): Promise<string> {
    const character = await this.loadCharacter(id);

    if (!character) {
      throw new Error(`Character not found: ${id}`);
    }

    if (format === 'json') {
      return JSON.stringify(character, (key, value) => {
        if (value instanceof Date) {
          return value.toISOString();
        }
        return value;
      }, 2);
    }

    throw new Error(`Unsupported export format: ${format}`);
  }

  /**
   * Check if a character exists
   */
  async characterExists(id: string): Promise<boolean> {
    const characterPath = this.getCharacterPath(id);
    return fs.existsSync(characterPath);
  }

  /**
   * Get the count of saved characters
   */
  async getCharacterCount(): Promise<number> {
    if (!fs.existsSync(this.storagePath)) {
      return 0;
    }

    try {
      const entries = await fs.promises.readdir(this.storagePath, { withFileTypes: true });
      return entries.filter(entry =>
        entry.isFile() && entry.name.endsWith('.json')
      ).length;
    } catch {
      return 0;
    }
  }

  /**
   * Validate character data
   */
  validateCharacter(character: Partial<CharacterSheet>): CharacterValidationResult {
    const errors: string[] = [];

    // Required fields
    if (!character.id || typeof character.id !== 'string') {
      errors.push('Character must have a valid id');
    }

    if (!character.name || typeof character.name !== 'string') {
      errors.push('Character must have a valid name');
    }

    if (!character.race || typeof character.race !== 'string') {
      errors.push('Character must have a valid race');
    }

    if (!character.className || typeof character.className !== 'string') {
      errors.push('Character must have a valid className');
    }

    if (character.level === undefined || character.level === null) {
      errors.push('Character must have a level');
    } else if (typeof character.level !== 'number' || character.level < 1 || character.level > 20) {
      errors.push('Level must be a number between 1 and 20');
    }

    if (!character.background || typeof character.background !== 'string') {
      errors.push('Character must have a valid background');
    }

    // Validate ability scores
    if (character.abilityScores) {
      const abilities = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
      for (const ability of abilities) {
        const score = character.abilityScores[ability as keyof AbilityScores];
        if (typeof score !== 'number' || score < 1 || score > 30) {
          errors.push(`Invalid ${ability} score: must be between 1 and 30`);
        }
      }
    } else {
      errors.push('Character must have ability scores');
    }

    // Validate hit points
    if (character.hitPoints) {
      if (typeof character.hitPoints.current !== 'number' || character.hitPoints.current < 0) {
        errors.push('Current hit points must be a non-negative number');
      }
      if (typeof character.hitPoints.max !== 'number' || character.hitPoints.max < 1) {
        errors.push('Max hit points must be a positive number');
      }
      if (character.hitPoints.current > character.hitPoints.max) {
        errors.push('Current hit points cannot exceed max hit points');
      }
    } else {
      errors.push('Character must have hit points');
    }

    // Validate armor class
    if (character.armorClass === undefined || character.armorClass === null) {
      errors.push('Character must have an armor class');
    } else if (typeof character.armorClass !== 'number' || character.armorClass < 1) {
      errors.push('Armor class must be a positive number');
    }

    // Validate speed
    if (character.speed === undefined || character.speed === null) {
      errors.push('Character must have a speed');
    } else if (typeof character.speed !== 'number' || character.speed < 0) {
      errors.push('Speed must be a non-negative number');
    }

    // Validate gold (optional but if present must be non-negative)
    if (character.gold !== undefined && (typeof character.gold !== 'number' || character.gold < 0)) {
      errors.push('Gold must be a non-negative number');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Generate a unique character ID
   */
  generateCharacterId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 9);
    return `char_${timestamp}_${random}`;
  }

  /**
   * Create a new character with defaults
   */
  createNewCharacter(
    name: string,
    race: string,
    className: string,
    background: string,
    abilityScores: AbilityScores,
    options?: {
      level?: number;
      hitPointsMax?: number;
      speed?: number;
    }
  ): CharacterSheet {
    const id = this.generateCharacterId();
    const now = new Date();
    const level = options?.level ?? 1;
    const maxHp = options?.hitPointsMax ?? 10; // Default for level 1
    const speed = options?.speed ?? 30;

    return {
      id,
      name,
      race,
      className,
      level,
      background,
      abilityScores,
      hitPoints: { current: maxHp, max: maxHp },
      armorClass: 10, // Base AC, will be calculated properly with equipment
      speed,
      proficiencies: [],
      equipment: [],
      gold: 0,
      features: [],
      createdAt: now,
      updatedAt: now,
      lastPlayed: now,
    };
  }

  /**
   * Dispose of the storage (cleanup)
   */
  async dispose(): Promise<void> {
    // Nothing to clean up for file-based storage
    // This method exists for consistency with other storage implementations
  }
}

export default CharacterStorage;