/**
 * GameStateStorage - Persistent game state management
 *
 * Handles saving and loading game state to disk using JSON files.
 * Stores character data, player position, campaign progress, etc.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Player } from '@mudnd/shared';

/**
 * Serialized character data
 */
export interface CharacterSaveData {
  name: string;
  className: string;
  raceName: string;
  backgroundName: string;
  abilityScores: Record<string, number>;
  level: number;
  experience: number;
  proficiencies: Array<{ type: string; name: string; expertise: boolean }>;
}

/**
 * Saved game state
 */
export interface SavedGame {
  id: string;
  characterName: string;
  characterData: CharacterSaveData;
  playerData: Player;
  campaignId: string;
  campaignName: string;
  currentLocation: string;
  savedAt: Date;
  lastPlayed: string;
}

/**
 * Game state storage manager
 */
export class GameStateStorage {
  private saveDir: string;

  constructor(saveDir?: string) {
    // Default to ~/.mudnd/saves
    this.saveDir = saveDir ?? path.join(process.env.HOME ?? '.', '.mudnd', 'saves');
    this.ensureSaveDirectory();
  }

  /**
   * Save a game state
   */
  async save(game: SavedGame): Promise<void> {
    const filePath = this.getSavePath(game.id);

    try {
      const data = JSON.stringify(game, null, 2);
      await fs.promises.writeFile(filePath, data, 'utf-8');
    } catch (error) {
      console.error('Failed to save game:', error);
      throw error;
    }
  }

  /**
   * Load a game state
   */
  async load(id: string): Promise<SavedGame | null> {
    const filePath = this.getSavePath(id);

    try {
      const data = await fs.promises.readFile(filePath, 'utf-8');
      const game = JSON.parse(data) as SavedGame;

      // Restore Date objects
      game.savedAt = new Date(game.savedAt);

      return game;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      console.error('Failed to load game:', error);
      throw error;
    }
  }

  /**
   * Delete a saved game
   */
  async delete(id: string): Promise<void> {
    const filePath = this.getSavePath(id);

    try {
      await fs.promises.unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  /**
   * List all saved games
   */
  async listSavedGames(): Promise<Array<{
    id: string;
    characterName: string;
    campaignName: string;
    lastPlayed: string;
    level: number;
  }>> {
    try {
      const files = await fs.promises.readdir(this.saveDir);
      const saves: Array<{
        id: string;
        characterName: string;
        campaignName: string;
        lastPlayed: string;
        level: number;
      }> = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const filePath = path.join(this.saveDir, file);
            const data = await fs.promises.readFile(filePath, 'utf-8');
            const game = JSON.parse(data) as SavedGame;

            saves.push({
              id: game.id,
              characterName: game.characterName,
              campaignName: game.campaignName,
              lastPlayed: game.lastPlayed,
              level: game.characterData.level
            });
          } catch {
            // Skip invalid save files
          }
        }
      }

      // Sort by last played (most recent first)
      return saves.sort((a, b) => {
        return new Date(b.lastPlayed).getTime() - new Date(a.lastPlayed).getTime();
      });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  /**
   * Check if a save exists
   */
  async exists(id: string): Promise<boolean> {
    const filePath = this.getSavePath(id);

    try {
      await fs.promises.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Create save directory if it doesn't exist
   */
  private ensureSaveDirectory(): void {
    if (!fs.existsSync(this.saveDir)) {
      fs.mkdirSync(this.saveDir, { recursive: true });
    }
  }

  /**
   * Get the file path for a save
   */
  private getSavePath(id: string): string {
    return path.join(this.saveDir, `${id}.json`);
  }
}

export default GameStateStorage;