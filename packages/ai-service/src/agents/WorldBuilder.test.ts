/**
 * Tests for WorldBuilder
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WorldBuilder, type WorldContext, type RegionData, type LocationData, type EncounterData, type DungeonData, type DungeonOptions } from './WorldBuilder';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('WorldBuilder', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let worldBuilder: WorldBuilder;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder();
    worldBuilder = new WorldBuilder(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    worldBuilder.clearWorldState();
  });

  // Helper to create mock generate response
  const mockGenerateResponse = (response: object | string) => {
    const responseText = typeof response === 'string' ? response : JSON.stringify(response);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          model: 'llama3',
          created_at: '2024-01-15T10:00:00Z',
          response: responseText,
          done: true,
          context: [],
        }),
    });
  };

  describe('constructor', () => {
    it('should create WorldBuilder with client and builder', () => {
      const wb = new WorldBuilder(client, builder);
      expect(wb).toBeInstanceOf(WorldBuilder);
      expect(wb.listRegions()).toEqual([]);
    });

    it('should accept custom model name', () => {
      const wb = new WorldBuilder(client, builder, 'mistral');
      expect(wb).toBeInstanceOf(WorldBuilder);
    });

    it('should register templates with the builder', () => {
      // The constructor should add templates
      expect(builder.hasTemplate('world-region')).toBe(true);
      expect(builder.hasTemplate('world-location')).toBe(true);
      expect(builder.hasTemplate('world-encounter')).toBe(true);
      expect(builder.hasTemplate('world-dungeon')).toBe(true);
    });
  });

  describe('generateRegion()', () => {
    it('should return region data', async () => {
      const mockRegion = {
        name: 'Sunfire Valley',
        description: 'A sunlit valley known for its golden meadows.',
        locations: ['Village of Dawn', 'Sun Temple', 'Golden Fields'],
        encounters: ['Wild Horses', 'Bandit Camp'],
        npcs: ['Elder Sol', 'Priestess Mira'],
        connections: ['Moon Peak'],
      };

      mockGenerateResponse(mockRegion);

      const context: WorldContext = {
        theme: 'fantasy',
        tone: 'heroic',
        level: 5,
      };

      const result = await worldBuilder.generateRegion(context);

      expect(result.name).toBe('Sunfire Valley');
      expect(result.description).toBe('A sunlit valley known for its golden meadows.');
      expect(result.locations).toContain('Village of Dawn');
      expect(result.encounters).toContain('Bandit Camp');
      expect(result.npcs).toContain('Elder Sol');
      expect(result.connections).toContain('Moon Peak');
    });

    it('should store generated region in world state', async () => {
      const mockRegion = {
        name: 'Test Region',
        description: 'A test region.',
        locations: ['Location A'],
        encounters: ['Encounter A'],
        npcs: ['NPC A'],
        connections: [],
      };

      mockGenerateResponse(mockRegion);

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(worldBuilder.hasRegion('Test Region')).toBe(true);
      expect(worldBuilder.listRegions()).toContain('Test Region');
    });

    it('should use default tone when not specified', async () => {
      const mockRegion = {
        name: 'Default Region',
        description: 'A region with default tone.',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      };

      mockGenerateResponse(mockRegion);

      const result = await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/generate',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should include existing regions in prompt', async () => {
      // First, add an existing region
      mockGenerateResponse({
        name: 'First Region',
        description: 'First region.',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      // Now generate another region
      mockGenerateResponse({
        name: 'Second Region',
        description: 'Second region.',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      // Verify the call was made
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should return default region on parse failure', async () => {
      mockGenerateResponse('Invalid response without JSON');

      const result = await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(result.name).toBe('The Unknown Lands');
      expect(result.description).toContain('mysterious');
    });

    it('should handle malformed JSON gracefully', async () => {
      mockGenerateResponse('{ invalid json }');

      const result = await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(result.name).toBe('The Unknown Lands');
    });
  });

  describe('generateLocation()', () => {
    beforeEach(async () => {
      // Set up a region first
      mockGenerateResponse({
        name: 'Test Region',
        description: 'A test region.',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });
    });

    it('should return location data', async () => {
      const mockLocation = {
        name: 'Dark Tower',
        type: 'dungeon',
        description: 'A towering structure of dark stone.',
        pointsOfInterest: ['Entrance Hall', 'Library', 'Tower Top'],
        npcs: ['Tower Guardian', 'Dark Mage'],
      };

      mockGenerateResponse(mockLocation);

      const result = await worldBuilder.generateLocation('Test Region', 'dungeon');

      expect(result.name).toBe('Dark Tower');
      expect(result.type).toBe('dungeon');
      expect(result.description).toBe('A towering structure of dark stone.');
      expect(result.pointsOfInterest).toContain('Entrance Hall');
      expect(result.npcs).toContain('Dark Mage');
    });

    it('should throw error for non-existent region', async () => {
      await expect(
        worldBuilder.generateLocation('Non-existent Region', 'town')
      ).rejects.toThrow('Region "Non-existent Region" not found');
    });

    it('should default to town type when not specified', async () => {
      const mockLocation = {
        name: 'Small Village',
        type: 'town',
        description: 'A peaceful village.',
        pointsOfInterest: ['Well', 'Inn'],
        npcs: ['Villager'],
      };

      mockGenerateResponse(mockLocation);

      const result = await worldBuilder.generateLocation('Test Region');

      expect(result.type).toBe('town');
    });

    it('should accept custom options', async () => {
      const mockLocation = {
        name: 'Cursed Ruins',
        type: 'landmark',
        description: 'Ancient ruins shrouded in darkness.',
        pointsOfInterest: ['Altar', 'Collapsed Tower'],
        npcs: ['Ghost'],
      };

      mockGenerateResponse(mockLocation);

      const result = await worldBuilder.generateLocation('Test Region', 'landmark', {
        theme: 'horror',
        tone: 'dark',
        level: 7,
      });

      expect(result.name).toBe('Cursed Ruins');
      expect(result.type).toBe('landmark');
    });

    it('should return default location on parse failure', async () => {
      mockGenerateResponse('No JSON here');

      const result = await worldBuilder.generateLocation('Test Region', 'wilderness');

      expect(result.type).toBe('wilderness');
      expect(result.name).toContain('Wilderness');
    });
  });

  describe('generateEncounter()', () => {
    it('should return encounter data', async () => {
      const mockEncounter = {
        name: 'Goblin Raid',
        description: 'A group of goblins attacks from ambush positions.',
        creatures: ['Goblin Warrior (x3)', 'Goblin Archer (x2)', 'Goblin Boss'],
        difficulty: 'medium',
        rewards: ['Shortsword', 'Gold pouch (15gp)'],
      };

      mockGenerateResponse(mockEncounter);

      const result = await worldBuilder.generateEncounter(3, 'forest');

      expect(result.name).toBe('Goblin Raid');
      expect(result.description).toContain('goblin');
      expect(result.creatures).toHaveLength(3);
      expect(result.difficulty).toBe('medium');
      expect(result.rewards).toHaveLength(2);
    });

    it('should use default theme and tone when not specified', async () => {
      const mockEncounter = {
        name: 'Test Encounter',
        description: 'A test encounter.',
        creatures: ['Test Creature'],
        difficulty: 'medium',
        rewards: ['Test Reward'],
      };

      mockGenerateResponse(mockEncounter);

      await worldBuilder.generateEncounter(5, 'plains');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/generate',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should accept custom difficulty', async () => {
      const mockEncounter = {
        name: 'Dragon Attack',
        description: 'An ancient dragon descends!',
        creatures: ['Ancient Red Dragon'],
        difficulty: 'deadly',
        rewards: ['Dragon Hoard'],
      };

      mockGenerateResponse(mockEncounter);

      const result = await worldBuilder.generateEncounter(10, 'mountain', {
        difficulty: 'deadly',
      });

      expect(result.difficulty).toBe('deadly');
    });

    it('should return default encounter on parse failure', async () => {
      mockGenerateResponse('No JSON');

      const result = await worldBuilder.generateEncounter(3, 'swamp', {
        difficulty: 'hard',
      });

      expect(result.difficulty).toBe('hard');
      expect(result.name).toBe('Unexpected Challenge');
    });

    it('should validate difficulty values', async () => {
      const mockEncounter = {
        name: 'Test',
        description: 'Test',
        creatures: ['Test'],
        difficulty: 'invalid-difficulty',
        rewards: [],
      };

      mockGenerateResponse(mockEncounter);

      const result = await worldBuilder.generateEncounter(1, 'forest', {
        difficulty: 'easy',
      });

      // Should fall back to provided difficulty
      expect(result.difficulty).toBe('easy');
    });
  });

  describe('generateDungeon()', () => {
    it('should return dungeon data', async () => {
      const mockDungeon = {
        name: 'Shadow Keep',
        type: 'dungeon',
        description: 'A dark fortress filled with undead.',
        pointsOfInterest: ['Entry Hall', 'Armory', 'Throne Room', 'Crypts'],
        npcs: ['Skeleton Guard', 'Lich Lord'],
        roomCount: 4,
        hasBoss: true,
        hasPuzzles: false,
        hasTraps: true,
      };

      mockGenerateResponse(mockDungeon);

      const result = await worldBuilder.generateDungeon(5);

      expect(result.name).toBe('Shadow Keep');
      expect(result.type).toBe('dungeon');
      expect(result.description).toContain('dark');
      expect(result.roomCount).toBe(4);
      expect(result.hasBoss).toBe(true);
      expect(result.hasTraps).toBe(true);
    });

    it('should accept dungeon options', async () => {
      const mockDungeon = {
        name: 'Puzzle Dungeon',
        type: 'dungeon',
        description: 'A dungeon of puzzles.',
        pointsOfInterest: ['Room 1', 'Room 2', 'Room 3'],
        npcs: ['Guardian'],
        roomCount: 3,
        hasBoss: false,
        hasPuzzles: true,
        hasTraps: false,
      };

      mockGenerateResponse(mockDungeon);

      const result = await worldBuilder.generateDungeon(5, {
        dungeonOptions: {
          roomCount: 3,
          hasBoss: false,
          hasPuzzles: true,
          hasTraps: false,
        },
      });

      expect(result.roomCount).toBe(3);
      expect(result.hasPuzzles).toBe(true);
    });

    it('should use default dungeon options', async () => {
      const mockDungeon = {
        name: 'Default Dungeon',
        type: 'dungeon',
        description: 'A default dungeon.',
        pointsOfInterest: ['Room'],
        npcs: [],
        roomCount: 6,
        hasBoss: true,
        hasPuzzles: false,
        hasTraps: true,
      };

      mockGenerateResponse(mockDungeon);

      const result = await worldBuilder.generateDungeon(1);

      expect(result.roomCount).toBe(6);
      expect(result.hasBoss).toBe(true);
    });

    it('should return default dungeon on parse failure', async () => {
      mockGenerateResponse('Invalid');

      const result = await worldBuilder.generateDungeon(5, {
        dungeonOptions: {
          roomCount: 8,
          hasBoss: true,
          hasPuzzles: true,
          hasTraps: false,
        },
      });

      expect(result.name).toBe('The Forgotten Depths');
      expect(result.roomCount).toBe(8);
      expect(result.hasPuzzles).toBe(true);
    });
  });

  describe('getRegion()', () => {
    it('should retrieve stored region', async () => {
      mockGenerateResponse({
        name: 'Stored Region',
        description: 'A stored region.',
        locations: ['A', 'B'],
        encounters: ['E1'],
        npcs: ['N1'],
        connections: ['C1'],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      const region = worldBuilder.getRegion('Stored Region');

      expect(region).toBeDefined();
      expect(region?.name).toBe('Stored Region');
    });

    it('should return undefined for non-existent region', () => {
      const region = worldBuilder.getRegion('Non-existent');
      expect(region).toBeUndefined();
    });
  });

  describe('listRegions()', () => {
    it('should return empty array when no regions', () => {
      expect(worldBuilder.listRegions()).toEqual([]);
    });

    it('should return all region names', async () => {
      mockGenerateResponse({
        name: 'Region A',
        description: 'Region A',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      mockGenerateResponse({
        name: 'Region B',
        description: 'Region B',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      const regions = worldBuilder.listRegions();

      expect(regions).toContain('Region A');
      expect(regions).toContain('Region B');
      expect(regions.length).toBe(2);
    });
  });

  describe('hasRegion()', () => {
    it('should return true for existing region', async () => {
      mockGenerateResponse({
        name: 'Existing Region',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(worldBuilder.hasRegion('Existing Region')).toBe(true);
    });

    it('should return false for non-existent region', () => {
      expect(worldBuilder.hasRegion('Non-existent')).toBe(false);
    });
  });

  describe('removeRegion()', () => {
    it('should remove existing region and return true', async () => {
      mockGenerateResponse({
        name: 'To Remove',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(worldBuilder.hasRegion('To Remove')).toBe(true);

      const result = worldBuilder.removeRegion('To Remove');

      expect(result).toBe(true);
      expect(worldBuilder.hasRegion('To Remove')).toBe(false);
    });

    it('should return false when removing non-existent region', () => {
      const result = worldBuilder.removeRegion('Non-existent');
      expect(result).toBe(false);
    });
  });

  describe('clearWorldState()', () => {
    it('should clear all stored regions', async () => {
      mockGenerateResponse({
        name: 'Region 1',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      mockGenerateResponse({
        name: 'Region 2',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(worldBuilder.listRegions().length).toBe(2);

      worldBuilder.clearWorldState();

      expect(worldBuilder.listRegions().length).toBe(0);
    });
  });

  describe('getWorldSize()', () => {
    it('should return 0 when empty', () => {
      expect(worldBuilder.getWorldSize()).toBe(0);
    });

    it('should return correct count', async () => {
      mockGenerateResponse({
        name: 'Region 1',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(worldBuilder.getWorldSize()).toBe(1);

      mockGenerateResponse({
        name: 'Region 2',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      expect(worldBuilder.getWorldSize()).toBe(2);
    });
  });

  describe('world state maintenance', () => {
    it('should maintain world state across multiple region generations', async () => {
      // Generate first region
      mockGenerateResponse({
        name: 'First Region',
        description: 'The first region.',
        locations: ['L1'],
        encounters: ['E1'],
        npcs: ['N1'],
        connections: [],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      // Generate second region
      mockGenerateResponse({
        name: 'Second Region',
        description: 'The second region.',
        locations: ['L2'],
        encounters: ['E2'],
        npcs: ['N2'],
        connections: ['First Region'],
      });

      await worldBuilder.generateRegion({ theme: 'fantasy' });

      // Both regions should be stored
      expect(worldBuilder.hasRegion('First Region')).toBe(true);
      expect(worldBuilder.hasRegion('Second Region')).toBe(true);
      expect(worldBuilder.getWorldSize()).toBe(2);

      // First region should still be accessible
      const firstRegion = worldBuilder.getRegion('First Region');
      expect(firstRegion?.description).toBe('The first region.');
    });
  });

  describe('error handling', () => {
    it('should handle API errors gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      await expect(
        worldBuilder.generateRegion({ theme: 'fantasy' })
      ).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(
        worldBuilder.generateEncounter(1, 'forest')
      ).rejects.toThrow();
    });
  });

  describe('theme variations', () => {
    it('should handle horror theme', async () => {
      mockGenerateResponse({
        name: 'Cursed Swamp',
        description: 'A fog-shrouded swamp where the dead walk.',
        locations: ['Abandoned Village', 'Witchs Hut'],
        encounters: ['Zombies', 'Bog Mummy'],
        npcs: ['The Witch', 'Lost Soul'],
        connections: [],
      });

      const result = await worldBuilder.generateRegion({
        theme: 'horror',
        tone: 'dark',
        level: 5,
      });

      expect(result.name).toBe('Cursed Swamp');
    });

    it('should handle sci-fi theme', async () => {
      mockGenerateResponse({
        name: 'Space Station Omega',
        description: 'An orbital station on the frontier of known space.',
        locations: ['Command Deck', 'Engineering', 'Medical Bay'],
        encounters: ['Rogue AI', 'Space Pirates'],
        npcs: ['Station Commander', 'Dr. Vex'],
        connections: ['Planet Alpha'],
      });

      const result = await worldBuilder.generateRegion({
        theme: 'sci-fi',
        tone: 'heroic',
      });

      expect(result.name).toBe('Space Station Omega');
    });

    it('should handle post-apocalyptic theme', async () => {
      mockGenerateResponse({
        name: 'The Wastes',
        description: 'A barren wasteland where scavengers rule.',
        locations: ['Ruin Town', 'Military Bunker', 'Radioactive Crater'],
        encounters: ['Raiders', 'Mutant Beast'],
        npcs: ['Warlord Zax', 'Old Survivor'],
        connections: [],
      });

      const result = await worldBuilder.generateRegion({
        theme: 'post-apocalyptic',
        tone: 'dark',
      });

      expect(result.name).toBe('The Wastes');
    });
  });
});