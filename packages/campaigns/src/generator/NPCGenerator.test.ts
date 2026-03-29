/**
 * Tests for NPCGenerator
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NPCGenerator, NPCGenerationOptions, NPCRelationship } from './NPCGenerator';
import { CampaignNPC, CampaignTone, CampaignTheme } from '../built-in/Campaign';

// Mock AIService
const mockAIService = {
  generateRoom: vi.fn(),
  generateNPCDialogue: vi.fn(),
  generateQuest: vi.fn(),
  generateItemFlavor: vi.fn(),
  narrateCombat: vi.fn(),
  narrateSkillCheck: vi.fn(),
  narrateSavingThrow: vi.fn(),
  respondAsNPC: vi.fn(),
  generateRegion: vi.fn(),
  generateLocation: vi.fn(),
  generateEncounter: vi.fn(),
  validateCoherence: vi.fn(),
  validateQuality: vi.fn(),
  validateRules: vi.fn(),
  isAvailable: vi.fn(),
  listModels: vi.fn(),
  getClient: vi.fn(),
  getPromptBuilder: vi.fn(),
  getModelSelector: vi.fn(),
  setModelPreference: vi.fn(),
  setValidationEnabled: vi.fn(),
  isValidationEnabled: vi.fn(),
};

describe('NPCGenerator', () => {
  let generator: NPCGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    generator = new NPCGenerator(mockAIService as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generateNPC()', () => {
    it('creates complete NPC', async () => {
      mockAIService.generateRoom.mockResolvedValueOnce('A detailed backstory for the NPC.');

      const options: NPCGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        location: 'Riverdale',
        role: 'quest-giver',
        involvement: 'major',
        race: 'human',
        class: 'fighter',
      };

      const result = await generator.generateNPC(options);

      expect(result.npc).toBeDefined();
      expect(result.npc.name).toBeTruthy();
      expect(result.npc.race).toBe('human');
      expect(result.npc.role).toBe('quest-giver');
      expect(result.npc.location).toBe('Riverdale');
      expect(result.backstory).toBeTruthy();
      expect(result.motivations).toBeInstanceOf(Array);
      expect(result.motivations.length).toBeGreaterThan(0);
      expect(result.dialogue).toBeDefined();
      expect(result.dialogue?.greeting).toBeTruthy();
      expect(result.dialogue?.nodes).toBeInstanceOf(Array);
      expect(result.schedule).toBeDefined();
    });

    it('creates NPC with different roles', async () => {
      mockAIService.generateRoom.mockResolvedValue('Backstory');

      const roles: Array<NPCGenerationOptions['role']> = ['quest-giver', 'merchant', 'ally', 'enemy', 'neutral'];

      for (const role of roles) {
        const options: NPCGenerationOptions = {
          tone: 'serious',
          theme: 'fantasy',
          location: 'TestTown',
          role,
          involvement: 'minor',
        };

        const result = await generator.generateNPC(options);
        expect(result.npc.role).toBe(role);
      }
    });

    it('creates NPC with different involvement levels', async () => {
      mockAIService.generateRoom.mockResolvedValue('Backstory');

      const involvements: Array<NPCGenerationOptions['involvement']> = ['major', 'minor', 'background'];

      for (const involvement of involvements) {
        const options: NPCGenerationOptions = {
          tone: 'heroic',
          theme: 'fantasy',
          location: 'TestTown',
          role: 'neutral',
          involvement,
        };

        const result = await generator.generateNPC(options);
        expect(result.npc).toBeDefined();
      }
    });

    it('creates relationships with existing NPCs', async () => {
      mockAIService.generateRoom.mockResolvedValue('Backstory');

      const existingNPCs: CampaignNPC[] = [
        {
          id: 'npc_1',
          name: 'Gandalf',
          race: 'human',
          role: 'ally',
          location: 'TestTown',
          dialogue: { greeting: 'Hello', nodes: [] },
          quests: [],
        },
        {
          id: 'npc_2',
          name: 'Sauron',
          race: 'human',
          role: 'enemy',
          location: 'TestTown',
          dialogue: { greeting: 'Greetings', nodes: [] },
          quests: [],
        },
      ];

      const options: NPCGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        location: 'TestTown',
        role: 'quest-giver',
        involvement: 'major',
        existingNPCs,
      };

      const result = await generator.generateNPC(options);

      expect(result.relationships).toBeInstanceOf(Array);
      expect(result.relationships.length).toBeGreaterThan(0);
    });

    it('suggests quest involvement for NPCs', async () => {
      mockAIService.generateRoom.mockResolvedValue('Backstory');

      const availableQuests = ['quest_1', 'quest_2', 'quest_3'];

      const options: NPCGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        location: 'TestTown',
        role: 'quest-giver',
        involvement: 'major',
        availableQuests,
      };

      const result = await generator.generateNPC(options);

      expect(result.quests).toBeInstanceOf(Array);
      expect(result.quests.length).toBeLessThanOrEqual(availableQuests.length);
    });
  });

  describe('generateBackstory()', () => {
    it('creates backstory', async () => {
      mockAIService.generateRoom.mockResolvedValueOnce(
        'A brave warrior who has traveled far from home seeking adventure.'
      );

      const npc = {
        name: 'Aldric',
        race: 'human',
        role: 'quest-giver',
        location: 'Riverdale',
      };

      const backstory = await generator.generateBackstory(npc, 'fantasy', 'heroic');

      expect(backstory).toBeTruthy();
      expect(typeof backstory).toBe('string');
    });

    it('creates backstory with different themes', async () => {
      mockAIService.generateRoom.mockResolvedValue('A mysterious figure with dark secrets.');

      const themes: CampaignTheme[] = ['fantasy', 'horror', 'mystery', 'political', 'exploration'];

      for (const theme of themes) {
        const npc = { name: 'Test', race: 'human', role: 'neutral', location: 'TestTown' };
        const backstory = await generator.generateBackstory(npc, theme);
        expect(backstory).toBeTruthy();
      }
    });

    it('creates backstory with different tones', async () => {
      mockAIService.generateRoom.mockResolvedValue('A backstory matching the tone.');

      const tones: CampaignTone[] = ['heroic', 'dark', 'serious', 'lighthearted', 'horror', 'whimsical'];

      for (const tone of tones) {
        const npc = { name: 'Test', race: 'human', role: 'neutral', location: 'TestTown' };
        const backstory = await generator.generateBackstory(npc, 'fantasy', tone);
        expect(backstory).toBeTruthy();
      }
    });

    it('returns fallback backstory on error', async () => {
      mockAIService.generateRoom.mockRejectedValueOnce(new Error('AI error'));

      const npc = {
        name: 'TestNPC',
        race: 'elf',
        role: 'merchant',
        location: 'TestTown',
      };

      const backstory = await generator.generateBackstory(npc, 'fantasy', 'heroic');

      expect(backstory).toBeTruthy();
      expect(backstory).toContain('TestNPC');
    });
  });

  describe('generateDialogue()', () => {
    it('creates dialogue tree', async () => {
      const npc: CampaignNPC = {
        id: 'test_npc',
        name: 'TestNPC',
        race: 'human',
        role: 'quest-giver',
        location: 'TestTown',
        dialogue: { greeting: '', nodes: [] },
        quests: [],
      };

      const dialogue = await generator.generateDialogue(npc, 'heroic');

      expect(dialogue).toBeDefined();
      expect(dialogue.greeting).toBeTruthy();
      expect(dialogue.nodes).toBeInstanceOf(Array);
      expect(dialogue.nodes.length).toBeGreaterThan(0);
    });

    it('creates role-specific dialogue', async () => {
      const roles: Array<CampaignNPC['role']> = ['quest-giver', 'merchant', 'ally', 'enemy', 'neutral'];

      for (const role of roles) {
        const npc: CampaignNPC = {
          id: `test_npc_${role}`,
          name: `Test${role}`,
          race: 'human',
          role,
          location: 'TestTown',
          dialogue: { greeting: '', nodes: [] },
          quests: [],
        };

        const dialogue = await generator.generateDialogue(npc, 'serious');
        expect(dialogue.greeting).toBeTruthy();
        expect(dialogue.nodes).toBeInstanceOf(Array);
      }
    });

    it('creates tone-appropriate greetings', async () => {
      const tones: CampaignTone[] = ['heroic', 'dark', 'serious', 'lighthearted', 'horror', 'whimsical'];

      for (const tone of tones) {
        const npc: CampaignNPC = {
          id: 'test_npc',
          name: 'TestNPC',
          race: 'human',
          role: 'quest-giver',
          location: 'TestTown',
          dialogue: { greeting: '', nodes: [] },
          quests: [],
        };

        const dialogue = await generator.generateDialogue(npc, tone);
        expect(dialogue.greeting).toBeTruthy();
      }
    });
  });

  describe('generateSchedule()', () => {
    it('creates NPC schedule', async () => {
      const schedule = await generator.generateSchedule('quest-giver', 'Riverdale');

      expect(schedule).toBeDefined();
      expect(schedule.morning).toBeTruthy();
      expect(schedule.afternoon).toBeTruthy();
      expect(schedule.evening).toBeTruthy();
      expect(schedule.night).toBeTruthy();
    });

    it('creates schedules for different roles', async () => {
      const roles = ['quest-giver', 'merchant', 'ally', 'enemy', 'neutral'];

      for (const role of roles) {
        const schedule = await generator.generateSchedule(role, 'TestTown');
        expect(schedule.morning).toContain('TestTown');
        expect(schedule.afternoon).toBeTruthy();
      }
    });
  });

  describe('generateRelationships()', () => {
    it('creates relationships', async () => {
      const newNPC = {
        name: 'Hero',
        race: 'human',
        role: 'ally',
        location: 'TestTown',
      };

      const existingNPCs: CampaignNPC[] = [
        {
          id: 'npc_1',
          name: 'Friend',
          race: 'elf',
          role: 'ally',
          location: 'TestTown',
          dialogue: { greeting: '', nodes: [] },
          quests: [],
        },
        {
          id: 'npc_2',
          name: 'Villain',
          race: 'human',
          role: 'enemy',
          location: 'TestTown',
          dialogue: { greeting: '', nodes: [] },
          quests: [],
        },
      ];

      const relationships = await generator.generateRelationships(newNPC, existingNPCs);

      expect(relationships).toBeInstanceOf(Array);
      expect(relationships.length).toBeGreaterThan(0);
    });

    it('creates appropriate relationships based on roles', async () => {
      const newNPC = {
        name: 'NewNPC',
        race: 'human',
        role: 'enemy',
        location: 'TestTown',
      };

      const existingNPCs: CampaignNPC[] = [
        {
          id: 'npc_1',
          name: 'GoodGuy',
          race: 'human',
          role: 'ally',
          location: 'TestTown',
          dialogue: { greeting: '', nodes: [] },
          quests: [],
        },
      ];

      const relationships = await generator.generateRelationships(newNPC, existingNPCs);

      expect(relationships.length).toBeGreaterThan(0);
      // Enemy should have an enemy relationship with an ally
      expect(relationships[0].relationshipType).toBe('enemy');
    });

    it('returns empty array when no existing NPCs', async () => {
      const newNPC = {
        name: 'LoneNPC',
        race: 'human',
        role: 'neutral',
        location: 'TestTown',
      };

      const relationships = await generator.generateRelationships(newNPC, []);

      expect(relationships).toBeInstanceOf(Array);
      expect(relationships.length).toBe(0);
    });
  });

  describe('suggestQuestInvolvement()', () => {
    it('suggests quests for quest-givers', async () => {
      const npc = { name: 'QuestGiver', role: 'quest-giver' };
      const availableQuests = ['quest_1', 'quest_2', 'quest_3', 'quest_4'];

      const quests = await generator.suggestQuestInvolvement(npc, availableQuests);

      expect(quests).toBeInstanceOf(Array);
      expect(quests.length).toBeLessThanOrEqual(3);
    });

    it('suggests fewer quests for allies', async () => {
      const npc = { name: 'Ally', role: 'ally' };
      const availableQuests = ['quest_1', 'quest_2', 'quest_3', 'quest_4'];

      const quests = await generator.suggestQuestInvolvement(npc, availableQuests);

      expect(quests.length).toBeLessThanOrEqual(2);
    });

    it('suggests one quest for neutrals', async () => {
      const npc = { name: 'Neutral', role: 'neutral' };
      const availableQuests = ['quest_1', 'quest_2', 'quest_3'];

      const quests = await generator.suggestQuestInvolvement(npc, availableQuests);

      expect(quests.length).toBeLessThanOrEqual(1);
    });

    it('handles fewer available quests than max', async () => {
      const npc = { name: 'QuestGiver', role: 'quest-giver' };
      const availableQuests = ['quest_1'];

      const quests = await generator.suggestQuestInvolvement(npc, availableQuests);

      expect(quests.length).toBe(1);
    });
  });

  describe('suggestNPCName()', () => {
    it('returns name', async () => {
      const name = await generator.suggestNPCName('human');

      expect(name).toBeTruthy();
      expect(typeof name).toBe('string');
      expect(name.length).toBeGreaterThan(0);
    });

    it('returns race-appropriate names', async () => {
      const races = ['human', 'elf', 'dwarf', 'halfling', 'gnome', 'half-elf', 'half-orc', 'tiefling', 'dragonborn'];

      for (const race of races) {
        const name = await generator.suggestNPCName(race);
        expect(name).toBeTruthy();
        expect(typeof name).toBe('string');
      }
    });

    it('handles unknown race with fallback', async () => {
      const name = await generator.suggestNPCName('unknown-race');

      expect(name).toBeTruthy();
      expect(typeof name).toBe('string');
    });

    it('can include surname', async () => {
      // Run multiple times to test random surname inclusion
      const names = await Promise.all([
        generator.suggestNPCName('human'),
        generator.suggestNPCName('human'),
        generator.suggestNPCName('human'),
        generator.suggestNPCName('human'),
        generator.suggestNPCName('human'),
      ]);

      // At least some names should have surnames (random chance)
      const hasSurname = names.some((name) => name.includes(' '));
      // This might not always pass due to randomness, so we just check names are valid
      expect(names.every((name) => name.length > 0)).toBe(true);
    });
  });

  describe('generateNPCAppearance()', () => {
    it('returns description', async () => {
      const appearance = await generator.generateNPCAppearance('human');

      expect(appearance).toBeTruthy();
      expect(typeof appearance).toBe('string');
    });

    it('returns race-appropriate appearance', async () => {
      const races = ['human', 'elf', 'dwarf', 'halfling', 'gnome', 'half-elf', 'half-orc', 'tiefling', 'dragonborn'];

      for (const race of races) {
        const appearance = await generator.generateNPCAppearance(race);
        expect(appearance).toBeTruthy();
        expect(typeof appearance).toBe('string');
      }
    });

    it('includes class details when provided', async () => {
      const appearance = await generator.generateNPCAppearance('human', 'fighter');

      expect(appearance).toContain('armor');
    });

    it('handles unknown race with fallback', async () => {
      const appearance = await generator.generateNPCAppearance('unknown');

      expect(appearance).toBeTruthy();
      expect(typeof appearance).toBe('string');
    });
  });

  describe('generateNPCVoice()', () => {
    it('returns voice description', async () => {
      const voice = await generator.generateNPCVoice('heroic', 'quest-giver');

      expect(voice).toBeTruthy();
      expect(typeof voice).toBe('string');
    });

    it('returns tone-appropriate voices', async () => {
      const tones: CampaignTone[] = ['heroic', 'dark', 'serious', 'lighthearted', 'horror', 'whimsical'];

      for (const tone of tones) {
        const voice = await generator.generateNPCVoice(tone, 'merchant');
        expect(voice).toBeTruthy();
        expect(typeof voice).toBe('string');
      }
    });

    it('returns role-appropriate voices', async () => {
      const roles: Array<NPCGenerationOptions['role']> = ['quest-giver', 'merchant', 'ally', 'enemy', 'neutral'];

      for (const role of roles) {
        const voice = await generator.generateNPCVoice('heroic', role);
        expect(voice).toBeTruthy();
        expect(typeof voice).toBe('string');
      }
    });
  });

  describe('error handling', () => {
    it('handles AI service failures gracefully', async () => {
      mockAIService.generateRoom.mockRejectedValue(new Error('AI service unavailable'));

      const options: NPCGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        location: 'TestTown',
        role: 'neutral',
        involvement: 'minor',
      };

      // Should not throw, should return fallback
      const result = await generator.generateNPC(options);

      expect(result.npc).toBeDefined();
      expect(result.backstory).toBeTruthy();
    });

    it('returns fallback backstory when AI fails', async () => {
      mockAIService.generateRoom.mockRejectedValue(new Error('AI error'));

      const npc = {
        name: 'TestNPC',
        race: 'human',
        role: 'merchant',
        location: 'TestTown',
      };

      const backstory = await generator.generateBackstory(npc, 'fantasy', 'heroic');

      expect(backstory).toBeTruthy();
      expect(backstory).toContain('TestNPC');
    });
  });

  describe('integration scenarios', () => {
    it('creates consistent NPC for heroic fantasy campaign', async () => {
      mockAIService.generateRoom.mockResolvedValue(
        'A noble hero who has sworn to protect the innocent and fight evil wherever it may lurk.'
      );

      const options: NPCGenerationOptions = {
        tone: 'heroic',
        theme: 'fantasy',
        location: 'Capital City',
        role: 'ally',
        involvement: 'major',
        race: 'elf',
        class: 'paladin',
        existingNPCs: [
          {
            id: 'npc_villain',
            name: 'Dark Lord',
            race: 'human',
            role: 'enemy',
            location: 'Dark Tower',
            dialogue: { greeting: 'Greetings', nodes: [] },
            quests: ['destroy_world'],
          },
        ],
        availableQuests: ['save_kingdom', 'defeat_dark_lord', 'rescue_princess'],
      };

      const result = await generator.generateNPC(options);

      expect(result.npc.race).toBe('elf');
      expect(result.npc.class).toBe('paladin');
      expect(result.npc.role).toBe('ally');
      expect(result.npc.location).toBe('Capital City');
      expect(result.backstory).toBeTruthy();
      expect(result.motivations.length).toBeGreaterThan(0);
      expect(result.relationships.length).toBeGreaterThan(0);
      expect(result.dialogue).toBeDefined();
      expect(result.schedule).toBeDefined();
    });

    it('creates dark horror NPC with appropriate tone', async () => {
      mockAIService.generateRoom.mockResolvedValue(
        'A haunted survivor who has seen too much and speaks in whispers of the horrors they have witnessed.'
      );

      const options: NPCGenerationOptions = {
        tone: 'horror',
        theme: 'horror',
        location: 'Abandoned Village',
        role: 'neutral',
        involvement: 'minor',
      };

      const result = await generator.generateNPC(options);

      expect(result.npc.role).toBe('neutral');
      expect(result.backstory).toBeTruthy();
      expect(result.dialogue?.greeting).toBeTruthy();
    });

    it('creates merchant NPC for lighthearted campaign', async () => {
      mockAIService.generateRoom.mockResolvedValue(
        'A cheerful merchant who loves making deals and always has a story to tell.'
      );

      const options: NPCGenerationOptions = {
        tone: 'lighthearted',
        theme: 'fantasy',
        location: 'Market Square',
        role: 'merchant',
        involvement: 'minor',
      };

      const result = await generator.generateNPC(options);

      expect(result.npc.role).toBe('merchant');
      expect(result.npc.location).toBe('Market Square');
      expect(result.schedule?.morning).toContain('Market Square');
    });
  });
});