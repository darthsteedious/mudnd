/**
 * Tests for StoryArcAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  StoryArcAgent,
  type StoryEvent,
  type StoryArc,
  type NPCMemory,
  type QuestProgress,
  type LocationState,
  type Interaction,
  type StoryArcCheck,
  type StoryIssue,
} from './StoryArcAgent';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { COHERENCE_CHECK_TEMPLATE } from '../prompts/templates/validation';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('StoryArcAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: StoryArcAgent;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([COHERENCE_CHECK_TEMPLATE]);
    agent = new StoryArcAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create an instance with required parameters', () => {
      const testAgent = new StoryArcAgent(client, builder);
      expect(testAgent).toBeInstanceOf(StoryArcAgent);
    });

    it('should accept a custom model name', () => {
      const testAgent = new StoryArcAgent(client, builder, 'mistral');
      expect(testAgent).toBeInstanceOf(StoryArcAgent);
    });
  });

  describe('createArc', () => {
    it('should create a new story arc with default values', () => {
      const arc = agent.createArc('test-arc', 'Test Arc');

      expect(arc.id).toBe('test-arc');
      expect(arc.name).toBe('Test Arc');
      expect(arc.events).toEqual([]);
      expect(arc.npcs.size).toBe(0);
      expect(arc.quests.size).toBe(0);
      expect(arc.locations.size).toBe(0);
      expect(arc.createdAt).toBeInstanceOf(Date);
      expect(arc.updatedAt).toBeInstanceOf(Date);
    });

    it('should create unique arc instances', () => {
      const arc1 = agent.createArc('arc-1', 'First Arc');
      const arc2 = agent.createArc('arc-2', 'Second Arc');

      expect(arc1.id).not.toBe(arc2.id);
      expect(arc1.name).not.toBe(arc2.name);
    });
  });

  describe('recordEvent', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should add event to arc events array', () => {
      const event: StoryEvent = {
        id: 'evt-1',
        type: 'combat',
        description: 'Hero fights goblin',
        participants: ['Hero', 'Goblin'],
        location: 'forest',
        timestamp: new Date(),
        consequences: ['Goblin fled'],
      };

      const updatedArc = agent.recordEvent(arc, event);

      expect(updatedArc.events.length).toBe(1);
      expect(updatedArc.events[0]).toEqual(event);
    });

    it('should preserve existing events when adding new event', () => {
      const event1: StoryEvent = {
        id: 'evt-1',
        type: 'travel',
        description: 'Hero travels to village',
        participants: ['Hero'],
        location: 'village',
        timestamp: new Date(),
        consequences: [],
      };

      const event2: StoryEvent = {
        id: 'evt-2',
        type: 'dialogue',
        description: 'Hero talks to blacksmith',
        participants: ['Hero', 'Blacksmith'],
        location: 'village',
        timestamp: new Date(),
        consequences: [],
      };

      const arc1 = agent.recordEvent(arc, event1);
      const arc2 = agent.recordEvent(arc1, event2);

      expect(arc2.events.length).toBe(2);
      expect(arc2.events[0]).toEqual(event1);
      expect(arc2.events[1]).toEqual(event2);
    });

    it('should mark NPC as killed on death event', () => {
      // First add the NPC
      const npcMemory: NPCMemory = {
        name: 'Goblin',
        interactions: [],
        relationship: 'hostile',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npcMemory);

      const deathEvent: StoryEvent = {
        id: 'evt-1',
        type: 'death',
        description: 'Hero kills Goblin',
        participants: ['Hero', 'Goblin'],
        location: 'forest',
        timestamp: new Date(),
        consequences: ['Goblin is dead'],
      };

      const updatedArc = agent.recordEvent(arc, deathEvent);

      const goblinMemory = updatedArc.npcs.get('Goblin');
      expect(goblinMemory?.killed).toBe(true);
      expect(goblinMemory?.killedBy).toBe('Hero');
    });

    it('should mark location as visited on travel event', () => {
      const travelEvent: StoryEvent = {
        id: 'evt-1',
        type: 'travel',
        description: 'Hero travels to castle',
        participants: ['Hero'],
        location: 'castle',
        timestamp: new Date(),
        consequences: [],
      };

      const updatedArc = agent.recordEvent(arc, travelEvent);

      const location = updatedArc.locations.get('castle');
      expect(location?.visited).toBe(true);
      expect(location?.visitedDate).toBeInstanceOf(Date);
    });

    it('should mark location as destroyed when consequence mentions it', () => {
      // First add the location
      const location: LocationState = {
        id: 'village',
        name: 'Village',
        visited: true,
      };
      arc = agent.addLocation(arc, location);

      const destructionEvent: StoryEvent = {
        id: 'evt-1',
        type: 'combat',
        description: 'Dragon attacks village',
        participants: ['Dragon', 'Villagers'],
        location: 'village',
        timestamp: new Date(),
        consequences: ['Village was destroyed by fire'],
      };

      const updatedArc = agent.recordEvent(arc, destructionEvent);

      const villageLocation = updatedArc.locations.get('village');
      expect(villageLocation?.destroyed).toBe(true);
      expect(villageLocation?.destroyedReason).toBe('Village was destroyed by fire');
    });
  });

  describe('getNPCMemory', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should return NPC memory if exists', () => {
      const npcMemory: NPCMemory = {
        name: 'Blacksmith',
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npcMemory);

      const result = agent.getNPCMemory(arc, 'Blacksmith');

      expect(result).toEqual(npcMemory);
    });

    it('should return undefined for non-existent NPC', () => {
      const result = agent.getNPCMemory(arc, 'Unknown');

      expect(result).toBeUndefined();
    });
  });

  describe('updateNPCRelationship', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should create new NPC with relationship on first interaction', () => {
      const updatedArc = agent.updateNPCRelationship(arc, 'Merchant', 1);

      const npc = updatedArc.npcs.get('Merchant');
      expect(npc?.relationship).toBe('friendly');
    });

    it('should change relationship from neutral to friendly', () => {
      const npcMemory: NPCMemory = {
        name: 'Merchant',
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npcMemory);

      const updatedArc = agent.updateNPCRelationship(arc, 'Merchant', 1);

      const npc = updatedArc.npcs.get('Merchant');
      expect(npc?.relationship).toBe('friendly');
    });

    it('should change relationship from neutral to hostile', () => {
      const npcMemory: NPCMemory = {
        name: 'Bandit',
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npcMemory);

      const updatedArc = agent.updateNPCRelationship(arc, 'Bandit', -1);

      const npc = updatedArc.npcs.get('Bandit');
      expect(npc?.relationship).toBe('hostile');
    });

    it('should clamp relationship values', () => {
      const npcMemory: NPCMemory = {
        name: 'Test',
        interactions: [],
        relationship: 'hostile',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npcMemory);

      // Try to push beyond limits
      const updatedArc = agent.updateNPCRelationship(arc, 'Test', -10);

      const npc = updatedArc.npcs.get('Test');
      expect(npc?.relationship).toBe('hostile');
    });
  });

  describe('isLocationDestroyed', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should return true for destroyed location', () => {
      const location: LocationState = {
        id: 'ruins',
        name: 'Ancient Ruins',
        visited: true,
        destroyed: true,
        destroyedDate: new Date(),
        destroyedReason: 'Earthquake',
      };
      arc = agent.addLocation(arc, location);

      expect(agent.isLocationDestroyed(arc, 'ruins')).toBe(true);
    });

    it('should return false for intact location', () => {
      const location: LocationState = {
        id: 'village',
        name: 'Village',
        visited: true,
      };
      arc = agent.addLocation(arc, location);

      expect(agent.isLocationDestroyed(arc, 'village')).toBe(false);
    });

    it('should return false for unknown location', () => {
      expect(agent.isLocationDestroyed(arc, 'unknown')).toBe(false);
    });
  });

  describe('getQuestProgress', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should return quest progress if exists', () => {
      const quest: QuestProgress = {
        id: 'main-quest',
        name: 'Save the Kingdom',
        status: 'in-progress',
        objectives: [
          { id: 'obj-1', description: 'Find the sword', completed: true },
          { id: 'obj-2', description: 'Defeat the dragon', completed: false },
        ],
      };
      arc = agent.addQuest(arc, quest);

      const result = agent.getQuestProgress(arc, 'main-quest');

      expect(result).toEqual(quest);
    });

    it('should return undefined for non-existent quest', () => {
      const result = agent.getQuestProgress(arc, 'unknown');

      expect(result).toBeUndefined();
    });
  });

  describe('validate', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should approve consistent content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found. The content is consistent.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: StoryArcCheck = {
        content: 'The player enters the tavern and talks to the innkeeper.',
        arc,
        proposedAction: 'dialogue',
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(true);
      expect(result.issues).toEqual([]);
    });

    it('should reject content with dead NPC performing actions', async () => {
      // Add a dead NPC
      const npcMemory: NPCMemory = {
        name: 'Grishnak',
        interactions: [],
        relationship: 'hostile',
        questsGiven: [],
        killed: true,
        killedDate: new Date('2024-01-10'),
      };
      arc = agent.addNPC(arc, npcMemory);

      const check: StoryArcCheck = {
        content: 'Grishnak greets the party warmly.',
        arc,
        proposedAction: 'dialogue',
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues[0].type).toBe('npc-dead');
      expect(result.issues[0].entity).toBe('Grishnak');
    });

    it('should reject content referencing destroyed location', async () => {
      // Add a destroyed location
      const location: LocationState = {
        id: 'village',
        name: 'Village',
        visited: true,
        destroyed: true,
        destroyedDate: new Date('2024-01-10'),
        destroyedReason: 'Dragon attack',
      };
      arc = agent.addLocation(arc, location);

      const check: StoryArcCheck = {
        content: 'The player enters the village to buy supplies.',
        arc,
        proposedAction: 'travel',
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues[0].type).toBe('location-destroyed');
    });

    it('should warn about relationship contradictions', async () => {
      // Add a hostile NPC
      const npcMemory: NPCMemory = {
        name: 'Bandit',
        interactions: [],
        relationship: 'hostile',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npcMemory);

      const check: StoryArcCheck = {
        content: 'The Bandit helps the player cross the river.',
        arc,
        proposedAction: 'travel',
      };

      const result = await agent.validate(check);

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some((i) => i.type === 'relationship-contradiction')).toBe(true);
    });

    it('should warn about already completed quest', async () => {
      // Add a completed quest
      const quest: QuestProgress = {
        id: 'quest-1',
        name: 'Fetch the Amulet',
        status: 'completed',
        objectives: [{ id: 'obj-1', description: 'Find amulet', completed: true }],
        completedDate: new Date(),
      };
      arc = agent.addQuest(arc, quest);

      const check: StoryArcCheck = {
        content: 'The player accepts the Fetch the Amulet quest.',
        arc,
        proposedAction: 'quest',
      };

      const result = await agent.validate(check);

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some((i) => i.type === 'quest-incomplete')).toBe(true);
    });

    it('should include suggestions for fixing issues', async () => {
      const npcMemory: NPCMemory = {
        name: 'Deadman',
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
        killed: true,
        killedDate: new Date(),
      };
      arc = agent.addNPC(arc, npcMemory);

      const check: StoryArcCheck = {
        content: 'Deadman says hello to the party.',
        arc,
        proposedAction: 'dialogue',
      };

      const result = await agent.validate(check);

      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.suggestions[0]).toContain('Deadman');
    });
  });

  describe('addQuest', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should add quest to arc', () => {
      const quest: QuestProgress = {
        id: 'quest-1',
        name: 'Main Quest',
        status: 'not-started',
        objectives: [],
      };

      const updatedArc = agent.addQuest(arc, quest);

      expect(updatedArc.quests.size).toBe(1);
      expect(updatedArc.quests.get('quest-1')).toEqual(quest);
    });
  });

  describe('updateQuestProgress', () => {
    let arc: StoryArc;
    let quest: QuestProgress;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
      quest = {
        id: 'quest-1',
        name: 'Test Quest',
        status: 'in-progress',
        objectives: [
          { id: 'obj-1', description: 'Task 1', completed: false },
          { id: 'obj-2', description: 'Task 2', completed: false },
        ],
      };
      arc = agent.addQuest(arc, quest);
    });

    it('should update quest status', () => {
      const updatedArc = agent.updateQuestProgress(arc, 'quest-1', 'completed');

      const updatedQuest = updatedArc.quests.get('quest-1');
      expect(updatedQuest?.status).toBe('completed');
      expect(updatedQuest?.completedDate).toBeInstanceOf(Date);
    });

    it('should update objective completion', () => {
      const updatedArc = agent.updateQuestProgress(arc, 'quest-1', 'in-progress', ['obj-1']);

      const updatedQuest = updatedArc.quests.get('quest-1');
      expect(updatedQuest?.objectives[0].completed).toBe(true);
      expect(updatedQuest?.objectives[1].completed).toBe(false);
    });

    it('should not modify non-existent quest', () => {
      const updatedArc = agent.updateQuestProgress(arc, 'non-existent', 'completed');

      // Arc should remain unchanged for non-existent quest
      expect(updatedArc.quests.size).toBe(1);
    });
  });

  describe('addNPC', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should add NPC to arc', () => {
      const npc: NPCMemory = {
        name: 'Innkeeper',
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
      };

      const updatedArc = agent.addNPC(arc, npc);

      expect(updatedArc.npcs.size).toBe(1);
      expect(updatedArc.npcs.get('Innkeeper')).toEqual(npc);
    });
  });

  describe('recordInteraction', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should record interaction for existing NPC', () => {
      const npc: NPCMemory = {
        name: 'Merchant',
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npc);

      const interaction: Interaction = {
        date: new Date(),
        summary: 'Bought supplies',
        mood: 'friendly',
      };

      const updatedArc = agent.recordInteraction(arc, 'Merchant', interaction);

      const updatedNpc = updatedArc.npcs.get('Merchant');
      expect(updatedNpc?.interactions.length).toBe(1);
      expect(updatedNpc?.interactions[0]).toEqual(interaction);
    });

    it('should create NPC if not exists', () => {
      const interaction: Interaction = {
        date: new Date(),
        summary: 'First meeting',
        mood: 'neutral',
      };

      const updatedArc = agent.recordInteraction(arc, 'Stranger', interaction);

      const newNpc = updatedArc.npcs.get('Stranger');
      expect(newNpc?.name).toBe('Stranger');
      expect(newNpc?.interactions.length).toBe(1);
      expect(newNpc?.relationship).toBe('neutral');
    });
  });

  describe('addLocation', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should add location to arc', () => {
      const location: LocationState = {
        id: 'dungeon',
        name: 'Dark Dungeon',
        visited: false,
      };

      const updatedArc = agent.addLocation(arc, location);

      expect(updatedArc.locations.size).toBe(1);
      expect(updatedArc.locations.get('dungeon')).toEqual(location);
    });
  });

  describe('destroyLocation', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should mark existing location as destroyed', () => {
      const location: LocationState = {
        id: 'village',
        name: 'Village',
        visited: true,
      };
      arc = agent.addLocation(arc, location);

      const updatedArc = agent.destroyLocation(arc, 'village', 'Dragon attack');

      const destroyedLocation = updatedArc.locations.get('village');
      expect(destroyedLocation?.destroyed).toBe(true);
      expect(destroyedLocation?.destroyedReason).toBe('Dragon attack');
    });

    it('should create location entry if not exists', () => {
      const updatedArc = agent.destroyLocation(arc, 'ruins', 'Ancient catastrophe');

      const location = updatedArc.locations.get('ruins');
      expect(location?.destroyed).toBe(true);
      expect(location?.destroyedReason).toBe('Ancient catastrophe');
    });
  });

  describe('killNPC', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should mark existing NPC as killed', () => {
      const npc: NPCMemory = {
        name: 'Goblin',
        interactions: [],
        relationship: 'hostile',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, npc);

      const updatedArc = agent.killNPC(arc, 'Goblin', 'Hero');

      const killedNpc = updatedArc.npcs.get('Goblin');
      expect(killedNpc?.killed).toBe(true);
      expect(killedNpc?.killedBy).toBe('Hero');
    });

    it('should create NPC entry if not exists', () => {
      const updatedArc = agent.killNPC(arc, 'Dragon', 'Hero');

      const npc = updatedArc.npcs.get('Dragon');
      expect(npc?.killed).toBe(true);
      expect(npc?.killedBy).toBe('Hero');
    });
  });

  describe('getEventsByNPC', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should return events involving the NPC', () => {
      const event1: StoryEvent = {
        id: 'evt-1',
        type: 'combat',
        description: 'Fight',
        participants: ['Hero', 'Goblin'],
        location: 'forest',
        timestamp: new Date(),
        consequences: [],
      };
      const event2: StoryEvent = {
        id: 'evt-2',
        type: 'dialogue',
        description: 'Talk',
        participants: ['Hero', 'Merchant'],
        location: 'town',
        timestamp: new Date(),
        consequences: [],
      };

      arc = agent.recordEvent(arc, event1);
      arc = agent.recordEvent(arc, event2);

      const goblinEvents = agent.getEventsByNPC(arc, 'Goblin');

      expect(goblinEvents.length).toBe(1);
      expect(goblinEvents[0].id).toBe('evt-1');
    });

    it('should return empty array for NPC with no events', () => {
      const events = agent.getEventsByNPC(arc, 'Unknown');

      expect(events).toEqual([]);
    });
  });

  describe('getEventsByLocation', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should return events at the location', () => {
      const event1: StoryEvent = {
        id: 'evt-1',
        type: 'combat',
        description: 'Fight',
        participants: ['Hero'],
        location: 'forest',
        timestamp: new Date(),
        consequences: [],
      };
      const event2: StoryEvent = {
        id: 'evt-2',
        type: 'dialogue',
        description: 'Talk',
        participants: ['Hero'],
        location: 'town',
        timestamp: new Date(),
        consequences: [],
      };

      arc = agent.recordEvent(arc, event1);
      arc = agent.recordEvent(arc, event2);

      const forestEvents = agent.getEventsByLocation(arc, 'forest');

      expect(forestEvents.length).toBe(1);
      expect(forestEvents[0].id).toBe('evt-1');
    });
  });

  describe('getEventsByDateRange', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should return events within date range', () => {
      const date1 = new Date('2024-01-01');
      const date2 = new Date('2024-01-15');
      const date3 = new Date('2024-02-01');

      const event1: StoryEvent = {
        id: 'evt-1',
        type: 'combat',
        description: 'Early event',
        participants: [],
        location: 'loc1',
        timestamp: date1,
        consequences: [],
      };
      const event2: StoryEvent = {
        id: 'evt-2',
        type: 'combat',
        description: 'Mid event',
        participants: [],
        location: 'loc2',
        timestamp: date2,
        consequences: [],
      };
      const event3: StoryEvent = {
        id: 'evt-3',
        type: 'combat',
        description: 'Late event',
        participants: [],
        location: 'loc3',
        timestamp: date3,
        consequences: [],
      };

      arc = agent.recordEvent(arc, event1);
      arc = agent.recordEvent(arc, event2);
      arc = agent.recordEvent(arc, event3);

      const rangeEvents = agent.getEventsByDateRange(
        arc,
        new Date('2024-01-01'),
        new Date('2024-01-31')
      );

      expect(rangeEvents.length).toBe(2);
      expect(rangeEvents.map((e) => e.id)).toContain('evt-1');
      expect(rangeEvents.map((e) => e.id)).toContain('evt-2');
      expect(rangeEvents.map((e) => e.id)).not.toContain('evt-3');
    });
  });

  describe('complex story arcs', () => {
    it('should handle complex arc with multiple NPCs, quests, and locations', async () => {
      let arc = agent.createArc('main-story', 'Main Campaign Arc');

      // Add NPCs
      const kingNPC: NPCMemory = {
        name: 'King Aldric',
        interactions: [],
        relationship: 'friendly',
        questsGiven: ['main-quest'],
      };
      arc = agent.addNPC(arc, kingNPC);

      const villainNPC: NPCMemory = {
        name: 'Dark Lord',
        interactions: [],
        relationship: 'hostile',
        questsGiven: [],
      };
      arc = agent.addNPC(arc, villainNPC);

      // Add quest
      const mainQuest: QuestProgress = {
        id: 'main-quest',
        name: 'Save the Kingdom',
        status: 'in-progress',
        objectives: [
          { id: 'obj-1', description: 'Talk to King', completed: true },
          { id: 'obj-2', description: 'Find Sword', completed: true },
          { id: 'obj-3', description: 'Defeat Dark Lord', completed: false },
        ],
        questGiver: 'King Aldric',
      };
      arc = agent.addQuest(arc, mainQuest);

      // Add locations
      const castleLocation: LocationState = {
        id: 'castle',
        name: 'Royal Castle',
        visited: true,
      };
      arc = agent.addLocation(arc, castleLocation);

      // Record events
      const deathEvent: StoryEvent = {
        id: 'death-1',
        type: 'death',
        description: 'King Aldric was assassinated',
        participants: ['Assassin', 'King Aldric'],
        location: 'castle',
        timestamp: new Date(),
        consequences: ['King is dead', 'Chaos in kingdom'],
      };
      arc = agent.recordEvent(arc, deathEvent);

      // Validate content referencing dead king
      const check: StoryArcCheck = {
        content: 'King Aldric gives the party a new quest.',
        arc,
        proposedAction: 'dialogue',
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues.some((i) => i.type === 'npc-dead')).toBe(true);
    });

    it('should track location destruction across events', () => {
      let arc = agent.createArc('test-arc', 'Test Arc');

      // Add a village
      arc = agent.addLocation(arc, {
        id: 'village',
        name: 'Peaceful Village',
        visited: true,
      });

      // Destroy it via event
      const destructionEvent: StoryEvent = {
        id: 'evt-1',
        type: 'combat',
        description: 'Dragon attacks village',
        participants: ['Dragon', 'Villagers'],
        location: 'village',
        timestamp: new Date(),
        consequences: ['Village was destroyed'],
      };
      arc = agent.recordEvent(arc, destructionEvent);

      // Check location is marked destroyed
      expect(agent.isLocationDestroyed(arc, 'village')).toBe(true);
    });
  });

  describe('error handling', () => {
    let arc: StoryArc;

    beforeEach(() => {
      arc = agent.createArc('test-arc', 'Test Arc');
    });

    it('should handle LLM validation errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const check: StoryArcCheck = {
        content: 'Test content',
        arc,
        proposedAction: 'test',
      };

      // Should not throw, should return result with local checks only
      const result = await agent.validate(check);

      expect(result).toBeDefined();
      expect(result.approved).toBe(true); // No local issues found
    });

    it('should return valid result structure on validation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            response: 'Valid content.',
            done: true,
            context: [],
          }),
      });

      const check: StoryArcCheck = {
        content: 'Test content',
        arc,
        proposedAction: 'test',
      };

      const result = await agent.validate(check);

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('updatedArc');
      expect(result).toHaveProperty('suggestions');
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.suggestions)).toBe(true);
    });
  });
});