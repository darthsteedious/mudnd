/**
 * CampaignGenerator Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CampaignGenerator, CampaignGenerationOptions } from './CampaignGenerator';
import { AIService } from '@mudnd/ai-service';

// Mock AIService
const mockAIService = {
  generateRegion: vi.fn(),
  generateQuest: vi.fn(),
  generateNPCDialogue: vi.fn(),
  generateLocation: vi.fn(),
  isAvailable: vi.fn().mockResolvedValue(true),
} as unknown as AIService;

describe('CampaignGenerator', () => {
  let generator: CampaignGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    generator = new CampaignGenerator(mockAIService as AIService);
  });

  describe('constructor', () => {
    it('should create a CampaignGenerator instance', () => {
      expect(generator).toBeInstanceOf(CampaignGenerator);
    });
  });

  describe('generateFromPrompt', () => {
    it('should generate a complete campaign from description', async () => {
      const options: CampaignGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'mountainous kingdom',
      };

      // Mock AI responses
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Stormpeak Mountains',
        description: 'A rugged mountain range with ancient ruins.',
        locations: ['Peak Village', 'Crystal Cave', 'Dragon Roost'],
        encounters: ['Mountain Troll', 'Harpy Patrol'],
        npcs: ['Elder Thane', 'Mountain Guide'],
        connections: ['Northern Plains'],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest_1',
        title: 'The Awakening',
        description: 'Stop the ancient dragon from awakening.',
        objectives: [
          { id: 'obj1', description: 'Find the ancient temple', type: 'explore', target: 'temple', quantity: 1, optional: false },
          { id: 'obj2', description: 'Retrieve the sealing artifact', type: 'fetch', target: 'artifact', quantity: 1, optional: false },
          { id: 'obj3', description: 'Defeat the guardian', type: 'kill', target: 'guardian', quantity: 1, optional: false },
        ],
        rewards: { xp: 500, gold: 100 },
        giver: 'Elder Thane',
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue(
        'Greetings, adventurer! I am here to help you on your quest.'
      );

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Peak Village',
        type: 'town',
        description: 'A small village at the base of the mountains.',
        pointsOfInterest: ['Village Square', 'General Store', 'Inn'],
        npcs: ['Innkeeper', 'Merchant', 'Blacksmith'],
      });

      const result = await generator.generateFromPrompt(
        'A dark fantasy campaign where players must stop an ancient dragon from awakening',
        options
      );

      expect(result).toBeDefined();
      expect(result.campaign).toBeDefined();
      expect(result.generationLog).toBeInstanceOf(Array);
      expect(result.generationLog.length).toBeGreaterThan(0);

      // Verify campaign structure
      expect(result.campaign.tone).toBe('heroic');
      expect(result.campaign.theme).toBe('fantasy');
      expect(result.campaign.worldTemplate).toBeDefined();
      expect(result.campaign.mainQuest).toBeDefined();
      expect(result.campaign.sideQuests).toBeInstanceOf(Array);
      expect(result.campaign.npcs).toBeInstanceOf(Map);
      expect(result.campaign.locations).toBeInstanceOf(Map);
    });

    it('should use provided campaign name', async () => {
      const options: CampaignGenerationOptions = {
        name: 'The Dragon\'s Crown',
        tone: 'dark',
        theme: 'horror',
        setting: 'ancient kingdom',
      };

      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test Region',
        description: 'A test region.',
        locations: ['Location 1'],
        encounters: [],
        npcs: [],
        connections: [],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest_1',
        title: 'Test Quest',
        description: 'A test quest.',
        objectives: [],
        rewards: { xp: 100, gold: 50 },
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue('Hello!');

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Test Location',
        type: 'town',
        description: 'A test location.',
        pointsOfInterest: [],
        npcs: [],
      });

      const result = await generator.generateFromPrompt('Test campaign', options);

      expect(result.campaign.name).toBe('The Dragon\'s Crown');
    });

    it('should handle min and max level options', async () => {
      const options: CampaignGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'test setting',
        minLevel: 5,
        maxLevel: 10,
      };

      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test Region',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest_1',
        title: 'Test',
        description: 'Test',
        objectives: [],
        rewards: { xp: 100, gold: 50 },
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue('Hello');

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Test',
        type: 'town',
        description: 'Test',
        pointsOfInterest: [],
        npcs: [],
      });

      const result = await generator.generateFromPrompt('Test', options);

      expect(result.campaign.minLevel).toBe(5);
      expect(result.campaign.maxLevel).toBe(10);
    });

    it('should handle AI generation errors gracefully', async () => {
      const options: CampaignGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'test setting',
      };

      // Mock AI failures
      vi.mocked(mockAIService.generateRegion).mockRejectedValue(new Error('AI error'));
      vi.mocked(mockAIService.generateQuest).mockRejectedValue(new Error('AI error'));
      vi.mocked(mockAIService.generateNPCDialogue).mockRejectedValue(new Error('AI error'));
      vi.mocked(mockAIService.generateLocation).mockRejectedValue(new Error('AI error'));

      // Should still return a valid campaign with defaults
      const result = await generator.generateFromPrompt('Test campaign', options);

      expect(result.campaign).toBeDefined();
      expect(result.campaign.worldTemplate).toBeDefined();
      expect(result.campaign.mainQuest).toBeDefined();
      expect(result.generationLog.length).toBeGreaterThan(0);
    });
  });

  describe('generateWorld', () => {
    it('should generate a world template', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Mystical Forest',
        description: 'An ancient forest filled with magic.',
        locations: ['Enchanted Grove', 'Fairy Circle', 'Ancient Oak'],
        encounters: ['Forest Spirit', 'Wild Treant'],
        npcs: ['The Hermit', 'Fairy Queen'],
        connections: ['Mountain Pass'],
      });

      const world = await generator.generateWorld('ancient forest', 'fantasy', 'mysterious');

      expect(world).toBeDefined();
      expect(world.regions).toBeInstanceOf(Array);
      expect(world.regions.length).toBeGreaterThan(0);
      expect(world.regions[0].name).toBe('Mystical Forest');
    });

    it('should handle different themes', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test World',
        description: 'Test description',
        locations: ['Location 1'],
        encounters: [],
        npcs: [],
        connections: [],
      });

      const themes: Array<'fantasy' | 'horror' | 'mystery' | 'political' | 'exploration'> = ['fantasy', 'horror', 'mystery', 'political', 'exploration'];

      for (const theme of themes) {
        const world = await generator.generateWorld('test setting', theme, 'heroic');
        expect(world).toBeDefined();
        expect(world.regions).toBeInstanceOf(Array);
      }
    });

    it('should return default world on error', async () => {
      vi.mocked(mockAIService.generateRegion).mockRejectedValue(new Error('AI error'));

      const world = await generator.generateWorld('test setting', 'fantasy', 'heroic');

      expect(world).toBeDefined();
      expect(world.regions).toBeInstanceOf(Array);
      expect(world.regions[0].name).toBe('Starting Region');
    });
  });

  describe('generateMainQuest', () => {
    it('should generate a main quest line', async () => {
      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest_main_1',
        title: 'The Final Confrontation',
        description: 'Face the ultimate evil.',
        objectives: [
          { id: 'obj1', description: 'Gather allies', type: 'talk', target: 'allies', quantity: 1, optional: false },
          { id: 'obj2', description: 'Prepare weapons', type: 'fetch', target: 'weapons', quantity: 3, optional: false },
          { id: 'obj3', description: 'Defeat the boss', type: 'kill', target: 'boss', quantity: 1, optional: false },
        ],
        rewards: { xp: 1000, gold: 500 },
      });

      const quest = await generator.generateMainQuest('Save the kingdom', 'heroic', 1);

      expect(quest).toBeDefined();
      expect(quest.type).toBe('main');
      expect(quest.name).toBe('The Final Confrontation');
      expect(quest.chapters).toBeInstanceOf(Array);
      expect(quest.rewards).toBeDefined();
    });

    it('should return default quest on error', async () => {
      vi.mocked(mockAIService.generateQuest).mockRejectedValue(new Error('AI error'));

      const quest = await generator.generateMainQuest('Test quest', 'dark', 3);

      expect(quest).toBeDefined();
      expect(quest.name).toBe('The Main Quest');
      expect(quest.type).toBe('main');
    });
  });

  describe('generateSideQuests', () => {
    it('should generate multiple side quests', async () => {
      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest_side',
        title: 'Side Quest',
        description: 'A side adventure.',
        objectives: [{ id: 'obj1', description: 'Complete the task', type: 'fetch', target: 'item', quantity: 1, optional: false }],
        rewards: { xp: 50, gold: 25 },
      });

      const mainQuest = {
        id: 'main_quest',
        name: 'Main Quest',
        description: 'The main quest',
        type: 'main' as const,
        chapters: [],
        rewards: { xp: 100, gold: 50, items: [], reputation: [] },
      };

      const sideQuests = await generator.generateSideQuests('Test context', mainQuest, 3, 1);

      expect(sideQuests).toBeInstanceOf(Array);
      expect(sideQuests.length).toBe(3);
      sideQuests.forEach(quest => {
        expect(quest.type).toBe('side');
      });
    });

    it('should return default quests on error', async () => {
      vi.mocked(mockAIService.generateQuest).mockRejectedValue(new Error('AI error'));

      const mainQuest = {
        id: 'main_quest',
        name: 'Main Quest',
        description: 'The main quest',
        type: 'main' as const,
        chapters: [],
        rewards: { xp: 100, gold: 50, items: [], reputation: [] },
      };

      const sideQuests = await generator.generateSideQuests('Test', mainQuest, 2, 1);

      expect(sideQuests).toBeInstanceOf(Array);
      expect(sideQuests.length).toBe(2);
    });
  });

  describe('generateNPCs', () => {
    it('should generate NPCs for the campaign', async () => {
      const worldTemplate = {
        regions: [
          {
            id: 'region_1',
            name: 'Test Region',
            description: 'A test region',
            locations: ['Town Square', 'Forest Path'],
            encounters: [],
          },
        ],
        connections: [],
      };

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue(
        'I am a brave warrior ready for adventure!'
      );

      const npcs = await generator.generateNPCs('Test campaign', worldTemplate, 3);

      expect(npcs).toBeInstanceOf(Array);
      expect(npcs.length).toBe(3);
      npcs.forEach(npc => {
        expect(npc.id).toBeDefined();
        expect(npc.name).toBeDefined();
        expect(npc.role).toBeDefined();
        expect(npc.dialogue).toBeDefined();
      });
    });
  });

  describe('generateLocations', () => {
    it('should generate locations for campaign regions', async () => {
      const worldTemplate = {
        regions: [
          { id: 'region_1', name: 'Forest Region', description: 'A forest', locations: ['Town', 'Cave'], encounters: [] },
          { id: 'region_2', name: 'Mountain Region', description: 'A mountain', locations: ['Peak'], encounters: [] },
        ],
        connections: [],
      };

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Enchanted Grove',
        type: 'town',
        description: 'A magical grove.',
        pointsOfInterest: ['Ancient Tree', 'Fairy Pool'],
        npcs: ['Forest Spirit'],
      });

      const locations = await generator.generateLocations('Test', worldTemplate, 1, 10);

      expect(locations).toBeInstanceOf(Array);
      expect(locations.length).toBe(3); // 2 from region 1 + 1 from region 2
      locations.forEach(loc => {
        expect(loc.id).toBeDefined();
        expect(loc.name).toBeDefined();
        expect(loc.type).toBeDefined();
      });
    });

    it('should return default location on error', async () => {
      const worldTemplate = {
        regions: [
          { id: 'region_1', name: 'Test Region', description: 'Test', locations: ['Test Location'], encounters: [] },
        ],
        connections: [],
      };

      vi.mocked(mockAIService.generateLocation).mockRejectedValue(new Error('AI error'));

      const locations = await generator.generateLocations('Test', worldTemplate, 1, 10);

      expect(locations).toBeInstanceOf(Array);
      expect(locations.length).toBe(1);
      expect(locations[0].name).toContain('Test Region');
    });
  });

  describe('suggestCampaignName', () => {
    it('should generate a campaign name', async () => {
      const name = await generator.suggestCampaignName('ancient ruins', 'fantasy');

      expect(typeof name).toBe('string');
      expect(name.length).toBeGreaterThan(0);
    });

    it('should generate names for different themes', async () => {
      const themes: Array<'fantasy' | 'horror' | 'mystery' | 'political' | 'exploration'> = ['fantasy', 'horror', 'mystery', 'political', 'exploration'];

      for (const theme of themes) {
        const name = await generator.suggestCampaignName('test setting', theme);
        expect(typeof name).toBe('string');
        expect(name.length).toBeGreaterThan(0);
      }
    });
  });

  describe('estimateDifficulty', () => {
    it('should return easy for levels 1-4', () => {
      expect(generator.estimateDifficulty(1, 4)).toBe('easy');
      expect(generator.estimateDifficulty(1, 3)).toBe('easy');
      expect(generator.estimateDifficulty(2, 4)).toBe('easy');
    });

    it('should return medium for levels 5-10', () => {
      expect(generator.estimateDifficulty(5, 10)).toBe('medium');
      expect(generator.estimateDifficulty(6, 8)).toBe('medium');
      expect(generator.estimateDifficulty(5, 7)).toBe('medium');
    });

    it('should return hard for levels 11+', () => {
      expect(generator.estimateDifficulty(11, 20)).toBe('hard');
      expect(generator.estimateDifficulty(15, 20)).toBe('hard');
      expect(generator.estimateDifficulty(18, 20)).toBe('hard');
    });
  });

  describe('generation log', () => {
    it('should track generation steps in the log', async () => {
      const options: CampaignGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'test',
      };

      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest',
        title: 'Test',
        description: 'Test',
        objectives: [],
        rewards: { xp: 100, gold: 50 },
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue('Test');

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Test',
        type: 'town',
        description: 'Test',
        pointsOfInterest: [],
        npcs: [],
      });

      const result = await generator.generateFromPrompt('Test', options);

      // Check that all expected steps are logged
      const stepNames = result.generationLog.map(log => log.step);
      expect(stepNames).toContain('name-generation');
      expect(stepNames).toContain('world-generation');
      expect(stepNames).toContain('main-quest-generation');
      expect(stepNames).toContain('side-quests-generation');
      expect(stepNames).toContain('npc-generation');
      expect(stepNames).toContain('location-generation');
      expect(stepNames).toContain('total');

      // Check duration tracking
      result.generationLog.forEach(log => {
        expect(log.duration).toBeGreaterThanOrEqual(0);
        expect(log.input).toBeDefined();
        expect(log.output).toBeDefined();
      });
    });
  });

  describe('edge cases', () => {
    it('should handle empty regions', async () => {
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Empty World',
        description: 'A world with no locations',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest',
        title: 'Test',
        description: 'Test',
        objectives: [],
        rewards: { xp: 100, gold: 50 },
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue('Test');

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Test',
        type: 'town',
        description: 'Test',
        pointsOfInterest: [],
        npcs: [],
      });

      const options: CampaignGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'void',
      };

      const result = await generator.generateFromPrompt('Empty world', options);

      expect(result.campaign.worldTemplate).toBeDefined();
      expect(result.campaign.worldTemplate.regions).toBeInstanceOf(Array);
      expect(result.campaign.locations).toBeInstanceOf(Map);
    });

    it('should handle very long descriptions', async () => {
      const longDescription = 'A'.repeat(10000);

      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test',
        description: 'Test',
        locations: [],
        encounters: [],
        npcs: [],
        connections: [],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'quest',
        title: 'Test',
        description: 'Test',
        objectives: [],
        rewards: { xp: 100, gold: 50 },
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue('Test');

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Test',
        type: 'town',
        description: 'Test',
        pointsOfInterest: [],
        npcs: [],
      });

      const options: CampaignGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'test',
      };

      const result = await generator.generateFromPrompt(longDescription, options);

      expect(result.campaign.description).toBe(longDescription);
    });
  });
});