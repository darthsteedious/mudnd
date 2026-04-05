/**
 * CharacterStorage tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import {
  CharacterStorage,
  type CharacterSheet,
  type CharacterSummary,
  type CharacterStorageOptions
} from './CharacterStorage';

// Mock fs module
vi.mock('fs', async () => {
  const actual = await vi.importActual<typeof fs>('fs');
  return {
    ...actual,
    existsSync: vi.fn(),
    mkdirSync: vi.fn(),
    promises: {
      readFile: vi.fn(),
      writeFile: vi.fn(),
      readdir: vi.fn(),
      unlink: vi.fn(),
      mkdir: vi.fn(),
    },
  };
});

describe('CharacterStorage', () => {
  let storage: CharacterStorage;
  let tempDir: string;

  // Helper to create a test character sheet
  const createTestCharacter = (id: string, name: string, overrides?: Partial<CharacterSheet>): CharacterSheet => ({
    id,
    name,
    race: 'Human',
    className: 'Fighter',
    level: 1,
    background: 'Soldier',
    abilityScores: {
      strength: 16,
      dexterity: 14,
      constitution: 15,
      intelligence: 10,
      wisdom: 12,
      charisma: 8
    },
    hitPoints: { current: 12, max: 12 },
    armorClass: 16,
    speed: 30,
    proficiencies: [
      { type: 'skill', name: 'Athletics', expertise: false },
      { type: 'skill', name: 'Intimidation', expertise: false },
      { type: 'savingThrow', name: 'strength', expertise: false },
      { type: 'savingThrow', name: 'constitution', expertise: false }
    ],
    equipment: [],
    gold: 50,
    features: [{ name: 'Fighting Style', description: 'Choose a fighting style' }],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    lastPlayed: new Date('2024-01-01'),
    ...overrides
  });

  beforeEach(() => {
    // Create temp directory for tests
    tempDir = path.join(os.tmpdir(), `mudnd-char-test-${Date.now()}`);

    // Reset mocks
    vi.clearAllMocks();

    // Create storage with temp storage path
    storage = new CharacterStorage({ storagePath: tempDir });
  });

  afterEach(async () => {
    // Dispose storage
    await storage.dispose();
  });

  describe('constructor', () => {
    it('should create storage with default options', () => {
      const defaultStorage = new CharacterStorage();
      expect(defaultStorage).toBeDefined();
    });

    it('should create storage with custom options', () => {
      const customStorage = new CharacterStorage({
        storagePath: '/custom/path',
      });
      expect(customStorage).toBeDefined();
    });

    it('should use default storage path as ~/.mudnd/characters', () => {
      const defaultStorage = new CharacterStorage();
      const expectedPath = path.join(os.homedir(), '.mudnd', 'characters');
      expect(defaultStorage.getStoragePath()).toBe(expectedPath);
    });
  });

  describe('saveCharacter', () => {
    it('should save a new character', async () => {
      const character = createTestCharacter('char-1', 'Thorin');

      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      await storage.saveCharacter(character);

      expect(fs.promises.writeFile).toHaveBeenCalled();
      const writeCall = vi.mocked(fs.promises.writeFile).mock.calls[0];
      expect(writeCall[0]).toContain('char-1.json');
    });

    it('should update an existing character', async () => {
      const character = createTestCharacter('char-1', 'Thorin', { level: 2 });

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      await storage.saveCharacter(character);

      expect(fs.promises.writeFile).toHaveBeenCalled();
    });

    it('should create directory if it does not exist', async () => {
      const character = createTestCharacter('char-1', 'Thorin');

      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      await storage.saveCharacter(character);

      expect(fs.mkdirSync).toHaveBeenCalled();
    });

    it('should update lastPlayed timestamp on save', async () => {
      const character = createTestCharacter('char-1', 'Thorin');
      const originalLastPlayed = character.lastPlayed;

      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      await storage.saveCharacter(character);

      // The storage should update lastPlayed internally
      const savedData = JSON.parse(vi.mocked(fs.promises.writeFile).mock.calls[0][1] as string);
      expect(new Date(savedData.lastPlayed).getTime()).toBeGreaterThanOrEqual(originalLastPlayed.getTime());
    });
  });

  describe('loadCharacter', () => {
    it('should load an existing character', async () => {
      const character = createTestCharacter('char-1', 'Thorin');

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(character));

      const loaded = await storage.loadCharacter('char-1');

      expect(loaded).toBeDefined();
      expect(loaded?.id).toBe('char-1');
      expect(loaded?.name).toBe('Thorin');
    });

    it('should return null for non-existent character', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const loaded = await storage.loadCharacter('non-existent');

      expect(loaded).toBeNull();
    });

    it('should handle file read errors gracefully', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockRejectedValue(new Error('Read error'));

      await expect(storage.loadCharacter('char-1')).rejects.toThrow('Failed to load character');
    });

    it('should convert date strings back to Date objects', async () => {
      const character = createTestCharacter('char-1', 'Thorin');
      character.createdAt = new Date('2024-01-15T10:30:00.000Z');
      character.updatedAt = new Date('2024-01-20T14:45:00.000Z');
      character.lastPlayed = new Date('2024-01-20T14:45:00.000Z');

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(character));

      const loaded = await storage.loadCharacter('char-1');

      expect(loaded?.createdAt).toBeInstanceOf(Date);
      expect(loaded?.updatedAt).toBeInstanceOf(Date);
      expect(loaded?.lastPlayed).toBeInstanceOf(Date);
    });

    it('should validate character data before returning', async () => {
      const invalidData = { id: 'char-1', name: 'Invalid' }; // Missing required fields

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(invalidData));

      await expect(storage.loadCharacter('char-1')).rejects.toThrow();
    });
  });

  describe('deleteCharacter', () => {
    it('should delete an existing character', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.unlink).mockResolvedValue(undefined);

      await storage.deleteCharacter('char-1');

      expect(fs.promises.unlink).toHaveBeenCalled();
      const unlinkCall = vi.mocked(fs.promises.unlink).mock.calls[0];
      expect(unlinkCall[0]).toContain('char-1.json');
    });

    it('should handle non-existent character gracefully', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      // Should not throw
      await storage.deleteCharacter('non-existent');
    });

    it('should handle file delete errors', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.unlink).mockRejectedValue(new Error('Delete error'));

      await expect(storage.deleteCharacter('char-1')).rejects.toThrow('Failed to delete character');
    });
  });

  describe('listCharacters', () => {
    it('should list all saved characters', async () => {
      const char1 = createTestCharacter('char-1', 'Thorin');
      const char2 = createTestCharacter('char-2', 'Elena');

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readdir).mockResolvedValue([
        { name: 'char-1.json', isFile: () => true } as fs.Dirent,
        { name: 'char-2.json', isFile: () => true } as fs.Dirent,
        { name: 'other.txt', isFile: () => true } as fs.Dirent, // Should be ignored
      ]);
      vi.mocked(fs.promises.readFile)
        .mockResolvedValueOnce(JSON.stringify(char1))
        .mockResolvedValueOnce(JSON.stringify(char2));

      const characters = await storage.listCharacters();

      expect(characters).toHaveLength(2);
      expect(characters.find(c => c.id === 'char-1')).toBeDefined();
      expect(characters.find(c => c.id === 'char-2')).toBeDefined();
    });

    it('should return empty array when no characters exist', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const characters = await storage.listCharacters();

      expect(characters).toEqual([]);
    });

    it('should return CharacterSummary objects with correct fields', async () => {
      const character = createTestCharacter('char-1', 'Thorin', { level: 5, race: 'Dwarf', className: 'Fighter' });

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readdir).mockResolvedValue([
        { name: 'char-1.json', isFile: () => true } as fs.Dirent,
      ]);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(character));

      const characters = await storage.listCharacters();

      expect(characters).toHaveLength(1);
      const summary = characters[0];
      expect(summary.id).toBe('char-1');
      expect(summary.name).toBe('Thorin');
      expect(summary.race).toBe('Dwarf');
      expect(summary.className).toBe('Fighter');
      expect(summary.level).toBe(5);
      expect(summary.lastPlayed).toBeInstanceOf(Date);
    });

    it('should handle corrupted character files gracefully', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readdir).mockResolvedValue([
        { name: 'char-1.json', isFile: () => true } as fs.Dirent,
        { name: 'corrupted.json', isFile: () => true } as fs.Dirent,
      ]);
      vi.mocked(fs.promises.readFile)
        .mockResolvedValueOnce(JSON.stringify(createTestCharacter('char-1', 'Valid')))
        .mockRejectedValueOnce(new Error('Corrupted file'));

      // Should not throw, but should log and skip corrupted file
      const characters = await storage.listCharacters();

      expect(characters).toHaveLength(1);
      expect(characters[0].id).toBe('char-1');
    });
  });

  describe('exportCharacter', () => {
    it('should export character to JSON format', async () => {
      const character = createTestCharacter('char-1', 'Thorin');

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(character));

      const exported = await storage.exportCharacter('char-1', 'json');

      expect(exported).toBeDefined();
      const parsed = JSON.parse(exported);
      expect(parsed.id).toBe('char-1');
      expect(parsed.name).toBe('Thorin');
    });

    it('should throw for non-existent character', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      await expect(storage.exportCharacter('non-existent', 'json')).rejects.toThrow('Character not found');
    });

    it('should include all character fields in export', async () => {
      const character = createTestCharacter('char-1', 'Thorin', {
        equipment: [
          { id: 'weapon-1', name: 'Longsword', description: 'A fine blade', quantity: 1 }
        ],
        features: [
          { name: 'Fighting Style', description: 'Choose a fighting style' },
          { name: 'Second Wind', description: 'Regain hit points' }
        ]
      });

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(character));

      const exported = await storage.exportCharacter('char-1', 'json');
      const parsed = JSON.parse(exported);

      expect(parsed.equipment).toHaveLength(1);
      expect(parsed.features).toHaveLength(2);
      expect(parsed.abilityScores).toBeDefined();
      expect(parsed.proficiencies).toBeDefined();
    });
  });

  describe('characterExists', () => {
    it('should return true for existing character', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);

      const exists = await storage.characterExists('char-1');

      expect(exists).toBe(true);
    });

    it('should return false for non-existent character', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const exists = await storage.characterExists('non-existent');

      expect(exists).toBe(false);
    });
  });

  describe('getCharacterCount', () => {
    it('should return count of saved characters', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readdir).mockResolvedValue([
        { name: 'char-1.json', isFile: () => true } as fs.Dirent,
        { name: 'char-2.json', isFile: () => true } as fs.Dirent,
        { name: 'char-3.json', isFile: () => true } as fs.Dirent,
      ]);

      const count = await storage.getCharacterCount();

      expect(count).toBe(3);
    });

    it('should return 0 when no characters exist', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const count = await storage.getCharacterCount();

      expect(count).toBe(0);
    });
  });

  describe('validateCharacter', () => {
    it('should validate a valid character', () => {
      const character = createTestCharacter('char-1', 'Thorin');

      const result = storage.validateCharacter(character);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing required fields', () => {
      const invalidCharacter = {
        id: 'char-1',
        name: 'Test'
        // Missing: race, className, level, etc.
      } as CharacterSheet;

      const result = storage.validateCharacter(invalidCharacter);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should detect invalid ability scores', () => {
      const character = createTestCharacter('char-1', 'Thorin', {
        abilityScores: {
          strength: 35, // Invalid: > 30
          dexterity: 14,
          constitution: 15,
          intelligence: 10,
          wisdom: 12,
          charisma: 8
        }
      });

      const result = storage.validateCharacter(character);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('strength'))).toBe(true);
    });

    it('should detect invalid level', () => {
      const character = createTestCharacter('char-1', 'Thorin', {
        level: 25 // Invalid: > 20
      });

      const result = storage.validateCharacter(character);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.toLowerCase().includes('level'))).toBe(true);
    });

    it('should detect invalid hit points', () => {
      const character = createTestCharacter('char-1', 'Thorin', {
        hitPoints: { current: -5, max: 12 } // Invalid: current < 0
      });

      const result = storage.validateCharacter(character);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('hit points'))).toBe(true);
    });
  });

  describe('dispose', () => {
    it('should dispose storage without errors', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      const testStorage = new CharacterStorage({ storagePath: tempDir });

      // Should not throw
      await testStorage.dispose();
    });
  });

  describe('error handling', () => {
    it('should handle directory creation errors', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockImplementation(() => {
        throw new Error('Permission denied');
      });

      const character = createTestCharacter('char-1', 'Thorin');

      await expect(storage.saveCharacter(character)).rejects.toThrow();
    });

    it('should handle JSON parse errors on load', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue('invalid json {{{');

      await expect(storage.loadCharacter('char-1')).rejects.toThrow();
    });

    it('should handle write errors during save', async () => {
      const character = createTestCharacter('char-1', 'Thorin');

      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockRejectedValue(new Error('Disk full'));

      await expect(storage.saveCharacter(character)).rejects.toThrow('Failed to save character');
    });
  });
});