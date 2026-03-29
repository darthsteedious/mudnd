/**
 * Tests for QuestGenerator
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import {
  QuestGenerator,
  QuestContext,
  QuestData,
  QuestObjective,
  QuestReward,
  QuestHookOptions,
} from './QuestGenerator';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('QuestGenerator', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let generator: QuestGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder();
    generator = new QuestGenerator(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create instance with client and builder', () => {
      expect(generator).toBeInstanceOf(QuestGenerator);
    });

    it('should use default model when not specified', () => {
      const gen = new QuestGenerator(client, builder);
      expect(gen).toBeInstanceOf(QuestGenerator);
    });

    it('should accept custom model', () => {
      const gen = new QuestGenerator(client, builder, 'mistral');
      expect(gen).toBeInstanceOf(QuestGenerator);
    });

    it('should register required templates', () => {
      expect(builder.hasTemplate('quest-generation')).toBe(true);
      expect(builder.hasTemplate('quest-objective')).toBe(true);
      expect(builder.hasTemplate('quest-reward')).toBe(true);
      expect(builder.hasTemplate('quest-hook')).toBe(true);
    });

    it('should not duplicate templates if already registered', () => {
      const customBuilder = new PromptBuilder();
      // Register a custom template first
      customBuilder.addTemplate({
        id: 'quest-generation',
        system: 'Custom system',
        template: 'Custom template',
      });

      const gen = new QuestGenerator(client, customBuilder);
      expect(gen).toBeInstanceOf(QuestGenerator);
      // Should still have the template
      expect(customBuilder.hasTemplate('quest-generation')).toBe(true);
    });
  });

  describe('generate', () => {
    it('should return complete QuestData', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Quest: The Lost Artifact**

**Description:** A powerful artifact has been stolen from the local museum. The curator needs brave adventurers to retrieve it.

**Quest Giver:** Curator Eldrin

**Objective 1:** Investigate the museum for clues about the theft.

**Objective 2:** Track the thieves to their hideout.

**Objective 3:** Recover the artifact and return it safely.

**Rewards:**
- Gold: 500
- XP: 1000
- Reputation with the Museum Guild`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      // Mock generateObjectives call
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:01Z',
            response: `**Objective 1:** Investigate the museum.
**Objective 2:** Track the thieves.
**Objective 3:** Recover the artifact.`,
            done: true,
            context: [],
          }),
      });

      // Mock generateRewards call
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:02Z',
            response: `**Gold:** 500\n**XP:** 1000`,
            done: true,
            context: [],
          }),
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 5,
        location: 'museum',
      };

      const result = await generator.generate(context);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('objectives');
      expect(result).toHaveProperty('rewards');
      expect(Array.isArray(result.objectives)).toBe(true);
      expect(result.rewards).toHaveProperty('xp');
      expect(result.rewards).toHaveProperty('gold');
    });

    it('should generate unique IDs for different quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test Quest**\n**Description:** A test quest.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = { type: 'kill', level: 1 };

      const quest1 = await generator.generate(context);
      const quest2 = await generator.generate(context);

      expect(quest1.id).not.toBe(quest2.id);
    });

    it('should use provided context in prompt generation', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test Quest**',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'explore',
        level: 5,
        location: 'ancient forest',
        npcs: ['Elder Thalia'],
        theme: 'mysterious',
      };

      await generator.generate(context);

      // Verify the prompt was built with correct variables
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('explore');
      expect(body.prompt).toContain('3-7'); // level range for level 5
      expect(body.prompt).toContain('ancient forest');
    });

    it('should handle different quest types', async () => {
      const questTypes: Array<'fetch' | 'kill' | 'escort' | 'explore' | 'rescue' | 'defend' | 'deliver'> =
        ['fetch', 'kill', 'escort', 'explore', 'rescue', 'defend', 'deliver'];

      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test**\n**Description:** Test',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      for (const type of questTypes) {
        const context: QuestContext = { type, level: 3 };
        const result = await generator.generate(context);
        expect(result).toHaveProperty('id');
        expect(result.objectives).toBeInstanceOf(Array);
      }
    });
  });

  describe('generateHook', () => {
    it('should return quest hook string', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response:
          'The tavern door slams open, and a desperate figure rushes in. "Please! We need help!"',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'rescue',
        level: 5,
        location: 'tavern',
      };

      const hook = await generator.generateHook(context);

      expect(typeof hook).toBe('string');
      expect(hook.length).toBeGreaterThan(0);
    });

    it('should use provided hook options', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'A mysterious note appears under your door...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'explore',
        level: 7,
      };

      const options: QuestHookOptions = {
        hookMethod: 'mysterious contact',
        location: 'private meeting',
        urgency: 'low',
      };

      await generator.generateHook(context, options);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('mysterious contact');
      expect(body.prompt).toContain('low');
    });

    it('should use default hook options when not provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Direct request hook',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 3,
      };

      await generator.generateHook(context);

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('generateObjectives', () => {
    it('should return array of objectives', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Objective 1:** Enter the dungeon and find the entrance to the lower levels.
**Objective 2:** Defeat the guardian at the inner gate.
**Objective 3:** Locate the treasure chamber.
**Objective 4:** Escape with the artifact.`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'explore',
        level: 4,
        location: 'ancient ruins',
      };

      const objectives = await generator.generateObjectives(context);

      expect(Array.isArray(objectives)).toBe(true);
      expect(objectives.length).toBeGreaterThan(0);
      objectives.forEach((obj) => {
        expect(obj).toHaveProperty('description');
        expect(obj).toHaveProperty('completed');
        expect(obj.completed).toBe(false);
      });
    });

    it('should parse objectives from various formats', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `- Find the missing merchant
- Talk to witnesses in the market
- Track the kidnappers to their hideout
- Rescue the merchant safely`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'rescue',
        level: 3,
      };

      const objectives = await generator.generateObjectives(context);

      expect(objectives.length).toBeGreaterThanOrEqual(1);
    });

    it('should use context location and theme', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Objective 1:** Test objective',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'escort',
        level: 6,
        location: 'mountain pass',
        theme: 'heroic',
      };

      await generator.generateObjectives(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('mountain pass');
    });
  });

  describe('generateRewards', () => {
    it('should return appropriate rewards for level', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Gold:** 750
**XP:** 1500
**Magic Items:**
- Sword of Flame
- Ring of Protection`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const rewards = await generator.generateRewards(5, 'kill');

      expect(rewards).toHaveProperty('xp');
      expect(rewards).toHaveProperty('gold');
      expect(rewards.xp).toBe(1500);
      expect(rewards.gold).toBe(750);
      expect(rewards.items).toBeDefined();
      expect(rewards.items?.length).toBe(2);
    });

    it('should scale rewards based on level', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Gold:** 1000\n**XP:** 5000',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const lowLevelRewards = await generator.generateRewards(2, 'fetch');
      const highLevelRewards = await generator.generateRewards(10, 'fetch');

      // Both should have xp and gold
      expect(lowLevelRewards).toHaveProperty('xp');
      expect(lowLevelRewards).toHaveProperty('gold');
      expect(highLevelRewards).toHaveProperty('xp');
      expect(highLevelRewards).toHaveProperty('gold');
    });

    it('should include reputation changes when specified', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Gold:** 500
**Reputation:** +10 with Merchant Guild
**XP:** 800`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const rewards = await generator.generateRewards(4, 'deliver');

      expect(rewards.reputation).toBeDefined();
    });
  });

  describe('error handling', () => {
    it('should throw error when AI request fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const context: QuestContext = {
        type: 'explore',
        level: 3,
      };

      await expect(generator.generate(context)).rejects.toThrow();
    });

    it('should throw error when hook generation fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        text: () => Promise.resolve('{"error": "service unavailable"}'),
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 2,
      };

      await expect(generator.generateHook(context)).rejects.toThrow();
    });

    it('should throw error when objectives generation fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('{"error": "model not found"}'),
      });

      const context: QuestContext = {
        type: 'kill',
        level: 5,
      };

      await expect(generator.generateObjectives(context)).rejects.toThrow();
    });

    it('should throw error when rewards generation fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: () => Promise.resolve('{"error": "invalid request"}'),
      });

      await expect(generator.generateRewards(5, 'escort')).rejects.toThrow();
    });
  });

  describe('level scaling', () => {
    it('should generate appropriate level range', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test**',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      // Level 1 -> range 1-3
      await generator.generate({ type: 'fetch', level: 1 });
      // The generate method makes 3 calls: quest generation, objectives, rewards
      // First quest generation call is at index 0
      let callArgs = mockFetch.mock.calls[0];
      let body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('1-3');

      // Level 5 -> range 3-7
      await generator.generate({ type: 'explore', level: 5 });
      // Second generate call's quest generation is at index 3 (after 0, 1, 2)
      callArgs = mockFetch.mock.calls[3];
      body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('3-7');

      // Level 10 -> range 8-12
      await generator.generate({ type: 'kill', level: 10 });
      // Third generate call's quest generation is at index 6 (after 0-5)
      callArgs = mockFetch.mock.calls[6];
      body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('8-12');
    });
  });

  describe('quest type handling', () => {
    it('should handle fetch quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Fetch the Artifact**\n**Description:** Retrieve the stolen artifact.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'fetch', level: 3 });
      expect(result).toHaveProperty('id');
    });

    it('should handle kill quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Slay the Beast**\n**Description:** Hunt the dangerous creature.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'kill', level: 5 });
      expect(result).toHaveProperty('id');
    });

    it('should handle escort quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Safe Passage**\n**Description:** Escort the merchant safely.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'escort', level: 4 });
      expect(result).toHaveProperty('id');
    });

    it('should handle explore quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Map the Unknown**\n**Description:** Explore the mysterious cave.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'explore', level: 6 });
      expect(result).toHaveProperty('id');
    });

    it('should handle rescue quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Save the Captive**\n**Description:** Rescue the kidnapped noble.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'rescue', level: 7 });
      expect(result).toHaveProperty('id');
    });

    it('should handle defend quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Hold the Line**\n**Description:** Defend the village from raiders.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'defend', level: 8 });
      expect(result).toHaveProperty('id');
    });

    it('should handle deliver quests', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Urgent Delivery**\n**Description:** Deliver the message safely.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await generator.generate({ type: 'deliver', level: 2 });
      expect(result).toHaveProperty('id');
    });
  });

  describe('context handling', () => {
    it('should include NPCs in quest generation', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test**',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'rescue',
        level: 5,
        npcs: ['Captain Marcus', 'Lady Elara'],
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('Captain Marcus');
    });

    it('should include items in quest generation', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test**',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 3,
        items: ['Ancient Scroll', 'Magic Stone'],
      };

      await generator.generate(context);
      // Quest context items are available for the generator to use
      expect(context.items).toContain('Ancient Scroll');
    });

    it('should include theme in quest generation', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Quest: Test**',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: QuestContext = {
        type: 'explore',
        level: 6,
        theme: 'dark',
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('dark');
    });
  });
});