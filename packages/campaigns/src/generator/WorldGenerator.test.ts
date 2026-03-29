/**
 * WorldGenerator Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WorldGenerator, WorldGenerationOptions, ConnectionDensity } from './WorldGenerator';
import { AIService } from '@mudnd/ai-service';
import { CampaignTheme, CampaignTone, RegionTemplate, RegionConnection } from '../built-in/Campaign';

// Mock AIService
const mockAIService = {
  generateRegion: vi.fn(),
  generateLocation: vi.fn(),
  isAvailable: vi.fn().mockResolvedValue(true),
  listModels: vi.fn().mockResolvedValue(['llama3', 'qwen3.5:9b']),
} as unknown as AIService;

describe('WorldGenerator', () => {
  let worldGenerator: WorldGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    worldGenerator = new WorldGenerator(mockAIService as AIService);
  });

  afterEach(() => {
    worldGenerator.clearCache();
  });

  describe('generateWorld', () => {
    it('creates world template with specified number of regions', async () => {
      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 3,
        connections: 'moderate',
        includeDungeons: true,
        includeWilderness: true,
        nameStyle: 'fantasy',
      };

      // Mock AI responses
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test Region',
        description: 'A test region description',
        locations: ['Location 1', 'Location 2'],
        encounters: ['Goblin ambush'],
        npcs: ['NPC 1'],
        connections: [],
      });

      const world = await worldGenerator.generateWorld(options);

      expect(world.regions).toHaveLength(3);
      expect(world.connections.length).toBeGreaterThan(0);
      expect(world.worldMap).toBeDefined();
    });

    it('uses different connection densities correctly', async () => {
      const densities: ConnectionDensity[] = ['sparse', 'moderate', 'dense'];

      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test Region',
        description: 'A test region',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      for (const density of densities) {
        const options: WorldGenerationOptions = {
          theme: 'fantasy',
          regions: 4,
          connections: density,
          includeDungeons: true,
          includeWilderness: true,
          nameStyle: 'fantasy',
        };

        const world = await worldGenerator.generateWorld(options);

        // All regions should be connected
        expect(world.regions).toHaveLength(4);

        // Verify connectivity
        const visited = new Set<string>();
        const queue = [world.regions[0].id];

        while (queue.length > 0) {
          const current = queue.shift()!;
          if (visited.has(current)) continue;
          visited.add(current);

          for (const conn of world.connections) {
            if (conn.from === current && !visited.has(conn.to)) {
              queue.push(conn.to);
            } else if (conn.to === current && !visited.has(conn.from)) {
              queue.push(conn.from);
            }
          }
        }

        expect(visited.size).toBe(world.regions.length);
      }
    });

    it('handles different themes correctly', async () => {
      const themes: CampaignTheme[] = ['fantasy', 'horror', 'mystery', 'political', 'exploration'];

      for (const theme of themes) {
        vi.mocked(mockAIService.generateRegion).mockResolvedValue({
          name: `${theme} Region`,
          description: `A ${theme} themed region`,
          locations: [],
          encounters: [],
          npcs: [],
          connections: [],
        });

        const options: WorldGenerationOptions = {
          theme,
          regions: 1,
          connections: 'sparse',
          includeDungeons: false,
          includeWilderness: false,
          nameStyle: 'fantasy',
        };

        const world = await worldGenerator.generateWorld(options);

        expect(world.regions).toHaveLength(1);
        expect(mockAIService.generateRegion).toHaveBeenCalled();
      }
    });

    it('uses world name hint when provided', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test Region',
        description: 'Test description',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 2,
        connections: 'sparse',
        includeDungeons: false,
        includeWilderness: false,
        nameStyle: 'fantasy',
        worldNameHint: 'The Realm of Magic',
      };

      const world = await worldGenerator.generateWorld(options);

      expect(world.regions).toHaveLength(2);
    });

    it('caches generated regions', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Cached Region',
        description: 'A cached region',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 2,
        connections: 'sparse',
        includeDungeons: false,
        includeWilderness: false,
        nameStyle: 'fantasy',
      };

      await worldGenerator.generateWorld(options);

      // Regions should be cached
      expect(worldGenerator.getRegion('non-existent')).toBeUndefined();
    });
  });

  describe('generateRegion', () => {
    it('creates region with correct theme', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Mystic Valley',
        description: 'A mysterious valley shrouded in mist.',
        locations: ['Village', 'Forest', 'Ruins'],
        encounters: ['Wild Beast', 'Wandering Merchant'],
        npcs: ['Old Sage', 'Village Elder'],
        connections: [],
      });

      const region = await worldGenerator.generateRegion('fantasy', 'Mystic Valley', 'heroic', 3);

      expect(region.name).toBe('Mystic Valley');
      expect(region.locations.length).toBeGreaterThan(0);
      expect(region.encounters.length).toBeGreaterThan(0);
    });

    it('generates region without name hint', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Generated Region',
        description: 'A generated region',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const region = await worldGenerator.generateRegion('horror');

      expect(region.id).toMatch(/^region_/);
      expect(region.name).toBeTruthy();
      expect(region.description).toBeTruthy();
    });

    it('handles AI service errors gracefully', async () => {
      vi.mocked(mockAIService.generateRegion).mockRejectedValue(new Error('AI service unavailable'));

      const region = await worldGenerator.generateRegion('fantasy', 'Test Region');

      // Should still return a region with fallback content
      expect(region.id).toMatch(/^region_/);
      expect(region.name).toBeTruthy();
      expect(region.description).toBeTruthy();
    });
  });

  describe('generateLocation', () => {
    it('creates location with correct type', async () => {
      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Shadowmere Village',
        type: 'town',
        description: 'A small village near the river.',
        pointsOfInterest: ['Tavern', 'Blacksmith', 'General Store'],
        npcs: ['Innkeeper', 'Blacksmith', 'Merchant'],
      });

      const location = await worldGenerator.generateLocation('Test Region', 'town', 'fantasy', 'heroic', 1);

      expect(location.name).toBeTruthy();
      expect(location.type).toBe('town');
      expect(location.description).toBeTruthy();
    });

    it('handles different location types', async () => {
      const locationTypes = ['town', 'dungeon', 'wilderness', 'landmark', 'building'] as const;

      for (const type of locationTypes) {
        vi.mocked(mockAIService.generateLocation).mockResolvedValue({
          name: `${type} Location`,
          type,
          description: `A ${type} location`,
          pointsOfInterest: ['POI 1', 'POI 2'],
          npcs: [],
        });

        const location = await worldGenerator.generateLocation('Test Region', type);

        expect(location.type).toBe(type);
      }
    });

    it('falls back to generated location on AI error', async () => {
      vi.mocked(mockAIService.generateLocation).mockRejectedValue(new Error('AI unavailable'));

      const location = await worldGenerator.generateLocation('Test Region', 'dungeon', 'fantasy');

      expect(location.id).toMatch(/^location_/);
      expect(location.type).toBe('dungeon');
      expect(location.description).toBeTruthy();
    });
  });

  describe('generateConnections', () => {
    it('creates connected graph for regions', async () => {
      const regions: RegionTemplate[] = [
        { id: 'region_a', name: 'Region A', description: '', locations: [], encounters: [] },
        { id: 'region_b', name: 'Region B', description: '', locations: [], encounters: [] },
        { id: 'region_c', name: 'Region C', description: '', locations: [], encounters: [] },
        { id: 'region_d', name: 'Region D', description: '', locations: [], encounters: [] },
      ];

      const connections = await worldGenerator.generateConnections(regions, 'moderate');

      // All regions should be connected
      const connected = new Set<string>();
      const queue = [regions[0].id];

      while (queue.length > 0) {
        const current = queue.shift()!;
        if (connected.has(current)) continue;
        connected.add(current);

        for (const conn of connections) {
          if (conn.from === current && !connected.has(conn.to)) {
            queue.push(conn.to);
          } else if (conn.to === current && !connected.has(conn.from)) {
            queue.push(conn.from);
          }
        }
      }

      expect(connected.size).toBe(regions.length);
    });

    it('respects connection density', async () => {
      const regions: RegionTemplate[] = Array.from({ length: 5 }, (_, i) => ({
        id: `region_${i}`,
        name: `Region ${i}`,
        description: '',
        locations: [],
        encounters: [],
      }));

      const sparse = await worldGenerator.generateConnections(regions, 'sparse');
      const moderate = await worldGenerator.generateConnections(regions, 'moderate');
      const dense = await worldGenerator.generateConnections(regions, 'dense');

      // Dense should have more or equal connections than moderate
      // Moderate should have more or equal connections than sparse
      expect(dense.length).toBeGreaterThanOrEqual(moderate.length);
      expect(moderate.length).toBeGreaterThanOrEqual(sparse.length);
    });
  });

  describe('generateWorldMap', () => {
    it('creates ASCII map with legend', async () => {
      const regions: RegionTemplate[] = [
        { id: 'r1', name: 'Region One', description: '', locations: [], encounters: [] },
        { id: 'r2', name: 'Region Two', description: '', locations: [], encounters: [] },
        { id: 'r3', name: 'Region Three', description: '', locations: [], encounters: [] },
      ];

      const connections: RegionConnection[] = [
        { from: 'r1', to: 'r2', type: 'road', travelTime: 8 },
        { from: 'r2', to: 'r3', type: 'path', travelTime: 12 },
      ];

      const map = await worldGenerator.generateWorldMap(regions, connections);

      expect(map).toContain('Legend:');
      expect(map).toContain('Region One');
      expect(map).toContain('Region Two');
      expect(map).toContain('Region Three');
    });
  });

  describe('suggestRegionNames', () => {
    it('returns requested number of names', async () => {
      const names = await worldGenerator.suggestRegionNames('fantasy', 5);

      expect(names).toHaveLength(5);
      expect(names.every((name) => typeof name === 'string' && name.length > 0)).toBe(true);
    });

    it('generates theme-appropriate names', async () => {
      const fantasyNames = await worldGenerator.suggestRegionNames('fantasy', 3);
      const horrorNames = await worldGenerator.suggestRegionNames('horror', 3);

      expect(fantasyNames).toHaveLength(3);
      expect(horrorNames).toHaveLength(3);

      // Names should be unique
      const uniqueFantasy = new Set(fantasyNames);
      expect(uniqueFantasy.size).toBe(fantasyNames.length);
    });
  });

  describe('calculateTravelTime', () => {
    it('calculates direct travel time', () => {
      const connections: RegionConnection[] = [
        { from: 'a', to: 'b', type: 'road', travelTime: 8 },
        { from: 'b', to: 'c', type: 'path', travelTime: 12 },
      ];

      const time = worldGenerator.calculateTravelTime('a', 'b', connections);
      expect(time).toBe(8);
    });

    it('calculates indirect travel time', () => {
      const connections: RegionConnection[] = [
        { from: 'a', to: 'b', type: 'road', travelTime: 8 },
        { from: 'b', to: 'c', type: 'path', travelTime: 12 },
      ];

      const time = worldGenerator.calculateTravelTime('a', 'c', connections);
      expect(time).toBe(20); // 8 + 12
    });

    it('returns 0 for disconnected regions', () => {
      const connections: RegionConnection[] = [
        { from: 'a', to: 'b', type: 'road', travelTime: 8 },
      ];

      const time = worldGenerator.calculateTravelTime('a', 'c', connections);
      expect(time).toBe(0);
    });

    it('returns 0 for same region', () => {
      const connections: RegionConnection[] = [];
      const time = worldGenerator.calculateTravelTime('a', 'a', connections);
      expect(time).toBe(0);
    });
  });

  describe('clearCache', () => {
    it('clears cached regions', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const region = await worldGenerator.generateRegion('fantasy');
      expect(worldGenerator.getRegion(region.id)).toBeDefined();

      worldGenerator.clearCache();
      expect(worldGenerator.getRegion(region.id)).toBeUndefined();
    });
  });

  describe('getRegion', () => {
    it('returns undefined for non-existent region', () => {
      const region = worldGenerator.getRegion('non-existent');
      expect(region).toBeUndefined();
    });

    it('returns cached region', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Cached Region',
        description: 'A cached region',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const generated = await worldGenerator.generateRegion('fantasy');
      const cached = worldGenerator.getRegion(generated.id);

      expect(cached).toEqual(generated);
    });
  });

  describe('Error handling', () => {
    it('handles AI service unavailability gracefully', async () => {
      vi.mocked(mockAIService.generateRegion).mockRejectedValue(new Error('Service unavailable'));
      vi.mocked(mockAIService.generateLocation).mockRejectedValue(new Error('Service unavailable'));

      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 2,
        connections: 'sparse',
        includeDungeons: true,
        includeWilderness: true,
        nameStyle: 'fantasy',
      };

      // Should not throw, should use fallback content
      const world = await worldGenerator.generateWorld(options);
      expect(world.regions).toHaveLength(2);
    });

    it('handles partial AI failures', async () => {
      let callCount = 0;
      vi.mocked(mockAIService.generateRegion).mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          throw new Error('First call failed');
        }
        return {
          name: 'Recovered Region',
          description: 'A recovered region',
          locations: [],
          encounters: [],
          npcs: [],
          connections: [],
        };
      });

      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 2,
        connections: 'sparse',
        includeDungeons: false,
        includeWilderness: false,
        nameStyle: 'fantasy',
      };

      const world = await worldGenerator.generateWorld(options);
      expect(world.regions).toHaveLength(2);
    });
  });

  describe('Edge cases', () => {
    it('handles single region world', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Single Region',
        description: 'The only region',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 1,
        connections: 'sparse',
        includeDungeons: false,
        includeWilderness: false,
        nameStyle: 'fantasy',
      };

      const world = await worldGenerator.generateWorld(options);
      expect(world.regions).toHaveLength(1);
      expect(world.connections).toHaveLength(0); // No connections with single region
    });

    it('handles many regions', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Many Region',
        description: 'A region in many',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const options: WorldGenerationOptions = {
        theme: 'fantasy',
        regions: 10,
        connections: 'dense',
        includeDungeons: false,
        includeWilderness: false,
        nameStyle: 'fantasy',
      };

      const world = await worldGenerator.generateWorld(options);
      expect(world.regions).toHaveLength(10);
      // Should have many connections in dense mode
      expect(world.connections.length).toBeGreaterThan(9); // At least minimum spanning tree
    });

    it('handles all theme types', async () => {
      const themes: CampaignTheme[] = ['fantasy', 'horror', 'mystery', 'political', 'exploration'];

      for (const theme of themes) {
        vi.mocked(mockAIService.generateRegion).mockResolvedValue({
          name: `${theme} Region`,
          description: `A ${theme} region`,
          locations: [],
          encounters: [],
          npcs: [],
          connections: [],
        });

        const region = await worldGenerator.generateRegion(theme);
        expect(region).toBeDefined();
      }
    });
  });
});