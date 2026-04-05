/**
 * Tests for Interactive Campaign Generation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StoryContextProvider } from './StoryContextProvider';
import { RuntimeFillGenerator } from './RuntimeFillGenerator';
import {
  InteractiveCampaignGenerator,
  type InteractiveCampaignOptions,
} from './InteractiveCampaignGenerator';
import type {
  ExtensionHook,
  ExtensionCondition,
  StoryContext,
} from './types';
import { AIService } from '@mudnd/ai-service';

// Mock AIService
const mockAIService = {
  generateText: vi.fn(),
  generateRoom: vi.fn(),
  generateNPCDialogue: vi.fn(),
  generateQuest: vi.fn(),
  generateRegion: vi.fn(),
  generateLocation: vi.fn(),
  isAvailable: vi.fn().mockResolvedValue(true),
} as unknown as AIService;

describe('StoryContextProvider', () => {
  let provider: StoryContextProvider;

  beforeEach(() => {
    provider = new StoryContextProvider({
      initialDay: 1,
      initialHour: 8,
      initialPlayerLevel: 1,
      initialPartySize: 4,
    });
  });

  describe('initialization', () => {
    it('should initialize with default values', () => {
      const context = provider.getContext();

      expect(context.currentLocation).toBe('starting-location');
      expect(context.gameTime.day).toBe(1);
      expect(context.gameTime.hour).toBe(8);
      expect(context.playerLevel).toBe(1);
      expect(context.partySize).toBe(4);
    });

    it('should initialize with custom values', () => {
      const customProvider = new StoryContextProvider({
        initialDay: 5,
        initialHour: 14,
        initialPlayerLevel: 3,
        initialPartySize: 6,
      });

      const context = customProvider.getContext();

      expect(context.gameTime.day).toBe(5);
      expect(context.gameTime.hour).toBe(14);
      expect(context.playerLevel).toBe(3);
      expect(context.partySize).toBe(6);
    });
  });

  describe('event recording', () => {
    it('should record objective completion', () => {
      provider.recordObjectiveCompleted('quest-1-obj-1');

      const context = provider.getContext();
      expect(context.completedObjectives).toContain('quest-1-obj-1');
      expect(provider.isObjectiveCompleted('quest-1-obj-1')).toBe(true);
    });

    it('should record quest started', () => {
      provider.recordQuestStarted('main-quest');

      const context = provider.getContext();
      expect(context.activeQuests).toContain('main-quest');
      expect(provider.isQuestActive('main-quest')).toBe(true);
    });

    it('should record quest completed', () => {
      provider.recordQuestStarted('side-quest-1');
      provider.recordQuestCompleted('side-quest-1');

      expect(provider.isQuestActive('side-quest-1')).toBe(false);
      expect(provider.isQuestCompleted('side-quest-1')).toBe(true);
    });

    it('should record location entered', () => {
      provider.recordLocationEntered('dark-cave');

      const context = provider.getContext();
      expect(context.currentLocation).toBe('dark-cave');
      expect(context.locationsVisited).toContain('dark-cave');
      expect(provider.hasVisitedLocation('dark-cave')).toBe(true);
    });

    it('should record NPC met', () => {
      provider.recordNPCMet('goblin-merchant', 'town-square');

      const context = provider.getContext();
      expect(context.npcsEncountered).toContain('goblin-merchant');
      expect(provider.hasEncounteredNPC('goblin-merchant')).toBe(true);
    });

    it('should record player decision', () => {
      provider.recordDecision('spare_the_goblin', 'goblin_becomes_ally', ['goblin-merchant']);

      const context = provider.getContext();
      expect(context.decisions).toHaveLength(1);
      expect(context.decisions[0].decision).toBe('spare_the_goblin');
      expect(context.decisions[0].outcome).toBe('goblin_becomes_ally');
    });

    it('should set narrative flag', () => {
      provider.setNarrativeFlag('goblin_tribe_friendly', true, 'spare_the_goblin');

      expect(provider.getNarrativeFlag('goblin_tribe_friendly')).toBe(true);
    });

    it('should advance time', () => {
      provider.advanceTime(0, 5);

      let time = provider.getGameTime();
      expect(time.hour).toBe(13); // 8 + 5

      provider.advanceTime(1, 20);
      time = provider.getGameTime();
      // day 1 + 1 day = 2, hour 13 + 20 = 33
      // 33 >= 24, so hour = 33 - 24 = 9, day++ = 3
      expect(time.day).toBe(3);
      expect(time.hour).toBe(9);
    });
  });

  describe('context export', () => {
    it('should export context to JSON', () => {
      provider.recordObjectiveCompleted('obj-1');
      provider.recordQuestStarted('quest-1');
      provider.recordLocationEntered('town');

      const json = provider.toJSON();

      expect(json.completedObjectives).toContain('obj-1');
      expect(json.activeQuests).toContain('quest-1');
      expect(json.currentLocation).toBe('town');
    });

    it('should import context from JSON', () => {
      const data = {
        completedObjectives: ['obj-1', 'obj-2'],
        activeQuests: ['quest-1'],
        completedQuests: [],
        currentLocation: 'dungeon',
        decisions: [],
        narrativeFlags: { flag1: { key: 'flag1', value: true, setAt: 1, location: 'loc1', source: 'test' } },
        npcsEncountered: ['npc-1'],
        locationsVisited: ['loc1', 'loc2'],
        gameTime: { day: 3, hour: 15 },
        playerLevel: 5,
        partySize: 3,
      };

      provider.fromJSON(data);

      const context = provider.getContext();
      expect(context.completedObjectives).toContain('obj-1');
      expect(context.currentLocation).toBe('dungeon');
      expect(context.gameTime.day).toBe(3);
      expect(context.playerLevel).toBe(5);
    });

    it('should generate narrative summary', () => {
      provider.recordQuestStarted('main-quest');
      provider.recordObjectiveCompleted('obj-1');
      provider.setNarrativeFlag('dragon_defeated', true, 'combat');
      provider.recordDecision('spare_dragon', 'dragon_allied');

      const summary = provider.getNarrativeSummary();

      expect(summary).toContain('Active Quests: main-quest');
      expect(summary).toContain('dragon_defeated=true');
      expect(summary).toContain('Recent Choices: spare_dragon');
    });
  });

  describe('clear', () => {
    it('should reset all state', () => {
      provider.recordObjectiveCompleted('obj-1');
      provider.recordQuestStarted('quest-1');
      provider.setNarrativeFlag('flag1', true, 'test');
      provider.advanceTime(5, 10);

      provider.clear();

      const context = provider.getContext();
      expect(context.completedObjectives).toHaveLength(0);
      expect(context.activeQuests).toHaveLength(0);
      expect(context.narrativeFlags.size).toBe(0);
      expect(context.gameTime.day).toBe(1);
      expect(context.gameTime.hour).toBe(8);
    });
  });
});

describe('RuntimeFillGenerator', () => {
  let generator: RuntimeFillGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    generator = new RuntimeFillGenerator(mockAIService, {
      model: 'glm-5:cloud',
      maxRetries: 1,
    });
  });

  describe('processTrigger', () => {
    it('should return empty result when no hooks match', async () => {
      const condition: ExtensionCondition = {
        type: 'objective-completed',
        targetId: 'nonexistent',
      };
      const context: StoryContext = {
        completedObjectives: [],
        activeQuests: [],
        currentLocation: 'start',
        decisions: [],
        narrativeFlags: new Map(),
        npcsEncountered: [],
        locationsVisited: [],
        gameTime: { day: 1, hour: 8 },
        playerLevel: 1,
        partySize: 4,
      };

      const result = await generator.processTrigger(condition, context, []);

      expect(result.success).toBe(false);
      expect(result.error).toContain('No matching hooks');
    });

    it('should process matching hooks', async () => {
      const mockResponse = JSON.stringify({
        name: 'Dark Cave',
        type: 'dungeon',
        description: 'A dark and ominous cave.',
        exits: [{ direction: 'north', description: 'A narrow passage' }],
      });

      vi.mocked(mockAIService.generateText).mockResolvedValueOnce(mockResponse);

      const condition: ExtensionCondition = {
        type: 'objective-completed',
        targetId: 'obj-1',
      };

      const context: StoryContext = {
        completedObjectives: ['obj-1'],
        activeQuests: ['quest-1'],
        currentLocation: 'town',
        decisions: [],
        narrativeFlags: new Map(),
        npcsEncountered: [],
        locationsVisited: ['town'],
        gameTime: { day: 1, hour: 8 },
        playerLevel: 3,
        partySize: 4,
      };

      const hooks: ExtensionHook[] = [
        {
          id: 'hook-1',
          trigger: { type: 'objective-completed', targetId: 'obj-1' },
          enabled: true,
          priority: 10,
          onTriggered: {
            type: 'create-room',
            useAI: true,
            model: 'glm-5:cloud',
          },
        },
      ];

      const result = await generator.processTrigger(condition, context, hooks);

      expect(result.success).toBe(true);
      expect(result.content).toBeDefined();
      expect(result.content!.length).toBeGreaterThan(0);
      expect(mockAIService.generateText).toHaveBeenCalled();
    });

    it('should sort hooks by priority', async () => {
      const condition: ExtensionCondition = {
        type: 'story-event',
      };

      const context: StoryContext = {
        completedObjectives: [],
        activeQuests: [],
        currentLocation: 'start',
        decisions: [],
        narrativeFlags: new Map(),
        npcsEncountered: [],
        locationsVisited: [],
        gameTime: { day: 1, hour: 8 },
        playerLevel: 1,
        partySize: 4,
      };

      const hooks: ExtensionHook[] = [
        {
          id: 'low-priority',
          trigger: { type: 'story-event' },
          enabled: true,
          priority: 1,
          onTriggered: { type: 'narrate', useAI: false, narration: 'Low priority' },
        },
        {
          id: 'high-priority',
          trigger: { type: 'story-event' },
          enabled: true,
          priority: 10,
          onTriggered: { type: 'narrate', useAI: false, narration: 'High priority' },
        },
      ];

      const result = await generator.processTrigger(condition, context, hooks);

      expect(result.success).toBe(true);
      // High priority hook should be processed first
      expect(result.content![0].narration).toBe('High priority');
    });
  });

  describe('generateRoom', () => {
    it('should generate a new room', async () => {
      vi.mocked(mockAIService.generateText).mockResolvedValueOnce(
        JSON.stringify({
          name: 'Mysterious Tower',
          type: 'dungeon',
          description: 'A tall tower shrouded in mist.',
          exits: [{ direction: 'north', description: 'Stairs leading up' }],
          items: ['ancient_scroll'],
          npcs: ['wizard'],
        })
      );

      const context: StoryContext = {
        completedObjectives: [],
        activeQuests: [],
        currentLocation: 'courtyard',
        decisions: [],
        narrativeFlags: new Map(),
        npcsEncountered: [],
        locationsVisited: ['courtyard'],
        gameTime: { day: 1, hour: 10 },
        playerLevel: 5,
        partySize: 4,
      };

      const room = await generator.generateRoom(context);

      expect(room).toBeDefined();
      expect(room!.name).toBe('Mysterious Tower');
      expect(room!.type).toBe('dungeon');
      expect(room!.extensible).toBe(true);
    });
  });

  describe('narrateEvent', () => {
    it('should generate narration for an event', async () => {
      vi.mocked(mockAIService.generateText).mockResolvedValueOnce(
        'The ancient doors creak open, revealing a chamber filled with golden light.'
      );

      const context: StoryContext = {
        completedObjectives: ['obj-1'],
        activeQuests: ['main-quest'],
        currentLocation: 'temple',
        decisions: [],
        narrativeFlags: new Map([['temple_entered', { key: 'temple_entered', value: true, setAt: 1, location: 'temple', source: 'exploration' }]]),
        npcsEncountered: ['priest'],
        locationsVisited: ['town', 'temple'],
        gameTime: { day: 2, hour: 15 },
        playerLevel: 4,
        partySize: 4,
      };

      const narration = await generator.narrateEvent('temple_entered', context);

      expect(narration).toContain('golden light');
      expect(mockAIService.generateText).toHaveBeenCalled();
    });
  });
});

describe('InteractiveCampaignGenerator', () => {
  let generator: InteractiveCampaignGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    generator = new InteractiveCampaignGenerator(mockAIService);
  });

  describe('generate', () => {
    it('should generate an interactive campaign', async () => {
      // Mock base campaign generator
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Dark Forest',
        description: 'A mysterious forest',
        locations: ['Ancient Tree', 'Clearing'],
        connections: ['Mountain Pass'],
        encounters: [{ creature: 'Goblin', quantity: { min: 2, max: 5 } }],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'main-quest',
        title: 'Save the Village',
        description: 'Defeat the goblins threatening the village',
        objectives: [{ description: 'Find the goblin camp' }, { description: 'Defeat the goblin leader' }],
        rewards: { xp: 500, gold: 100 },
      });

      vi.mocked(mockAIService.generateNPCDialogue).mockResolvedValue(
        'Greetings, adventurer! The village needs your help.'
      );

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Village Square',
        type: 'town',
        description: 'A bustling village square with merchants and townsfolk.',
        npcs: ['villager-1', 'merchant-1'],
      });

      vi.mocked(mockAIService.generateText).mockResolvedValue(
        'A mysterious fog rolls through the forest, carrying whispers of ancient magic.'
      );

      const options: InteractiveCampaignOptions = {
        description: 'A dark fantasy adventure',
        tone: 'dark',
        theme: 'fantasy',
        setting: 'A cursed kingdom',
        minLevel: 1,
        maxLevel: 10,
        interactive: {
          preGenerateAll: true,
          enableRuntimeExtensions: true,
          model: 'glm-5:cloud',
        },
      };

      const result = await generator.generate('A dark fantasy adventure', options);

      expect(result.campaign).toBeDefined();
      expect(result.extensionHooks.length).toBeGreaterThan(0);
      expect(result.gapAnalysis).toBeDefined();
      expect(result.preGenerationDuration).toBeGreaterThan(0);
    });
  });

  describe('save and load', () => {
    it('should save and load interactive campaign', async () => {
      // Generate a campaign first
      vi.mocked(mockAIService.generateRegion).mockResolvedValue({
        name: 'Test Region',
        description: 'A test region',
        locations: ['Location 1'],
        connections: [],
        encounters: [],
      });

      vi.mocked(mockAIService.generateQuest).mockResolvedValue({
        id: 'test-quest',
        title: 'Test Quest',
        description: 'A test quest',
        objectives: [{ description: 'Test objective' }],
        rewards: { xp: 100, gold: 50 },
      });

      vi.mocked(mockAIService.generateLocation).mockResolvedValue({
        name: 'Test Location',
        type: 'town',
        description: 'A test location',
        npcs: [],
      });

      const result = await generator.generate('Test campaign', {
        tone: 'heroic',
        theme: 'fantasy',
        setting: 'Test setting',
        interactive: {
          preGenerateAll: false,
          enableRuntimeExtensions: true,
        },
      });

      // Save to JSON
      const saved = generator.saveToJSON(result.campaign);

      expect(saved).toBeDefined();
      expect(saved.extensionHooks).toBeDefined();
      expect(saved.storyContext).toBeDefined();

      // Load from JSON
      const loaded = generator.loadFromJSON(saved, mockAIService);

      expect(loaded.id).toBe(result.campaign.id);
      expect(loaded.extensionHooks).toBeDefined();
      expect(loaded.storyContext).toBeDefined();
      expect(loaded.runtimeGenerator).toBeDefined();
    });
  });
});

describe('Extension Hooks Integration', () => {
  let contextProvider: StoryContextProvider;
  let fillGenerator: RuntimeFillGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    contextProvider = new StoryContextProvider();
    fillGenerator = new RuntimeFillGenerator(mockAIService);
  });

  it('should process story events in sequence', async () => {
    // Set up initial story context
    contextProvider.recordQuestStarted('main-quest');
    contextProvider.recordLocationEntered('village');
    contextProvider.setPlayerLevel(3);

    // Record an objective completion
    contextProvider.recordObjectiveCompleted('obj-1');

    // Set narrative flag
    contextProvider.setNarrativeFlag('goblin_warning', true, 'obj-1');

    // Get current context
    const context = contextProvider.getContext();

    // Verify context has all recorded events
    expect(context.completedObjectives).toContain('obj-1');
    expect(context.activeQuests).toContain('main-quest');
    expect(context.currentLocation).toBe('village');
    expect(context.narrativeFlags.has('goblin_warning')).toBe(true);
  });

  it('should track time progression with events', async () => {
    // Start at day 1, hour 8
    contextProvider.advanceTime(0, 4); // +4 hours
    contextProvider.recordLocationEntered('forest');

    contextProvider.advanceTime(0, 8); // +8 hours
    contextProvider.recordNPCMet('hermit');

    const time = contextProvider.getGameTime();
    expect(time.day).toBe(1);
    expect(time.hour).toBe(20); // 8 + 4 + 8 = 20

    // Cross midnight
    contextProvider.advanceTime(0, 6);
    const newTime = contextProvider.getGameTime();
    expect(newTime.day).toBe(2);
    expect(newTime.hour).toBe(2); // 20 + 6 - 24 = 2
  });

  it('should maintain decision history', () => {
    // Record multiple decisions
    contextProvider.recordDecision('spare_bandit', 'bandit_gives_hint');
    contextProvider.recordDecision('take_dark_path', 'avoided_ambush');
    contextProvider.recordDecision('help_traveler', 'received_map');

    const recent = contextProvider.getRecentDecisions(2);

    expect(recent.length).toBe(2);
    expect(recent[0].decision).toBe('take_dark_path');
    expect(recent[1].decision).toBe('help_traveler');
  });
});