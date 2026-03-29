import { describe, it, expect } from 'vitest';
import type {
  Campaign,
  CampaignTone,
  CampaignTheme,
  WorldTemplate,
  QuestLine,
  CampaignNPC,
  CampaignItem,
  CampaignLocation,
  DialogueTree,
  EncounterTable,
  CreatureSpawn,
} from './Campaign';
import {
  createCampaign,
  validateCampaign,
  getCampaignStats,
} from './Campaign';

describe('Campaign Types', () => {
  describe('CampaignTone', () => {
    it('should allow valid tone values', () => {
      const tones: CampaignTone[] = [
        'serious',
        'lighthearted',
        'dark',
        'heroic',
        'horror',
        'whimsical',
      ];
      expect(tones).toHaveLength(6);
    });
  });

  describe('CampaignTheme', () => {
    it('should allow valid theme values', () => {
      const themes: CampaignTheme[] = [
        'fantasy',
        'horror',
        'mystery',
        'political',
        'exploration',
      ];
      expect(themes).toHaveLength(5);
    });
  });
});

describe('createCampaign', () => {
  it('should create a valid campaign with default values', () => {
    const campaign = createCampaign({
      id: 'test-campaign',
      name: 'Test Campaign',
    });

    expect(campaign.id).toBe('test-campaign');
    expect(campaign.name).toBe('Test Campaign');
    expect(campaign.version).toBe('1.0.0');
    expect(campaign.author).toBe('Unknown');
    expect(campaign.tone).toBe('serious');
    expect(campaign.theme).toBe('fantasy');
    expect(campaign.setting).toBe('');
    expect(campaign.startingLocation).toBe('');
    expect(campaign.minLevel).toBe(1);
    expect(campaign.maxLevel).toBe(20);
    expect(campaign.estimatedPlayTime).toBe(0);
    expect(campaign.tags).toEqual([]);
    expect(campaign.sideQuests).toEqual([]);
    expect(campaign.npcs).toBeInstanceOf(Map);
    expect(campaign.items).toBeInstanceOf(Map);
    expect(campaign.locations).toBeInstanceOf(Map);
  });

  it('should create a campaign with all provided values', () => {
    const worldTemplate: WorldTemplate = {
      regions: [
        {
          id: 'region-1',
          name: 'Test Region',
          description: 'A test region',
          locations: ['loc-1'],
          encounters: [],
        },
      ],
      connections: [],
      worldMap: 'test-map',
    };

    const mainQuest: QuestLine = {
      id: 'main-quest-1',
      name: 'The Main Quest',
      description: 'Save the world',
      type: 'main',
      chapters: [],
      rewards: {
        xp: 1000,
        gold: 500,
        items: ['sword'],
        reputation: [{ faction: 'town', change: 10 }],
      },
    };

    const campaign = createCampaign({
      id: 'full-campaign',
      name: 'Full Campaign',
      description: 'A complete campaign',
      version: '2.0.0',
      author: 'Test Author',
      tone: 'heroic',
      theme: 'mystery',
      setting: 'A mysterious island',
      startingLocation: 'village-1',
      worldTemplate,
      mainQuest,
      minLevel: 5,
      maxLevel: 15,
      estimatedPlayTime: 20,
      tags: ['adventure', 'mystery'],
    });

    expect(campaign.id).toBe('full-campaign');
    expect(campaign.name).toBe('Full Campaign');
    expect(campaign.description).toBe('A complete campaign');
    expect(campaign.version).toBe('2.0.0');
    expect(campaign.author).toBe('Test Author');
    expect(campaign.tone).toBe('heroic');
    expect(campaign.theme).toBe('mystery');
    expect(campaign.setting).toBe('A mysterious island');
    expect(campaign.startingLocation).toBe('village-1');
    expect(campaign.worldTemplate).toBe(worldTemplate);
    expect(campaign.mainQuest).toBe(mainQuest);
    expect(campaign.minLevel).toBe(5);
    expect(campaign.maxLevel).toBe(15);
    expect(campaign.estimatedPlayTime).toBe(20);
    expect(campaign.tags).toEqual(['adventure', 'mystery']);
  });

  it('should create campaign with NPCs, items, and locations as Maps', () => {
    const npc: CampaignNPC = {
      id: 'npc-1',
      name: 'John the Blacksmith',
      race: 'human',
      role: 'merchant',
      location: 'village-1',
      dialogue: { greeting: 'Hello!', nodes: [] },
      quests: [],
    };

    const item: CampaignItem = {
      id: 'item-1',
      name: 'Iron Sword',
      description: 'A sturdy iron sword',
      type: 'weapon',
      rarity: 'common',
      location: 'village-1',
    };

    const location: CampaignLocation = {
      id: 'village-1',
      name: 'Starting Village',
      type: 'town',
      description: 'A peaceful village',
      rooms: [],
      npcs: ['npc-1'],
      items: ['item-1'],
      encounters: [],
    };

    const npcs = new Map<string, CampaignNPC>();
    npcs.set('npc-1', npc);

    const items = new Map<string, CampaignItem>();
    items.set('item-1', item);

    const locations = new Map<string, CampaignLocation>();
    locations.set('village-1', location);

    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      npcs,
      items,
      locations,
    });

    expect(campaign.npcs.size).toBe(1);
    expect(campaign.items.size).toBe(1);
    expect(campaign.locations.size).toBe(1);
    expect(campaign.npcs.get('npc-1')).toBe(npc);
    expect(campaign.items.get('item-1')).toBe(item);
    expect(campaign.locations.get('village-1')).toBe(location);
  });

  it('should use default prompts when not provided', () => {
    const campaign = createCampaign({ id: 'test', name: 'Test' });

    expect(campaign.prompts.dmNarration).toContain('Dungeon Master');
    expect(campaign.prompts.roomDescription).toContain('room');
    expect(campaign.prompts.npcDialogue).toContain('NPC');
    expect(campaign.prompts.combatNarration).toContain('combat');
    expect(campaign.prompts.questHook).toContain('quest hook');
  });
});

describe('validateCampaign', () => {
  it('should return valid for a complete campaign', () => {
    const location: CampaignLocation = {
      id: 'start',
      name: 'Start',
      type: 'town',
      description: 'Starting location',
      rooms: [],
      npcs: [],
      items: [],
      encounters: [],
    };

    const locations = new Map<string, CampaignLocation>();
    locations.set('start', location);

    const campaign = createCampaign({
      id: 'valid-campaign',
      name: 'Valid Campaign',
      description: 'A valid campaign',
      author: 'Test Author',
      setting: 'Test Setting',
      startingLocation: 'start',
      locations,
    });

    const result = validateCampaign(campaign);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should return errors for missing required fields', () => {
    // Create a campaign directly without defaults to test validation
    const campaign: Campaign = {
      id: '',
      name: '',
      description: '',
      version: '1.0.0',
      author: '',
      tone: 'serious',
      theme: 'fantasy',
      setting: '',
      startingLocation: '',
      worldTemplate: { regions: [], connections: [] },
      mainQuest: {
        id: 'main-quest',
        name: 'Main Quest',
        description: '',
        type: 'main',
        chapters: [],
        rewards: { xp: 0, gold: 0, items: [], reputation: [] },
      },
      sideQuests: [],
      npcs: new Map(),
      items: new Map(),
      locations: new Map(),
      prompts: {
        dmNarration: '',
        roomDescription: '',
        npcDialogue: '',
        combatNarration: '',
        questHook: '',
      },
      minLevel: 1,
      maxLevel: 20,
      estimatedPlayTime: 0,
      tags: [],
    };

    const result = validateCampaign(campaign);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Campaign must have a valid id');
    expect(result.errors).toContain('Campaign must have a valid name');
    expect(result.errors).toContain('Campaign must have a starting location');
  });

  it('should return warnings for empty optional fields', () => {
    // Create a campaign directly without defaults to test validation
    const campaign: Campaign = {
      id: 'test',
      name: 'Test',
      description: '',
      version: '1.0.0',
      author: '',
      tone: 'serious',
      theme: 'fantasy',
      setting: '',
      startingLocation: 'start',
      worldTemplate: { regions: [], connections: [] },
      mainQuest: {
        id: 'main-quest',
        name: 'Main Quest',
        description: '',
        type: 'main',
        chapters: [],
        rewards: { xp: 0, gold: 0, items: [], reputation: [] },
      },
      sideQuests: [],
      npcs: new Map(),
      items: new Map(),
      locations: new Map(),
      prompts: {
        dmNarration: '',
        roomDescription: '',
        npcDialogue: '',
        combatNarration: '',
        questHook: '',
      },
      minLevel: 1,
      maxLevel: 20,
      estimatedPlayTime: 0,
      tags: [],
    };

    const result = validateCampaign(campaign);

    expect(result.warnings).toContain('Campaign description is empty');
    expect(result.warnings).toContain('Campaign author is not specified');
    expect(result.warnings).toContain('Campaign setting is not specified');
  });

  it('should validate level range', () => {
    const invalidCampaign = createCampaign({
      id: 'test',
      name: 'Test',
      minLevel: 10,
      maxLevel: 5,
      startingLocation: 'start',
    });

    const result = validateCampaign(invalidCampaign);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      'Minimum level (10) cannot be greater than maximum level (5)'
    );
  });

  it('should warn about minimum level below 1', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      minLevel: 0,
      startingLocation: 'start',
    });

    const result = validateCampaign(campaign);

    expect(result.errors).toContain('Minimum level must be at least 1');
  });

  it('should warn about maximum level above 20', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      maxLevel: 25,
      startingLocation: 'start',
    });

    const result = validateCampaign(campaign);

    expect(result.warnings).toContain('Maximum level exceeds 20');
  });

  it('should warn about NPCs referencing undefined locations', () => {
    const npc: CampaignNPC = {
      id: 'npc-1',
      name: 'Wanderer',
      race: 'human',
      role: 'neutral',
      location: 'nowhere',
      dialogue: { greeting: 'Hi', nodes: [] },
      quests: [],
    };

    const npcs = new Map<string, CampaignNPC>();
    npcs.set('npc-1', npc);

    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      npcs,
      startingLocation: 'start',
    });

    const result = validateCampaign(campaign);

    expect(result.warnings).toContain(
      'NPC "Wanderer" references undefined location "nowhere"'
    );
  });

  it('should warn about items referencing undefined locations', () => {
    const item: CampaignItem = {
      id: 'item-1',
      name: 'Lost Sword',
      description: 'A lost sword',
      type: 'weapon',
      rarity: 'rare',
      location: 'nowhere',
    };

    const items = new Map<string, CampaignItem>();
    items.set('item-1', item);

    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      items,
      startingLocation: 'start',
    });

    const result = validateCampaign(campaign);

    expect(result.warnings).toContain(
      'Item "Lost Sword" references undefined location "nowhere"'
    );
  });

  it('should warn about empty NPCs and locations', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      startingLocation: 'start',
    });

    const result = validateCampaign(campaign);

    expect(result.warnings).toContain('Campaign has no NPCs defined');
    expect(result.warnings).toContain('Campaign has no locations defined');
  });
});

describe('getCampaignStats', () => {
  it('should return correct statistics for an empty campaign', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
    });

    const stats = getCampaignStats(campaign);

    expect(stats.totalNPCs).toBe(0);
    expect(stats.totalItems).toBe(0);
    expect(stats.totalLocations).toBe(0);
    expect(stats.totalQuests).toBe(1); // main quest always counts
    expect(stats.totalRegions).toBe(0);
    expect(stats.estimatedHours).toBe(0);
    expect(stats.levelRange).toBe('1-20');
  });

  it('should count NPCs, items, and locations correctly', () => {
    const npcs = new Map<string, CampaignNPC>();
    npcs.set('npc-1', {
      id: 'npc-1',
      name: 'NPC 1',
      race: 'human',
      role: 'merchant',
      location: 'loc-1',
      dialogue: { greeting: '', nodes: [] },
      quests: [],
    });
    npcs.set('npc-2', {
      id: 'npc-2',
      name: 'NPC 2',
      race: 'elf',
      role: 'ally',
      location: 'loc-2',
      dialogue: { greeting: '', nodes: [] },
      quests: [],
    });

    const items = new Map<string, CampaignItem>();
    items.set('item-1', {
      id: 'item-1',
      name: 'Item 1',
      description: '',
      type: 'weapon',
      rarity: 'common',
      location: 'loc-1',
    });
    items.set('item-2', {
      id: 'item-2',
      name: 'Item 2',
      description: '',
      type: 'potion',
      rarity: 'uncommon',
      location: 'loc-2',
    });
    items.set('item-3', {
      id: 'item-3',
      name: 'Item 3',
      description: '',
      type: 'quest',
      rarity: 'rare',
      location: 'loc-1',
    });

    const locations = new Map<string, CampaignLocation>();
    locations.set('loc-1', {
      id: 'loc-1',
      name: 'Location 1',
      type: 'town',
      description: '',
      rooms: [],
      npcs: [],
      items: [],
      encounters: [],
    });
    locations.set('loc-2', {
      id: 'loc-2',
      name: 'Location 2',
      type: 'dungeon',
      description: '',
      rooms: [],
      npcs: [],
      items: [],
      encounters: [],
    });

    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      npcs,
      items,
      locations,
    });

    const stats = getCampaignStats(campaign);

    expect(stats.totalNPCs).toBe(2);
    expect(stats.totalItems).toBe(3);
    expect(stats.totalLocations).toBe(2);
  });

  it('should count side quests correctly', () => {
    const sideQuests: QuestLine[] = [
      {
        id: 'side-1',
        name: 'Side Quest 1',
        description: '',
        type: 'side',
        chapters: [],
        rewards: { xp: 100, gold: 50, items: [], reputation: [] },
      },
      {
        id: 'side-2',
        name: 'Side Quest 2',
        description: '',
        type: 'side',
        chapters: [],
        rewards: { xp: 200, gold: 100, items: [], reputation: [] },
      },
    ];

    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      sideQuests,
    });

    const stats = getCampaignStats(campaign);

    expect(stats.totalQuests).toBe(3); // 1 main + 2 side
  });

  it('should count regions correctly', () => {
    const worldTemplate: WorldTemplate = {
      regions: [
        {
          id: 'region-1',
          name: 'Region 1',
          description: '',
          locations: [],
          encounters: [],
        },
        {
          id: 'region-2',
          name: 'Region 2',
          description: '',
          locations: [],
          encounters: [],
        },
        {
          id: 'region-3',
          name: 'Region 3',
          description: '',
          locations: [],
          encounters: [],
        },
      ],
      connections: [],
    };

    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      worldTemplate,
    });

    const stats = getCampaignStats(campaign);

    expect(stats.totalRegions).toBe(3);
  });

  it('should format level range correctly for single level', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      minLevel: 5,
      maxLevel: 5,
    });

    const stats = getCampaignStats(campaign);

    expect(stats.levelRange).toBe('5');
  });

  it('should format level range correctly for range', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      minLevel: 3,
      maxLevel: 10,
    });

    const stats = getCampaignStats(campaign);

    expect(stats.levelRange).toBe('3-10');
  });

  it('should include estimated play time', () => {
    const campaign = createCampaign({
      id: 'test',
      name: 'Test',
      estimatedPlayTime: 25,
    });

    const stats = getCampaignStats(campaign);

    expect(stats.estimatedHours).toBe(25);
  });
});

describe('Interface Types', () => {
  it('should correctly type QuestLine with chapters', () => {
    const questLine: QuestLine = {
      id: 'quest-1',
      name: 'Test Quest',
      description: 'A test quest',
      type: 'main',
      chapters: [
        {
          id: 'chapter-1',
          name: 'Chapter 1',
          objectives: [
            {
              id: 'obj-1',
              description: 'Kill the goblin',
              type: 'kill',
              target: 'goblin',
              quantity: 5,
              optional: false,
            },
          ],
          npcs: ['npc-1'],
          locations: ['loc-1'],
          storyBeats: [
            {
              id: 'beat-1',
              trigger: 'goblin-killed',
              narration: 'The goblin falls!',
              reveals: ['secret-passage'],
              consequences: ['goblins-hostile'],
            },
          ],
        },
      ],
      rewards: {
        xp: 500,
        gold: 100,
        items: ['sword'],
        reputation: [{ faction: 'village', change: 5 }],
      },
      prerequisites: ['quest-0'],
    };

    expect(questLine.id).toBe('quest-1');
    expect(questLine.type).toBe('main');
    expect(questLine.chapters).toHaveLength(1);
    expect(questLine.chapters[0].objectives).toHaveLength(1);
    expect(questLine.chapters[0].objectives[0].type).toBe('kill');
  });

  it('should correctly type EncounterTable with creatures', () => {
    const encounter: EncounterTable = {
      type: 'wandering',
      creatures: [
        {
          creature: 'goblin',
          quantity: { min: 2, max: 5 },
          conditions: ['nighttime'],
        },
        {
          creature: 'wolf',
          quantity: { min: 1, max: 3 },
        },
      ],
      difficulty: 'medium',
      frequency: 30,
    };

    expect(encounter.type).toBe('wandering');
    expect(encounter.creatures).toHaveLength(2);
    expect(encounter.creatures[0].quantity.min).toBe(2);
    expect(encounter.creatures[0].quantity.max).toBe(5);
  });

  it('should correctly type DialogueTree with nodes', () => {
    const dialogue: DialogueTree = {
      greeting: 'Hello, traveler!',
      nodes: [
        {
          id: 'node-1',
          text: 'What brings you here?',
          responses: [
            {
              text: 'I seek adventure',
              nextNode: 'node-2',
            },
            {
              text: 'Just passing through',
              nextNode: 'node-3',
            },
          ],
          condition: 'quest-available',
          action: 'unlock-quest',
        },
      ],
    };

    expect(dialogue.greeting).toBe('Hello, traveler!');
    expect(dialogue.nodes).toHaveLength(1);
    expect(dialogue.nodes[0].responses).toHaveLength(2);
  });

  it('should correctly type NPCSchedule', () => {
    const schedule = {
      morning: 'at the tavern',
      afternoon: 'working at the forge',
      evening: 'at home',
      night: 'sleeping',
    };

    expect(schedule.morning).toBe('at the tavern');
    expect(schedule.night).toBe('sleeping');
  });

  it('should correctly type CreatureSpawn', () => {
    const spawn: CreatureSpawn = {
      creature: 'dragon',
      quantity: { min: 1, max: 1 },
      conditions: ['boss-encounter', 'level-15-plus'],
    };

    expect(spawn.creature).toBe('dragon');
    expect(spawn.quantity.min).toBe(1);
    expect(spawn.quantity.max).toBe(1);
    expect(spawn.conditions).toHaveLength(2);
  });
});

describe('Export Validation', () => {
  it('should export all required types', () => {
    // Type checking - these should compile without errors
    // CampaignTone and CampaignTheme are type aliases, not runtime values
    const _tone: CampaignTone = 'serious';
    const _theme: CampaignTheme = 'fantasy';

    // Verify interface exports compile correctly
    const _worldTemplate: WorldTemplate = { regions: [], connections: [] };
    const _questLine: QuestLine = {
      id: '',
      name: '',
      description: '',
      type: 'main',
      chapters: [],
      rewards: { xp: 0, gold: 0, items: [], reputation: [] },
    };

    // Verify all exported types compile correctly
    const _campaign: Campaign = {
      id: 'test',
      name: 'Test Campaign',
      description: 'A test campaign',
      version: '1.0.0',
      author: 'Test Author',
      tone: 'heroic',
      theme: 'fantasy',
      setting: 'A fantasy world',
      startingLocation: 'village',
      worldTemplate: { regions: [], connections: [] },
      mainQuest: {
        id: 'main',
        name: 'Main Quest',
        description: '',
        type: 'main',
        chapters: [],
        rewards: { xp: 0, gold: 0, items: [], reputation: [] },
      },
      sideQuests: [],
      npcs: new Map(),
      items: new Map(),
      locations: new Map(),
      prompts: {
        dmNarration: '',
        roomDescription: '',
        npcDialogue: '',
        combatNarration: '',
        questHook: '',
      },
      minLevel: 1,
      maxLevel: 20,
      estimatedPlayTime: 10,
      tags: [],
    };

    // If this compiles, all types are exported correctly
    expect(_tone).toBe('serious');
    expect(_theme).toBe('fantasy');
    expect(_worldTemplate).toBeDefined();
    expect(_questLine).toBeDefined();
    expect(_campaign).toBeDefined();
  });
});