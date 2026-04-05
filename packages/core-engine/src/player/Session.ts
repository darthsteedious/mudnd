import { Player } from './Player';
import { Character, type CharacterData } from '@mudnd/dnd-engine';

/**
 * Storage interface for character persistence during gameplay sessions.
 * Implementations can use file storage, database, or in-memory storage.
 *
 * Note: This is different from the CharacterStorage class which handles
 * persistent file-based storage. This interface is for session-level
 * character management.
 */
export interface SessionCharacterStorage {
  /**
   * Save character data for the given ID.
   */
  saveCharacter(id: string, data: CharacterData): Promise<void>;

  /**
   * Load character data by ID.
   * Returns null if character not found.
   */
  loadCharacter(id: string): Promise<CharacterData | null>;

  /**
   * Delete character data by ID.
   */
  deleteCharacter(id: string): Promise<void>;
}

export interface SessionOptions {
  /**
   * Optional character to start the session with.
   */
  character?: Character;

  /**
   * Optional ID for the character being loaded.
   * Used when character is provided to track which stored character it corresponds to.
   */
  characterId?: string;

  /**
   * Optional storage for character persistence.
   * Required for load/switch/save operations.
   */
  storage?: SessionCharacterStorage;
}

export interface PlayerSession {
  /**
   * The player associated with this session.
   */
  readonly player: Player;

  /**
   * The current character for this session, if any.
   */
  readonly character: Character | null;

  /**
   * The ID of the current character, if any.
   */
  readonly characterId: string | null;

  /**
   * Load a character into the session.
   * Requires storage to be configured.
   */
  loadCharacter(characterId: string): Promise<boolean>;

  /**
   * Switch to a different character.
   * Saves the current character before switching.
   * Requires storage to be configured.
   */
  switchCharacter(characterId: string): Promise<boolean>;

  /**
   * Save the current character state to storage.
   */
  saveCharacterState(): Promise<void>;

  /**
   * End the session, saving any current character state.
   */
  end(): Promise<void>;
}

/**
 * Represents a player session with optional character management.
 *
 * Sessions track:
 * - The player associated with the session
 * - Command history
 * - Current character (if any)
 * - Character state changes
 *
 * @example
 * // Create a session with storage for persistence
 * const storage = new FileCharacterStorage('./characters');
 * const session = new Session(player, { storage });
 *
 * // Load a character
 * await session.loadCharacter('char-123');
 *
 * // Switch characters (saves current first)
 * await session.switchCharacter('char-456');
 *
 * // End session (saves current character)
 * await session.end();
 */
export class Session implements PlayerSession {
  readonly id: string;
  readonly player: Player;
  readonly startedAt: Date;
  readonly commandHistory: string[] = [];

  private readonly storage?: SessionCharacterStorage;
  private _character: Character | null = null;
  private _characterId: string | null = null;

  constructor(player: Player, options?: SessionOptions) {
    this.id = this.generateSessionId();
    this.player = player;
    this.startedAt = new Date();

    if (options?.storage) {
      this.storage = options.storage;
    }

    if (options?.character) {
      this._character = options.character;
    }

    if (options?.characterId) {
      this._characterId = options.characterId;
    }
  }

  /**
   * The current character for this session, if any.
   */
  get character(): Character | null {
    return this._character;
  }

  /**
   * The ID of the current character, if any.
   */
  get characterId(): string | null {
    return this._characterId;
  }

  /**
   * Load a character into the session.
   * Requires storage to be configured.
   *
   * @param characterId - The ID of the character to load
   * @returns true if character was loaded, false if not found
   * @throws Error if no storage is configured
   */
  async loadCharacter(characterId: string): Promise<boolean> {
    if (!this.storage) {
      throw new Error('No storage configured');
    }

    const data = await this.storage.loadCharacter(characterId);
    if (!data) {
      return false;
    }

    this._character = Character.fromData(data);
    this._characterId = characterId;
    return true;
  }

  /**
   * Switch to a different character.
   * Saves the current character before switching.
   * Requires storage to be configured.
   *
   * @param characterId - The ID of the character to switch to
   * @returns true if switch was successful, false if new character not found
   * @throws Error if no storage is configured
   */
  async switchCharacter(characterId: string): Promise<boolean> {
    if (!this.storage) {
      throw new Error('No storage configured');
    }

    // Save current character state before switching
    if (this._character && this._characterId) {
      await this.storage.saveCharacter(this._characterId, this._character.toData());
    }

    // Load the new character
    const data = await this.storage.loadCharacter(characterId);
    if (!data) {
      return false;
    }

    this._character = Character.fromData(data);
    this._characterId = characterId;
    return true;
  }

  /**
   * Save the current character state to storage.
   * Does nothing if no character is loaded.
   * Does nothing if no storage is configured (in-memory session).
   */
  async saveCharacterState(): Promise<void> {
    if (!this._character || !this._characterId) {
      return;
    }

    if (this.storage) {
      await this.storage.saveCharacter(this._characterId, this._character.toData());
    }
  }

  /**
   * End the session, saving any current character state.
   */
  async end(): Promise<void> {
    await this.saveCharacterState();
  }

  /**
   * Add a command to the command history.
   */
  addCommand(command: string): void {
    this.commandHistory.push(command);
  }

  /**
   * Get the last N commands from history.
   */
  getLastCommands(count: number): string[] {
    return this.commandHistory.slice(-count);
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }
}