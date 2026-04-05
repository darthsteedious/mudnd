/**
 * Test scenario helpers for Campaign E2E tests.
 * Provides utilities for creating test campaigns, quests, and world state.
 */
import {
  Campaign,
  CampaignStateManager,
  CampaignState,
  createCampaignState,
  QuestLine,
  CampaignNPC,
  CampaignLocation,
} from '@mudnd/campaigns';
import { World, Room } from '@mudnd/core-engine';
import { Player } from '@mudnd/core-engine';
import { Game } from '@mudnd/core-engine';
import type { Item, NPC } from '@mudnd/shared';

/**
 * Creates a simple test campaign.
 */
export function createTestCampaign(): Campaign {
  return {
    id: 'test-campaign',
    name: 'Test Adventure',
    description: 'A simple test campaign for E2E testing',
    version: '1.0.0',
    author: 'Test Suite',
    tone: 'adventure',
    theme: 'fantasy',
    setting: 'A test world for adventurers',
    startingLocation: 'test-village',
    worldTemplate: {
      regions: [
        {
          id: 'test-region',
          name: 'Test Region',
          description: 'A peaceful test region',
          locations: ['test-village', 'test-dungeon'],
          encounters: [],
        },
      ],
      connections: [],
    },
    mainQuest: createTestMainQuest(),
    sideQuests: [createTestSideQuest()],
    npcs: new Map([
      ['test-npc-1', createTestNPC()],
      ['test-npc-2', createTestMerchantNPC()],
    ]),
    items: new Map([
      ['test-item-1', {
        id: 'test-item-1',
        name: 'Test Sword',
        description: 'A simple test sword',
        takeable: true,
      }],
    ]),
    locations: new Map([
      ['test-village', createTestVillageLocation()],
      ['test-dungeon', createTestDungeonLocation()],
    ]),
    prompts: {
      dmNarration: 'You are the DM for a test adventure.',
      roomDescription: 'Describe the test room.',
      npcDialogue: 'Respond as a test NPC.',
      combatNarration: 'Narrate the test combat.',
      questHook: 'Present the test quest.',
    },
    minLevel: 1,
    maxLevel: 5,
    estimatedPlayTime: 1,
    tags: ['test', 'adventure'],
  };
}

/**
 * Creates a test main quest.
 */
export function createTestMainQuest(): QuestLine {
  return {
    id: 'test-main-quest',
    name: 'The Test Quest',
    type: 'main',
    description: 'Complete the test objectives',
    chapters: [
      {
        id: 'chapter-1',
        name: 'Beginning',
        objectives: [
          { id: 'obj-1-1', description: 'Talk to the village elder', type: 'talk', target: 'test-npc-1', quantity: 1, optional: false },
          { id: 'obj-1-2', description: 'Explore the test dungeon', type: 'explore', target: 'test-dungeon', quantity: 1, optional: false },
          { id: 'obj-1-3', description: 'Defeat the test boss', type: 'kill', target: 'test-boss', quantity: 1, optional: false },
        ],
        npcs: ['test-npc-1'],
        locations: ['test-village', 'test-dungeon'],
        storyBeats: [
          { id: 'beat-1', trigger: 'enter:test-village', narration: 'You arrive at the test village.', reveals: [], consequences: [] },
        ],
      },
      {
        id: 'chapter-2',
        name: 'Conclusion',
        objectives: [
          { id: 'obj-2-1', description: 'Return to the village elder', type: 'talk', target: 'test-npc-1', quantity: 1, optional: false },
          { id: 'obj-2-2', description: 'Claim your reward', type: 'explore', target: '', quantity: 1, optional: false },
        ],
        npcs: ['test-npc-1'],
        locations: ['test-village'],
        storyBeats: [],
      },
    ],
    rewards: {
      xp: 1000,
      gold: 100,
      items: ['test-item-1'],
      reputation: [],
    },
    prerequisites: [],
  };
}

/**
 * Creates a test side quest.
 */
export function createTestSideQuest(): QuestLine {
  return {
    id: 'test-side-quest',
    name: 'Fetch the Test Item',
    type: 'side',
    description: 'Retrieve a test item for the merchant',
    chapters: [{
      id: 'side-chapter-1',
      name: 'Fetch Quest',
      objectives: [
        { id: 'side-obj-1', description: 'Talk to the merchant', type: 'talk', target: 'test-npc-2', quantity: 1, optional: false },
        { id: 'side-obj-2', description: 'Find the test item in the dungeon', type: 'fetch', target: 'test-item-1', quantity: 1, optional: false },
        { id: 'side-obj-3', description: 'Return the item to the merchant', type: 'talk', target: 'test-npc-2', quantity: 1, optional: false },
      ],
      npcs: ['test-npc-2'],
      locations: ['test-village', 'test-dungeon'],
      storyBeats: [],
    }],
    rewards: {
      xp: 200,
      gold: 50,
      items: [],
      reputation: [{ faction: 'test-faction', change: 10 }],
    },
    prerequisites: [],
  };
}

/**
 * Creates a test NPC.
 */
export function createTestNPC(): CampaignNPC {
  return {
    id: 'test-npc-1',
    name: 'Village Elder',
    race: 'Human',
    role: 'quest-giver',
    location: 'test-village',
    dialogue: {
      greeting: 'Welcome, adventurer! We need your help.',
      nodes: [
        {
          id: 'quest-start',
          text: 'A terrible evil lurks in the dungeon. Will you help us?',
          responses: [],
        },
        {
          id: 'quest-complete',
          text: 'You have saved our village! Here is your reward.',
          responses: [],
          condition: 'quest-complete:test-main-quest',
        },
      ],
    },
    quests: ['test-main-quest'],
  };
}

/**
 * Creates a test merchant NPC.
 */
export function createTestMerchantNPC(): CampaignNPC {
  return {
    id: 'test-npc-2',
    name: 'Test Merchant',
    race: 'Human',
    role: 'merchant',
    location: 'test-village',
    dialogue: {
      greeting: 'Looking for something special?',
      nodes: [
        {
          id: 'trade',
          text: 'I have various items for sale.',
          responses: [],
        },
        {
          id: 'side-quest',
          text: 'Could you find my lost item in the dungeon?',
          responses: [],
          condition: 'has-quest:test-side-quest',
        },
      ],
    },
    quests: ['test-side-quest'],
  };
}

/**
 * Creates a test village location.
 */
export function createTestVillageLocation(): CampaignLocation {
  return {
    id: 'test-village',
    name: 'Test Village',
    type: 'town',
    description: 'A peaceful test village',
    rooms: ['village-square', 'village-inn', 'village-shop'],
    npcs: ['test-npc-1', 'test-npc-2'],
    items: [],
    encounters: [],
  };
}

/**
 * Creates a test dungeon location.
 */
export function createTestDungeonLocation(): CampaignLocation {
  return {
    id: 'test-dungeon',
    name: 'Test Dungeon',
    type: 'dungeon',
    description: 'A dangerous test dungeon',
    rooms: ['dungeon-entrance', 'dungeon-hall', 'dungeon-boss-room'],
    npcs: [],
    items: ['test-item-1'],
    encounters: ['test-encounter'],
  };
}

/**
 * Creates a test world with campaign locations.
 */
export function createTestWorld(): {
  world: World;
  rooms: Record<string, Room>;
} {
  const rooms: Record<string, Room> = {
    'village-square': new Room({
      id: 'village-square',
      name: 'Village Square',
      description: 'The central square of the test village.',
    }),
    'village-inn': new Room({
      id: 'village-inn',
      name: 'Village Inn',
      description: 'A cozy inn with a warm fireplace.',
    }),
    'village-shop': new Room({
      id: 'village-shop',
      name: 'Village Shop',
      description: 'A small shop selling various goods.',
    }),
    'dungeon-entrance': new Room({
      id: 'dungeon-entrance',
      name: 'Dungeon Entrance',
      description: 'The entrance to the test dungeon.',
    }),
    'dungeon-hall': new Room({
      id: 'dungeon-hall',
      name: 'Dungeon Hall',
      description: 'A long dark hallway.',
    }),
    'dungeon-boss-room': new Room({
      id: 'dungeon-boss-room',
      name: 'Boss Room',
      description: 'A large chamber with a menacing presence.',
    }),
  };

  // Add items to rooms
  rooms['dungeon-boss-room'].addItem({
    id: 'test-item-1',
    name: 'Test Sword',
    description: 'A powerful test sword',
    takeable: true,
  });

  // Add NPCs to rooms
  rooms['village-square'].addNPC({
    id: 'test-npc-1',
    name: 'Village Elder',
    description: 'An old wise villager',
    dialogue: ['Welcome, adventurer!'],
  });
  rooms['village-square'].addNPC({
    id: 'test-npc-2',
    name: 'Test Merchant',
    description: 'A traveling merchant',
    dialogue: ['Looking for something special?'],
  });

  const world = new World('test-world', 'Test World', Object.values(rooms));

  // Connect rooms
  world.connectRooms('village-square', 'north', 'village-inn');
  world.connectRooms('village-square', 'east', 'village-shop');
  world.connectRooms('village-square', 'south', 'dungeon-entrance');
  world.connectRooms('dungeon-entrance', 'south', 'dungeon-hall');
  world.connectRooms('dungeon-hall', 'south', 'dungeon-boss-room');

  return { world, rooms };
}

/**
 * Creates a test game instance with campaign state.
 */
export function createTestGameWithCampaign(): {
  game: Game;
  world: World;
  player: Player;
  campaign: Campaign;
  campaignState: CampaignState;
  stateManager: CampaignStateManager;
} {
  const { world, rooms } = createTestWorld();
  const campaign = createTestCampaign();
  const stateManager = new CampaignStateManager();
  const campaignState = stateManager.createInitialState(campaign.id);

  const player = new Player({
    id: 'test-player',
    name: 'Test Hero',
    currentRoomId: 'village-square',
  });

  const game = new Game(world, player);

  return {
    game,
    world,
    player,
    campaign,
    campaignState,
    stateManager,
  };
}

/**
 * Simulates completing an objective.
 */
export function completeObjective(
  stateManager: CampaignStateManager,
  state: CampaignState,
  objectiveId: string
): CampaignState {
  return stateManager.completeObjective(state, objectiveId);
}

/**
 * Simulates visiting a location.
 */
export function visitLocation(
  stateManager: CampaignStateManager,
  state: CampaignState,
  locationId: string
): CampaignState {
  return stateManager.visitLocation(state, locationId);
}

/**
 * Simulates meeting an NPC.
 */
export function meetNPC(
  stateManager: CampaignStateManager,
  state: CampaignState,
  npcId: string
): CampaignState {
  return stateManager.meetNPC(state, npcId);
}

/**
 * Simulates acquiring an item.
 */
export function acquireItem(
  stateManager: CampaignStateManager,
  state: CampaignState,
  itemId: string
): CampaignState {
  return stateManager.acquireItem(state, itemId);
}

/**
 * Simulates using an item.
 */
export function useItem(
  stateManager: CampaignStateManager,
  state: CampaignState,
  itemId: string
): CampaignState {
  return stateManager.useItem(state, itemId);
}

/**
 * Simulates starting a quest.
 */
export function startQuest(
  stateManager: CampaignStateManager,
  state: CampaignState,
  questId: string
): CampaignState {
  return stateManager.startQuest(state, questId);
}

/**
 * Simulates completing a quest.
 */
export function completeQuest(
  stateManager: CampaignStateManager,
  state: CampaignState,
  questId: string
): CampaignState {
  return stateManager.completeQuest(state, questId);
}

/**
 * Simulates making a choice.
 */
export function makeChoice(
  stateManager: CampaignStateManager,
  state: CampaignState,
  choiceId: string,
  choice: string
): CampaignState {
  return stateManager.makeChoice(state, choiceId, choice);
}

/**
 * Checks if a quest is complete.
 */
export function isQuestComplete(state: CampaignState, questId: string): boolean {
  return state.completedQuests.includes(questId);
}

/**
 * Gets the current chapter of a quest.
 */
export function getCurrentChapter(state: CampaignState, questId: string): string {
  return state.currentChapter;
}

/**
 * Checks campaign completion percentage.
 */
export function getCompletionPercentage(
  stateManager: CampaignStateManager,
  state: CampaignState,
  campaign: Campaign
): number {
  const allQuests = [campaign.mainQuest, ...campaign.sideQuests];
  return stateManager.getCompletionPercentage(state, allQuests);
}