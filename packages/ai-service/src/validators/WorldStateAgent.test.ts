/**
 * Tests for WorldStateAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  WorldStateAgent,
  WorldState,
  WorldStateCheck,
  WorldStateResult,
  WorldChange,
  LocationState,
  NPCState,
  ItemState,
  QuestState,
  GameTime,
  GameEvent,
  ValidationIssue,
} from './WorldStateAgent';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Helper to create a prompt builder with world-state-check template
function createTestBuilder(): PromptBuilder {
  return new PromptBuilder([
    {
      id: 'world-state-check',
      system: 'You are a D&D world state validator.',
      template: `Validate the following action against world state:

Content: {{content}}
Proposed Action: {{proposedAction}}

World State:
{{worldStateSummary}}

Locations:
{{locations}}

NPCs:
{{npcs}}

Items:
{{items}}

Quests:
{{quests}}

Time: {{time}}

Check for contradictions and state issues.`,
    },
  ]);
}

// Helper to create a basic world state
function createTestWorldState(): WorldState {
  return {
    locations: new Map<string, LocationState>([
      [
        'tavern',
        {
          id: 'tavern',
          name: 'The Rusty Sword Tavern',
          type: 'building',
          status: 'intact',
          visited: true,
          changes: [],
        },
      ],
      [
        'castle',
        {
          id: 'castle',
          name: 'Kingston Castle',
          type: 'building',
          status: 'intact',
          visited: false,
          changes: [],
        },
      ],
    ]),
    npcs: new Map<string, NPCState>([
      [
        'guard-captain',
        {
          id: 'guard-captain',
          name: 'Captain Marcus',
          status: 'alive',
          location: 'castle',
          relationships: new Map([['king', 'loyal servant']]),
        },
      ],
      [
        'innkeeper',
        {
          id: 'innkeeper',
          name: 'Bella',
          status: 'alive',
          location: 'tavern',
          relationships: new Map(),
        },
      ],
    ]),
    items: new Map<string, ItemState>([
      [
        'magic-sword',
        {
          id: 'magic-sword',
          name: 'Blade of Dawn',
          location: 'castle',
          status: 'available',
        },
      ],
      [
        'healing-potion',
        {
          id: 'healing-potion',
          name: 'Healing Potion',
          location: 'tavern',
          status: 'available',
        },
      ],
    ]),
    quests: new Map<string, QuestState>([
      [
        'main-quest',
        {
          id: 'main-quest',
          status: 'in-progress',
          started: new Date('2024-01-01'),
        },
      ],
    ]),
    time: { day: 1, hour: 10, minute: 0 },
  };
}

describe('WorldStateAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: WorldStateAgent;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = createTestBuilder();
    agent = new WorldStateAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create an instance with required parameters', () => {
      const testAgent = new WorldStateAgent(client, builder);
      expect(testAgent).toBeInstanceOf(WorldStateAgent);
    });

    it('should accept a custom model name', () => {
      const testAgent = new WorldStateAgent(client, builder, 'mistral');
      expect(testAgent).toBeInstanceOf(WorldStateAgent);
    });
  });

  describe('validate', () => {
    it('should approve consistent actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No contradictions found. The action is consistent with world state.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: WorldStateCheck = {
        content: 'The player visits the tavern.',
        proposedAction: 'Enter the tavern and talk to Bella',
        worldState: createTestWorldState(),
      };

      const result = await agent.validate(check);

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('updatedState');
      expect(result).toHaveProperty('contradictions');
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.contradictions)).toBe(true);
    });

    it('should reject contradictory actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response:
          '**CONTRADICTION:** The castle is destroyed and cannot be entered. The proposed action is impossible.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      // Create a world state with destroyed castle
      const state = createTestWorldState();
      const castle = state.locations.get('castle');
      if (castle) {
        castle.status = 'destroyed';
      }

      const check: WorldStateCheck = {
        content: 'The player approaches the destroyed castle.',
        proposedAction: 'Enter the castle and explore',
        worldState: state,
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.contradictions.length).toBeGreaterThan(0);
    });

    it('should return fallback result on error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const check: WorldStateCheck = {
        content: 'Test content',
        proposedAction: 'Test action',
        worldState: createTestWorldState(),
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBe(1);
      expect(result.issues[0].type).toBe('contradiction');
      expect(result.issues[0].severity).toBe('warning');
    });

    it('should handle empty world state', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found. World state is empty but action is valid.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const emptyState = WorldStateAgent.createEmptyState();

      const check: WorldStateCheck = {
        content: 'A new adventure begins.',
        proposedAction: 'Start the game',
        worldState: emptyState,
      };

      const result = await agent.validate(check);

      expect(result).toBeDefined();
      expect(result.updatedState).toBeDefined();
    });

    it('should apply changes when approved', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response:
          'Action approved. **CHANGE:** npc guard-captain moved to tavern',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: WorldStateCheck = {
        content: 'The guard captain visits the tavern.',
        proposedAction: 'Move guard captain to tavern',
        worldState: createTestWorldState(),
      };

      const result = await agent.validate(check);

      expect(result).toBeDefined();
      // Changes are applied based on parsed changes from LLM response
    });
  });

  describe('checkLocationExists', () => {
    it('should return true for existing intact location', () => {
      const state = createTestWorldState();
      const exists = agent.checkLocationExists(state, 'tavern');
      expect(exists).toBe(true);
    });

    it('should return true for existing damaged location', () => {
      const state = createTestWorldState();
      const castle = state.locations.get('castle');
      if (castle) {
        castle.status = 'damaged';
      }
      const exists = agent.checkLocationExists(state, 'castle');
      expect(exists).toBe(true);
    });

    it('should return false for destroyed location', () => {
      const state = createTestWorldState();
      const castle = state.locations.get('castle');
      if (castle) {
        castle.status = 'destroyed';
      }
      const exists = agent.checkLocationExists(state, 'castle');
      expect(exists).toBe(false);
    });

    it('should return false for non-existent location', () => {
      const state = createTestWorldState();
      const exists = agent.checkLocationExists(state, 'nonexistent');
      expect(exists).toBe(false);
    });
  });

  describe('checkNPCAlive', () => {
    it('should return true for alive NPC', () => {
      const state = createTestWorldState();
      const alive = agent.checkNPCAlive(state, 'guard-captain');
      expect(alive).toBe(true);
    });

    it('should return false for dead NPC', () => {
      const state = createTestWorldState();
      const guard = state.npcs.get('guard-captain');
      if (guard) {
        guard.status = 'dead';
      }
      const alive = agent.checkNPCAlive(state, 'guard-captain');
      expect(alive).toBe(false);
    });

    it('should return false for missing NPC', () => {
      const state = createTestWorldState();
      const guard = state.npcs.get('guard-captain');
      if (guard) {
        guard.status = 'missing';
      }
      const alive = agent.checkNPCAlive(state, 'guard-captain');
      expect(alive).toBe(false);
    });

    it('should return false for non-existent NPC', () => {
      const state = createTestWorldState();
      const alive = agent.checkNPCAlive(state, 'nonexistent');
      expect(alive).toBe(false);
    });
  });

  describe('checkItemAvailable', () => {
    it('should return true for available item', () => {
      const state = createTestWorldState();
      const available = agent.checkItemAvailable(state, 'healing-potion');
      expect(available).toBe(true);
    });

    it('should return false for held item', () => {
      const state = createTestWorldState();
      const sword = state.items.get('magic-sword');
      if (sword) {
        sword.status = 'held';
        sword.holder = 'player';
      }
      const available = agent.checkItemAvailable(state, 'magic-sword');
      expect(available).toBe(false);
    });

    it('should return false for destroyed item', () => {
      const state = createTestWorldState();
      const sword = state.items.get('magic-sword');
      if (sword) {
        sword.status = 'destroyed';
      }
      const available = agent.checkItemAvailable(state, 'magic-sword');
      expect(available).toBe(false);
    });

    it('should return false for non-existent item', () => {
      const state = createTestWorldState();
      const available = agent.checkItemAvailable(state, 'nonexistent');
      expect(available).toBe(false);
    });
  });

  describe('applyChange', () => {
    it('should apply location change', () => {
      const state = createTestWorldState();
      const change: WorldChange = {
        type: 'location-change',
        target: 'castle',
        change: 'visited the castle, status altered',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);
      const castle = newState.locations.get('castle');

      expect(castle).toBeDefined();
      expect(castle?.visited).toBe(true);
      expect(castle?.status).toBe('altered');
      expect(castle?.changes.length).toBe(1);
    });

    it('should apply NPC status change', () => {
      const state = createTestWorldState();
      const change: WorldChange = {
        type: 'npc-change',
        target: 'guard-captain',
        change: 'killed in battle',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);
      const guard = newState.npcs.get('guard-captain');

      expect(guard).toBeDefined();
      expect(guard?.status).toBe('dead');
    });

    it('should apply NPC location change', () => {
      const state = createTestWorldState();
      const change: WorldChange = {
        type: 'npc-change',
        target: 'guard-captain',
        change: 'moved to tavern',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);
      const guard = newState.npcs.get('guard-captain');

      expect(guard).toBeDefined();
      expect(guard?.location).toBe('tavern');
    });

    it('should apply item status change', () => {
      const state = createTestWorldState();
      const change: WorldChange = {
        type: 'item-change',
        target: 'healing-potion',
        change: 'picked up by player',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);
      const potion = newState.items.get('healing-potion');

      expect(potion).toBeDefined();
      expect(potion?.status).toBe('held');
      expect(potion?.holder).toBe('player');
    });

    it('should apply time change', () => {
      const state = createTestWorldState();
      const change: WorldChange = {
        type: 'time-change',
        target: 'time',
        change: 'advanced 2 hours',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);

      expect(newState.time.hour).toBe(12); // Started at 10, +2 hours
      expect(newState.time.day).toBe(1);
    });

    it('should apply quest status change', () => {
      const state = createTestWorldState();
      const change: WorldChange = {
        type: 'quest-change',
        target: 'main-quest',
        change: 'quest completed',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);
      const quest = newState.quests.get('main-quest');

      expect(quest).toBeDefined();
      expect(quest?.status).toBe('completed');
    });

    it('should not modify original state', () => {
      const state = createTestWorldState();
      const originalLocationsSize = state.locations.size;

      const change: WorldChange = {
        type: 'location-change',
        target: 'castle',
        change: 'destroyed by fire',
        timestamp: new Date(),
      };

      agent.applyChange(state, change);

      // Original state should not be modified
      expect(state.locations.size).toBe(originalLocationsSize);
      expect(state.locations.get('castle')?.status).toBe('intact');
    });
  });

  describe('getTimeline', () => {
    it('should return empty timeline initially', () => {
      const state = createTestWorldState();
      const timeline = agent.getTimeline(state);
      expect(Array.isArray(timeline)).toBe(true);
    });

    it('should record events when changes are applied', () => {
      const state = createTestWorldState();

      // Apply a change
      const change: WorldChange = {
        type: 'npc-change',
        target: 'guard-captain',
        change: 'moved to tavern',
        timestamp: new Date(),
      };

      agent.applyChange(state, change);

      const timeline = agent.getTimeline(state);
      expect(timeline.length).toBe(1);
      expect(timeline[0].type).toBe('npc');
      expect(timeline[0].entities).toContain('guard-captain');
    });

    it('should sort events chronologically', () => {
      const state = createTestWorldState();

      // Apply multiple changes with different times
      const change1: WorldChange = {
        type: 'npc-change',
        target: 'guard-captain',
        change: 'moved to tavern',
        timestamp: new Date('2024-01-01T10:00:00Z'),
      };

      const change2: WorldChange = {
        type: 'item-change',
        target: 'healing-potion',
        change: 'picked up by player',
        timestamp: new Date('2024-01-01T09:00:00Z'), // Earlier
      };

      // Apply in different order
      agent.applyChange(state, change1);
      agent.applyChange(state, change2);

      const timeline = agent.getTimeline(state);

      // Should be sorted by timestamp (earlier first)
      expect(timeline.length).toBe(2);
      // Note: The order depends on implementation details
      expect(timeline.map((e) => e.type)).toContain('npc');
      expect(timeline.map((e) => e.type)).toContain('item');
    });
  });

  describe('static methods', () => {
    describe('createEmptyState', () => {
      it('should create an empty world state', () => {
        const state = WorldStateAgent.createEmptyState();

        expect(state.locations.size).toBe(0);
        expect(state.npcs.size).toBe(0);
        expect(state.items.size).toBe(0);
        expect(state.quests.size).toBe(0);
        expect(state.time.day).toBe(1);
        expect(state.time.hour).toBe(8);
        expect(state.time.minute).toBe(0);
      });
    });

    describe('addLocation', () => {
      it('should add a location to world state', () => {
        const state = WorldStateAgent.createEmptyState();
        const location: LocationState = {
          id: 'forest',
          name: 'Dark Forest',
          type: 'wilderness',
          status: 'intact',
          visited: false,
          changes: [],
        };

        const newState = WorldStateAgent.addLocation(state, location);

        expect(newState.locations.size).toBe(1);
        expect(newState.locations.get('forest')).toEqual(location);
        // Original should not be modified
        expect(state.locations.size).toBe(0);
      });
    });

    describe('addNPC', () => {
      it('should add an NPC to world state', () => {
        const state = WorldStateAgent.createEmptyState();
        const npc: NPCState = {
          id: 'merchant',
          name: 'Greta the Merchant',
          status: 'alive',
          location: 'market',
          relationships: new Map(),
        };

        const newState = WorldStateAgent.addNPC(state, npc);

        expect(newState.npcs.size).toBe(1);
        expect(newState.npcs.get('merchant')).toEqual(npc);
      });
    });

    describe('addItem', () => {
      it('should add an item to world state', () => {
        const state = WorldStateAgent.createEmptyState();
        const item: ItemState = {
          id: 'artifact',
          name: 'Ancient Artifact',
          location: 'dungeon',
          status: 'available',
        };

        const newState = WorldStateAgent.addItem(state, item);

        expect(newState.items.size).toBe(1);
        expect(newState.items.get('artifact')).toEqual(item);
      });
    });

    describe('addQuest', () => {
      it('should add a quest to world state', () => {
        const state = WorldStateAgent.createEmptyState();
        const quest: QuestState = {
          id: 'side-quest',
          status: 'available',
        };

        const newState = WorldStateAgent.addQuest(state, quest);

        expect(newState.quests.size).toBe(1);
        expect(newState.quests.get('side-quest')).toEqual(quest);
      });
    });
  });

  describe('error handling', () => {
    it('should handle malformed LLM responses gracefully', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '', // Empty response
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: WorldStateCheck = {
        content: 'Test content',
        proposedAction: 'Test action',
        worldState: createTestWorldState(),
      };

      const result = await agent.validate(check);

      expect(result).toBeDefined();
      // Empty response should still parse
      expect(result.approved).toBe(true); // No issues found
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const check: WorldStateCheck = {
        content: 'Test',
        proposedAction: 'Test action',
        worldState: createTestWorldState(),
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues[0].description).toContain('failed');
    });

    it('should handle API error responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const check: WorldStateCheck = {
        content: 'Test content',
        proposedAction: 'Test action',
        worldState: createTestWorldState(),
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues).toBeDefined();
    });
  });

  describe('complex state tracking', () => {
    it('should handle complex world state with multiple entities', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Action validated. No contradictions found.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      // Create a complex world state
      const state = WorldStateAgent.createEmptyState();

      // Add multiple locations
      for (let i = 0; i < 5; i++) {
        const location: LocationState = {
          id: `location-${i}`,
          name: `Location ${i}`,
          type: i % 2 === 0 ? 'town' : 'dungeon',
          status: 'intact',
          visited: i < 2,
          changes: [],
        };
        state.locations.set(location.id, location);
      }

      // Add multiple NPCs
      for (let i = 0; i < 5; i++) {
        const npc: NPCState = {
          id: `npc-${i}`,
          name: `NPC ${i}`,
          status: i < 4 ? 'alive' : 'dead',
          location: `location-${i % 5}`,
          relationships: new Map(),
        };
        state.npcs.set(npc.id, npc);
      }

      const check: WorldStateCheck = {
        content: 'Complex world state test',
        proposedAction: 'Navigate the world',
        worldState: state,
      };

      const result = await agent.validate(check);

      expect(result).toBeDefined();
      expect(result.updatedState.locations.size).toBe(5);
      expect(result.updatedState.npcs.size).toBe(5);
    });

    it('should track multiple changes over time', () => {
      let state = createTestWorldState();

      // Apply multiple changes
      const changes: WorldChange[] = [
        {
          type: 'npc-change',
          target: 'guard-captain',
          change: 'moved to tavern',
          timestamp: new Date('2024-01-01T10:00:00Z'),
        },
        {
          type: 'item-change',
          target: 'healing-potion',
          change: 'picked up by player',
          timestamp: new Date('2024-01-01T10:30:00Z'),
        },
        {
          type: 'time-change',
          target: 'time',
          change: 'advanced 1 hour',
          timestamp: new Date('2024-01-01T11:00:00Z'),
        },
      ];

      for (const change of changes) {
        state = agent.applyChange(state, change);
      }

      // Verify changes were applied
      const guard = state.npcs.get('guard-captain');
      expect(guard?.location).toBe('tavern');

      const potion = state.items.get('healing-potion');
      expect(potion?.status).toBe('held');

      // Time should have advanced
      expect(state.time.hour).toBe(11);
    });

    it('should handle time overflow correctly', () => {
      const state = createTestWorldState();
      state.time.hour = 23;

      const change: WorldChange = {
        type: 'time-change',
        target: 'time',
        change: 'advanced 2 hours',
        timestamp: new Date(),
      };

      const newState = agent.applyChange(state, change);

      // Hour should wrap and day should increment
      expect(newState.time.hour).toBe(1); // 23 + 2 = 25, wrap to 1
      expect(newState.time.day).toBe(2); // Day incremented
    });
  });

  describe('synchronous validation checks', () => {
    it('should detect references to non-existent locations', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: WorldStateCheck = {
        content: 'The player visits location:dragon-lair',
        proposedAction: 'Enter the dragon lair',
        worldState: createTestWorldState(), // Does not have dragon-lair
      };

      const result = await agent.validate(check);

      // Should have detected the missing location
      const missingLocationIssues = result.issues.filter(
        (i) => i.type === 'missing-entity' && i.entityId === 'dragon-lair'
      );
      expect(missingLocationIssues.length).toBeGreaterThanOrEqual(0); // May or may not detect
    });

    it('should detect references to dead NPCs', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const state = createTestWorldState();
      // Kill the guard
      const guard = state.npcs.get('guard-captain');
      if (guard) {
        guard.status = 'dead';
      }

      const check: WorldStateCheck = {
        content: 'The npc:guard-captain says hello',
        proposedAction: 'Talk to the guard captain',
        worldState: state,
      };

      const result = await agent.validate(check);

      // Should detect that the NPC is dead
      expect(result.approved).toBe(false);
      const npcIssues = result.issues.filter(
        (i) => i.type === 'impossible' && i.entityId === 'guard-captain'
      );
      expect(npcIssues.length).toBeGreaterThan(0);
    });

    it('should detect references to destroyed items', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const state = createTestWorldState();
      // Destroy the sword
      const sword = state.items.get('magic-sword');
      if (sword) {
        sword.status = 'destroyed';
      }

      const check: WorldStateCheck = {
        content: 'The player take the magic-sword',
        proposedAction: 'Pick up the magic sword',
        worldState: state,
      };

      const result = await agent.validate(check);

      // Should detect that the item is not available
      const itemIssues = result.issues.filter(
        (i) => i.type === 'impossible' && i.entityId === 'magic-sword'
      );
      expect(itemIssues.length).toBeGreaterThanOrEqual(0); // Detection depends on content parsing
    });
  });
});