/**
 * E2E Tests for Campaign System
 * Tests campaign loading, quest tracking, NPC interactions, item management, and state persistence.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  CampaignStateManager,
  createCampaignState,
} from '@mudnd/campaigns';
import {
  createTestCampaign,
  createTestMainQuest,
  createTestSideQuest,
  createTestGameWithCampaign,
  createTestWorld,
  completeObjective,
  visitLocation,
  meetNPC,
  acquireItem,
  useItem,
  startQuest,
  completeQuest,
  makeChoice,
  isQuestComplete,
  getCurrentChapter,
  getCompletionPercentage,
} from './scenarios/campaign';

describe('E2E: Campaign - Loading', () => {
  it('should load campaign correctly', () => {
    const campaign = createTestCampaign();

    expect(campaign.id).toBe('test-campaign');
    expect(campaign.name).toBe('Test Adventure');
    expect(campaign.startingLocation).toBe('test-village');
    expect(campaign.mainQuest).toBeDefined();
    expect(campaign.sideQuests).toHaveLength(1);
    expect(campaign.npcs.size).toBe(2);
    expect(campaign.locations.size).toBe(2);
  });

  it('should create initial campaign state', () => {
    const campaign = createTestCampaign();
    const state = createCampaignState(campaign.id);

    expect(state.campaignId).toBe('test-campaign');
    expect(state.currentChapter).toBe('chapter-1');
    expect(state.currentLocation).toBe('');
    expect(state.completedObjectives).toEqual([]);
    expect(state.completedQuests).toEqual([]);
    expect(state.visitedLocations.size).toBe(0);
    expect(state.discoveredSecrets.size).toBe(0);
  });

  it('should initialize state manager correctly', () => {
    const stateManager = new CampaignStateManager();
    const state = stateManager.createInitialState('test-campaign');

    expect(state.campaignId).toBe('test-campaign');
    expect(state.stats.questsCompleted).toBe(0);
    expect(state.stats.locationsVisited).toBe(0);
    expect(state.stats.npcsMet).toBe(0);
  });

  it('should load campaign world correctly', () => {
    const { world, rooms } = createTestWorld();

    expect(world.getAllRooms()).toHaveLength(6);
    expect(rooms['village-square']).toBeDefined();
    expect(rooms['dungeon-entrance']).toBeDefined();
    expect(rooms['dungeon-boss-room']).toBeDefined();

    // Check connections
    const squareExits = rooms['village-square'].exits;
    expect(squareExits).toHaveLength(3);
  });
});

describe('E2E: Campaign - Quest Objectives', () => {
  let stateManager: CampaignStateManager;
  let state: ReturnType<CampaignStateManager['createInitialState']>;

  beforeEach(() => {
    stateManager = new CampaignStateManager();
    state = stateManager.createInitialState('test-campaign');
  });

  it('should track quest objectives', () => {
    const mainQuest = createTestMainQuest();
    const chapter1 = mainQuest.chapters[0];
    if (!chapter1) throw new Error('No chapter found');

    // Start quest
    state = startQuest(stateManager, state, mainQuest.id);

    // Complete objectives
    state = completeObjective(stateManager, state, 'obj-1-1');
    expect(state.completedObjectives).toContain('obj-1-1');

    state = completeObjective(stateManager, state, 'obj-1-2');
    expect(state.completedObjectives).toContain('obj-1-2');
  });

  it('should not duplicate completed objectives', () => {
    state = completeObjective(stateManager, state, 'obj-1-1');
    state = completeObjective(stateManager, state, 'obj-1-1');
    state = completeObjective(stateManager, state, 'obj-1-1');

    const count = state.completedObjectives.filter(id => id === 'obj-1-1').length;
    expect(count).toBe(1);
  });

  it('should track quest progress', () => {
    const mainQuest = createTestMainQuest();

    state = startQuest(stateManager, state, mainQuest.id);

    const progress = stateManager.getQuestProgress(state, mainQuest.id);
    expect(progress.status).toBe('in-progress');
    expect(progress.objectivesCompleted).toEqual([]);
  });

  it('should complete quest when all objectives done', () => {
    const mainQuest = createTestMainQuest();

    // Start quest
    state = startQuest(stateManager, state, mainQuest.id);

    // Complete chapter 1 objectives
    state = completeObjective(stateManager, state, 'obj-1-1');
    state = completeObjective(stateManager, state, 'obj-1-2');
    state = completeObjective(stateManager, state, 'obj-1-3');

    // Complete chapter 2 objectives
    state = completeObjective(stateManager, state, 'obj-2-1');
    state = completeObjective(stateManager, state, 'obj-2-2');

    // Complete quest
    state = completeQuest(stateManager, state, mainQuest.id);

    expect(isQuestComplete(state, mainQuest.id)).toBe(true);
    expect(state.stats.questsCompleted).toBe(1);
  });

  it('should track side quests separately', () => {
    const mainQuest = createTestMainQuest();
    const sideQuest = createTestSideQuest();

    state = startQuest(stateManager, state, mainQuest.id);
    state = startQuest(stateManager, state, sideQuest.id);

    // Complete side quest
    state = completeObjective(stateManager, state, 'side-obj-1');
    state = completeObjective(stateManager, state, 'side-obj-2');
    state = completeObjective(stateManager, state, 'side-obj-3');
    state = completeQuest(stateManager, state, sideQuest.id);

    expect(isQuestComplete(state, sideQuest.id)).toBe(true);
    expect(isQuestComplete(state, mainQuest.id)).toBe(false);

    state = completeQuest(stateManager, state, mainQuest.id);
    expect(isQuestComplete(state, mainQuest.id)).toBe(true);
  });

  it('should handle failed quests', () => {
    const mainQuest = createTestMainQuest();

    state = startQuest(stateManager, state, mainQuest.id);
    state = stateManager.failQuest(state, mainQuest.id);

    expect(state.failedQuests).toContain(mainQuest.id);
    expect(isQuestComplete(state, mainQuest.id)).toBe(false);
  });
});

describe('E2E: Campaign - NPC Interactions', () => {
  let stateManager: CampaignStateManager;
  let state: ReturnType<CampaignStateManager['createInitialState']>;

  beforeEach(() => {
    stateManager = new CampaignStateManager();
    state = stateManager.createInitialState('test-campaign');
  });

  it('should track meeting NPCs', () => {
    state = meetNPC(stateManager, state, 'test-npc-1');

    expect(state.npcRelationships.has('test-npc-1')).toBe(true);
    expect(state.stats.npcsMet).toBe(1);

    const npcState = state.npcRelationships.get('test-npc-1');
    expect(npcState?.status).toBe('met');
    expect(npcState?.interactions).toBe(1);
  });

  it('should not double-count NPC meetings', () => {
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = meetNPC(stateManager, state, 'test-npc-1');

    expect(state.stats.npcsMet).toBe(1);
  });

  it('should update NPC relationships', () => {
    state = meetNPC(stateManager, state, 'test-npc-1');

    // Improve relationship
    state = stateManager.updateRelationship(state, 'test-npc-1', 10);
    let npcState = state.npcRelationships.get('test-npc-1');
    expect(npcState?.relationship).toBe(10);

    // Worsen relationship
    state = stateManager.updateRelationship(state, 'test-npc-1', -5);
    npcState = state.npcRelationships.get('test-npc-1');
    expect(npcState?.relationship).toBe(5);
  });

  it('should cap relationships at bounds', () => {
    state = meetNPC(stateManager, state, 'test-npc-1');

    // Test upper bound
    state = stateManager.updateRelationship(state, 'test-npc-1', 150);
    let npcState = state.npcRelationships.get('test-npc-1');
    expect(npcState?.relationship).toBe(100);

    // Test lower bound
    state = stateManager.updateRelationship(state, 'test-npc-1', -250);
    npcState = state.npcRelationships.get('test-npc-1');
    expect(npcState?.relationship).toBe(-100);
  });

  it('should set NPC status', () => {
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = stateManager.setNPCStatus(state, 'test-npc-1', 'friendly');

    const npcState = state.npcRelationships.get('test-npc-1');
    expect(npcState?.status).toBe('friendly');
  });

  it('should track NPC flags', () => {
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = stateManager.setNPCFlag(state, 'test-npc-1', 'quest-completed');

    expect(state.npcFlags.has('test-npc-1')).toBe(true);
    const flags = state.npcFlags.get('test-npc-1');
    expect(flags?.has('quest-completed')).toBe(true);
  });
});

describe('E2E: Campaign - Items', () => {
  let stateManager: CampaignStateManager;
  let state: ReturnType<CampaignStateManager['createInitialState']>;

  beforeEach(() => {
    stateManager = new CampaignStateManager();
    state = stateManager.createInitialState('test-campaign');
  });

  it('should track acquired items', () => {
    state = acquireItem(stateManager, state, 'test-item-1');

    expect(state.acquiredItems.has('test-item-1')).toBe(true);
    expect(state.stats.itemsCollected).toBe(1);
  });

  it('should not double-count item acquisitions', () => {
    state = acquireItem(stateManager, state, 'test-item-1');
    state = acquireItem(stateManager, state, 'test-item-1');

    expect(state.stats.itemsCollected).toBe(1);
  });

  it('should track used items', () => {
    state = acquireItem(stateManager, state, 'test-item-1');
    state = useItem(stateManager, state, 'test-item-1');

    expect(state.usedItems.has('test-item-1')).toBe(true);
    expect(stateManager.hasItem(state, 'test-item-1')).toBe(false);
  });

  it('should not use unacquired items', () => {
    state = useItem(stateManager, state, 'test-item-1');

    expect(state.usedItems.has('test-item-1')).toBe(false);
  });

  it('should check item possession correctly', () => {
    expect(stateManager.hasItem(state, 'test-item-1')).toBe(false);

    state = acquireItem(stateManager, state, 'test-item-1');
    expect(stateManager.hasItem(state, 'test-item-1')).toBe(true);

    state = useItem(stateManager, state, 'test-item-1');
    expect(stateManager.hasItem(state, 'test-item-1')).toBe(false);
  });
});

describe('E2E: Campaign - World State Persistence', () => {
  let stateManager: CampaignStateManager;
  let state: ReturnType<CampaignStateManager['createInitialState']>;

  beforeEach(() => {
    stateManager = new CampaignStateManager();
    state = stateManager.createInitialState('test-campaign');
  });

  it('should track visited locations', () => {
    state = visitLocation(stateManager, state, 'test-village');

    expect(state.visitedLocations.has('test-village')).toBe(true);
    expect(state.stats.locationsVisited).toBe(1);
    expect(state.currentLocation).toBe('test-village');
  });

  it('should not double-count visited locations', () => {
    state = visitLocation(stateManager, state, 'test-village');
    state = visitLocation(stateManager, state, 'test-village');

    expect(state.stats.locationsVisited).toBe(1);
  });

  it('should update current location on revisit', () => {
    state = visitLocation(stateManager, state, 'test-village');
    state = visitLocation(stateManager, state, 'test-dungeon');
    state = visitLocation(stateManager, state, 'test-village');

    expect(state.currentLocation).toBe('test-village');
    expect(state.visitedLocations.size).toBe(2);
  });

  it('should track discovered secrets', () => {
    state = stateManager.addConsequence(state, 'secret-door-found');

    expect(state.consequences.has('secret-door-found')).toBe(true);
    expect(stateManager.hasConsequence(state, 'secret-door-found')).toBe(true);
  });

  it('should track unlocked regions', () => {
    state = stateManager.unlockRegion(state, 'crystal-mountains');

    expect(state.unlockedRegions.has('crystal-mountains')).toBe(true);
  });

  it('should serialize and deserialize state', () => {
    // Set up state
    state = visitLocation(stateManager, state, 'test-village');
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = acquireItem(stateManager, state, 'test-item-1');
    state = completeObjective(stateManager, state, 'obj-1-1');

    // Serialize
    const serialized = stateManager.serialize(state);

    // Deserialize
    const restored = stateManager.deserialize(serialized);

    expect(restored.campaignId).toBe(state.campaignId);
    expect(restored.currentLocation).toBe('test-village');
    expect(restored.visitedLocations.has('test-village')).toBe(true);
    expect(restored.npcRelationships.has('test-npc-1')).toBe(true);
    expect(restored.acquiredItems.has('test-item-1')).toBe(true);
    expect(restored.completedObjectives).toContain('obj-1-1');
  });

  it('should track game time', () => {
    state = stateManager.advanceTime(state, 2, 30);

    expect(state.gameTime.day).toBe(1);
    expect(state.gameTime.hour).toBe(10); // 8 + 2
    expect(state.gameTime.minute).toBe(30);

    // Advance past midnight
    state = stateManager.advanceTime(state, 16, 0);

    expect(state.gameTime.day).toBe(2); // Next day
    expect(state.gameTime.hour).toBe(2); // 10 + 16 = 26, mod 24 = 2
  });

  it('should track player choices', () => {
    state = makeChoice(stateManager, state, 'save-village-choice', 'save');

    expect(state.choices.get('save-village-choice')).toBe('save');

    // Can retrieve choice later
    const choice = stateManager.getChoice(state, 'save-village-choice');
    expect(choice).toBe('save');
  });
});

describe('E2E: Campaign - Completion', () => {
  let stateManager: CampaignStateManager;
  let state: ReturnType<CampaignStateManager['createInitialState']>;
  let campaign: ReturnType<typeof createTestCampaign>;

  beforeEach(() => {
    stateManager = new CampaignStateManager();
    state = stateManager.createInitialState('test-campaign');
    campaign = createTestCampaign();
  });

  it('should calculate completion percentage', () => {
    // Initial state
    let percentage = getCompletionPercentage(stateManager, state, campaign);
    expect(percentage).toBe(0);

    // Complete some objectives
    state = completeObjective(stateManager, state, 'obj-1-1');
    percentage = getCompletionPercentage(stateManager, state, campaign);
    expect(percentage).toBeGreaterThan(0);

    // Complete all objectives
    state = completeObjective(stateManager, state, 'obj-1-2');
    state = completeObjective(stateManager, state, 'obj-1-3');
    state = completeObjective(stateManager, state, 'obj-2-1');
    state = completeObjective(stateManager, state, 'obj-2-2');
    state = completeObjective(stateManager, state, 'side-obj-1');
    state = completeObjective(stateManager, state, 'side-obj-2');
    state = completeObjective(stateManager, state, 'side-obj-3');

    percentage = getCompletionPercentage(stateManager, state, campaign);
    expect(percentage).toBe(100);
  });

  it('should track campaign statistics', () => {
    state = visitLocation(stateManager, state, 'test-village');
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = acquireItem(stateManager, state, 'test-item-1');

    const stats = stateManager.getStats(state);

    expect(stats.locationsVisited).toBe(1);
    expect(stats.npcsMet).toBe(1);
    expect(stats.itemsCollected).toBe(1);
  });

  it('should detect campaign completion', () => {
    // Complete main quest
    state = startQuest(stateManager, state, campaign.mainQuest.id);
    state = completeObjective(stateManager, state, 'obj-1-1');
    state = completeObjective(stateManager, state, 'obj-1-2');
    state = completeObjective(stateManager, state, 'obj-1-3');
    state = completeObjective(stateManager, state, 'obj-2-1');
    state = completeObjective(stateManager, state, 'obj-2-2');
    state = completeQuest(stateManager, state, campaign.mainQuest.id);

    // Check completion
    expect(isQuestComplete(state, campaign.mainQuest.id)).toBe(true);
    expect(state.stats.questsCompleted).toBe(1);
  });

  it('should handle campaign replay through serialization', () => {
    // Set up initial state
    state = visitLocation(stateManager, state, 'test-village');
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = startQuest(stateManager, state, campaign.mainQuest.id);

    // Save state
    const savedState = stateManager.serialize(state);

    // Create new state (simulating new session)
    const newState = stateManager.deserialize(savedState);

    // Verify state is restored
    expect(newState.currentLocation).toBe('test-village');
    expect(newState.visitedLocations.has('test-village')).toBe(true);
    expect(newState.npcRelationships.has('test-npc-1')).toBe(true);
    expect(stateManager.getQuestProgress(newState, campaign.mainQuest.id).status).toBe('in-progress');
  });
});

describe('E2E: Campaign - Game Integration', () => {
  it('should integrate campaign with game world', () => {
    const { game, player, campaign, campaignState, stateManager } = createTestGameWithCampaign();

    // Verify game is set up correctly
    expect(game.state).toBe('playing');
    expect(player.currentRoomId).toBe('village-square');

    // Verify campaign is loaded
    expect(campaign.id).toBe('test-campaign');
    expect(campaignState.campaignId).toBe('test-campaign');
  });

  it('should track player progress through commands', () => {
    const { game, player, stateManager, campaignState } = createTestGameWithCampaign();
    let state = campaignState;

    // Player enters dungeon
    game.processCommand('go south'); // village-square -> dungeon-entrance
    state = visitLocation(stateManager, state, 'dungeon-entrance');
    expect(state.visitedLocations.has('dungeon-entrance')).toBe(true);

    // Player explores dungeon
    game.processCommand('go south'); // dungeon-entrance -> dungeon-hall
    state = visitLocation(stateManager, state, 'dungeon-hall');
    game.processCommand('go south'); // dungeon-hall -> dungeon-boss-room
    state = visitLocation(stateManager, state, 'dungeon-boss-room');

    expect(state.stats.locationsVisited).toBe(3);
  });

  it('should persist world state across sessions', () => {
    const { stateManager, campaignState } = createTestGameWithCampaign();
    let state = campaignState;

    // Make progress
    state = visitLocation(stateManager, state, 'test-village');
    state = meetNPC(stateManager, state, 'test-npc-1');
    state = acquireItem(stateManager, state, 'test-item-1');

    // Save
    const saved = stateManager.serialize(state);

    // Restore in new session
    const restored = stateManager.deserialize(saved);

    expect(restored.visitedLocations.has('test-village')).toBe(true);
    expect(restored.npcRelationships.has('test-npc-1')).toBe(true);
    expect(restored.acquiredItems.has('test-item-1')).toBe(true);
  });
});