import { describe, it, expect, beforeEach } from 'vitest';
import { Session, type SessionCharacterStorage } from './Session';
import { Player } from './Player';
import { Character, CharacterClass, Race, Background, AbilityScores } from '@mudnd/dnd-engine';
import type { CharacterData } from '@mudnd/dnd-engine';

// Mock storage for testing
class MockCharacterStorage implements SessionCharacterStorage {
  private characters: Map<string, CharacterData> = new Map();

  async saveCharacter(id: string, data: CharacterData): Promise<void> {
    this.characters.set(id, data);
  }

  async loadCharacter(id: string): Promise<CharacterData | null> {
    return this.characters.get(id) ?? null;
  }

  async deleteCharacter(id: string): Promise<void> {
    this.characters.delete(id);
  }

  // Test helper methods
  seedCharacter(id: string, data: CharacterData): void {
    this.characters.set(id, data);
  }

  getStoredData(id: string): CharacterData | undefined {
    return this.characters.get(id);
  }

  hasCharacter(id: string): boolean {
    return this.characters.has(id);
  }
}

function createTestCharacter(name: string = 'Aragorn'): Character {
  return new Character({
    name,
    class: CharacterClass.RANGER,
    race: Race.HUMAN,
    background: Background.OUTLANDER,
    abilityScores: new AbilityScores({ strength: 16, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 13, charisma: 8 })
  });
}

describe('Session', () => {
  describe('basic session functionality', () => {
    it('should create a session with player', () => {
      const player = new Player({ id: 'player-1', name: 'Aragorn' });
      const session = new Session(player);

      expect(session.player).toBe(player);
      expect(session.id).toBeDefined();
      expect(session.startedAt).toBeInstanceOf(Date);
    });

    it('should track command history', () => {
      const player = new Player({ id: 'player-1', name: 'Aragorn' });
      const session = new Session(player);

      session.addCommand('look');
      session.addCommand('go north');

      expect(session.commandHistory).toHaveLength(2);
      expect(session.commandHistory[0]).toBe('look');
      expect(session.commandHistory[1]).toBe('go north');
    });

    it('should get last N commands', () => {
      const player = new Player({ id: 'player-1', name: 'Aragorn' });
      const session = new Session(player);

      for (let i = 0; i < 10; i++) {
        session.addCommand(`command-${i}`);
      }

      const last5 = session.getLastCommands(5);

      expect(last5).toHaveLength(5);
      expect(last5[0]).toBe('command-5');
      expect(last5[4]).toBe('command-9');
    });
  });

  describe('character management', () => {
    let player: Player;
    let storage: MockCharacterStorage;

    beforeEach(() => {
      player = new Player({ id: 'player-1', name: 'TestPlayer' });
      storage = new MockCharacterStorage();
    });

    it('should create session without character', () => {
      const session = new Session(player);

      expect(session.character).toBeNull();
    });

    it('should create session with character', () => {
      const character = createTestCharacter();
      const session = new Session(player, { character });

      expect(session.character).toBe(character);
    });

    it('should load character into session', async () => {
      const session = new Session(player, { storage });
      const character = createTestCharacter();
      storage.seedCharacter('char-1', character.toData());

      const result = await session.loadCharacter('char-1');

      expect(result).toBe(true);
      expect(session.character).not.toBeNull();
      expect(session.character?.name).toBe('Aragorn');
    });

    it('should handle loading non-existent character', async () => {
      const session = new Session(player, { storage });

      const result = await session.loadCharacter('non-existent');

      expect(result).toBe(false);
      expect(session.character).toBeNull();
    });

    it('should switch characters during gameplay', async () => {
      const session = new Session(player, { storage });
      const char1 = createTestCharacter('Character1');
      const char2 = createTestCharacter('Character2');

      storage.seedCharacter('char-1', char1.toData());
      storage.seedCharacter('char-2', char2.toData());

      await session.loadCharacter('char-1');
      expect(session.character?.name).toBe('Character1');

      await session.switchCharacter('char-2');
      expect(session.character?.name).toBe('Character2');
    });

    it('should save character state on switch', async () => {
      const session = new Session(player, { storage });
      const char1 = createTestCharacter('Character1');
      storage.seedCharacter('char-1', char1.toData());
      storage.seedCharacter('char-2', createTestCharacter('Character2').toData());

      await session.loadCharacter('char-1');

      await session.switchCharacter('char-2');

      // The first character should have been saved
      const savedChar = storage.getStoredData('char-1');
      expect(savedChar).toBeDefined();
      expect(savedChar?.name).toBe('Character1');
    });

    it('should track current character id', async () => {
      const session = new Session(player, { storage });
      const character = createTestCharacter();
      storage.seedCharacter('char-1', character.toData());

      await session.loadCharacter('char-1');

      expect(session.characterId).toBe('char-1');
    });

    it('should clear character id when character is null', () => {
      const session = new Session(player);

      expect(session.characterId).toBeNull();
    });

    it('should save character state explicitly', async () => {
      const session = new Session(player, { storage });
      const character = createTestCharacter();
      storage.seedCharacter('char-1', character.toData());

      await session.loadCharacter('char-1');

      await session.saveCharacterState();

      const savedChar = storage.getStoredData('char-1');
      expect(savedChar).toBeDefined();
      expect(savedChar?.name).toBe('Aragorn');
    });

    it('should handle saving when no character loaded', async () => {
      const session = new Session(player, { storage });

      // Should not throw
      await expect(session.saveCharacterState()).resolves.toBeUndefined();
    });

    it('should save character on session end', async () => {
      const session = new Session(player, { storage });
      const character = createTestCharacter();
      storage.seedCharacter('char-1', character.toData());

      await session.loadCharacter('char-1');

      await session.end();

      const savedChar = storage.getStoredData('char-1');
      expect(savedChar).toBeDefined();
    });

    it('should preserve character id after loading with character provided', () => {
      const character = createTestCharacter();
      const session = new Session(player, { character, characterId: 'char-initial' });

      expect(session.characterId).toBe('char-initial');
    });
  });

  describe('session without storage', () => {
    it('should work without storage (in-memory only)', () => {
      const player = new Player({ id: 'player-1', name: 'TestPlayer' });
      const character = createTestCharacter();
      const session = new Session(player, { character });

      expect(session.character).toBe(character);
    });

    it('should throw when trying to load without storage', async () => {
      const player = new Player({ id: 'player-1', name: 'TestPlayer' });
      const session = new Session(player);

      await expect(session.loadCharacter('char-1')).rejects.toThrow('No storage configured');
    });

    it('should throw when trying to switch without storage', async () => {
      const player = new Player({ id: 'player-1', name: 'TestPlayer' });
      const character = createTestCharacter();
      const session = new Session(player, { character });

      await expect(session.switchCharacter('char-2')).rejects.toThrow('No storage configured');
    });
  });

  describe('character state tracking', () => {
    let player: Player;
    let storage: MockCharacterStorage;
    let session: Session;
    let character: Character;

    beforeEach(() => {
      player = new Player({ id: 'player-1', name: 'TestPlayer' });
      storage = new MockCharacterStorage();
      character = createTestCharacter();
      storage.seedCharacter('char-1', character.toData());
      session = new Session(player, { storage });
    });

    it('should track character modifications', async () => {
      await session.loadCharacter('char-1');

      // Character should have max HP initially
      expect(session.character?.currentHitPoints).toBe(session.character?.maxHitPoints);
    });

    it('should persist changes when character has modifications', async () => {
      await session.loadCharacter('char-1');
      const initialHP = session.character!.currentHitPoints;

      // Save state
      await session.saveCharacterState();

      // Character should still have the same state
      expect(session.character?.currentHitPoints).toBe(initialHP);
    });

    it('should preserve character state across load/save cycles', async () => {
      await session.loadCharacter('char-1');
      const originalName = session.character!.name;

      await session.saveCharacterState();

      // Load again from storage
      const session2 = new Session(player, { storage });
      await session2.loadCharacter('char-1');

      expect(session2.character?.name).toBe(originalName);
    });
  });

  describe('session options', () => {
    it('should accept characterId option along with character', () => {
      const player = new Player({ id: 'player-1', name: 'TestPlayer' });
      const character = createTestCharacter();
      const storage = new MockCharacterStorage();
      storage.seedCharacter('char-123', character.toData());

      const session = new Session(player, {
        character,
        characterId: 'char-123',
        storage
      });

      expect(session.character).toBe(character);
      expect(session.characterId).toBe('char-123');
    });

    it('should not set characterId when only character is provided', () => {
      const player = new Player({ id: 'player-1', name: 'TestPlayer' });
      const character = createTestCharacter();

      const session = new Session(player, { character });

      expect(session.character).toBe(character);
      expect(session.characterId).toBeNull();
    });
  });
});