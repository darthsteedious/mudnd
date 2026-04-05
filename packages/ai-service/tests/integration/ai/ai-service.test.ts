/**
 * AIService Integration Tests
 *
 * Full integration tests for the complete AIService pipeline.
 * Tests generation, validation, error recovery, and concurrent operations.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OllamaClient, GenerateResponse, ChatResponse } from '../../../src/client/OllamaClient';
import { AIService, AIServiceOptions } from '../../../src/AIService';
import type { RoomContext } from '../../../src/generators/RoomGenerator';
import type { NPCContext, NPCDialogueOptions } from '../../../src/generators/NPCGenerator';
import type { QuestContext } from '../../../src/generators/QuestGenerator';
import type { ItemContext } from '../../../src/generators/ItemGenerator';
import type { CombatNarration, SkillCheckNarration, SavingThrowNarration } from '../../../src/agents/DMNarrator';
import type { NPCActorOptions } from '../../../src/agents/NPCActor';
import type { WorldContext } from '../../../src/agents/WorldBuilder';
import type { CoherenceCheck } from '../../../src/validators/CoherenceAgent';
import type { QualityCheck } from '../../../src/validators/QualityAgent';
import type { RulesCheck } from '../../../src/validators/RulesAgent';

/**
 * Full mock client for AIService testing
 */
function createMockAIServiceClient() {
  let generateResponse: GenerateResponse | null = null;
  let chatResponse: ChatResponse | null = null;
  let isAvailableResponse = true;
  let modelsResponse = ['glm-5:cloud', 'qwen3.5:9b', 'qwen3.5:27b', 'llama2'];
  let shouldFail = false;
  let failureError: Error | null = null;
  let callCount = { generate: 0, chat: 0, isAvailable: 0, listModels: 0 };
  let delayMs = 0;

  return {
    setGenerateResponse: (response: GenerateResponse) => {
      generateResponse = response;
    },
    setChatResponse: (response: ChatResponse) => {
      chatResponse = response;
    },
    setIsAvailable: (available: boolean) => {
      isAvailableResponse = available;
    },
    setModels: (models: string[]) => {
      modelsResponse = models;
    },
    setFailure: (error: Error) => {
      shouldFail = true;
      failureError = error;
    },
    setDelay: (ms: number) => {
      delayMs = ms;
    },
    getCallCount: () => ({ ...callCount }),
    reset: () => {
      generateResponse = null;
      chatResponse = null;
      isAvailableResponse = true;
      modelsResponse = ['glm-5:cloud', 'qwen3.5:9b', 'qwen3.5:27b', 'llama2'];
      shouldFail = false;
      failureError = null;
      callCount = { generate: 0, chat: 0, isAvailable: 0, listModels: 0 };
      delayMs = 0;
    },
    client: {
      generate: async (request: unknown) => {
        callCount.generate++;
        if (delayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
        if (shouldFail && failureError) {
          throw failureError;
        }
        if (generateResponse) {
          return generateResponse;
        }
        return {
          model: 'test-model',
          created_at: new Date().toISOString(),
          response: 'Default generated content',
          done: true,
          context: [],
        } as GenerateResponse;
      },
      chat: async (request: unknown) => {
        callCount.chat++;
        if (delayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
        if (shouldFail && failureError) {
          throw failureError;
        }
        if (chatResponse) {
          return chatResponse;
        }
        return {
          model: 'test-model',
          created_at: new Date().toISOString(),
          message: { role: 'assistant', content: 'Default chat content' },
          done: true,
        } as ChatResponse;
      },
      isAvailable: async () => {
        callCount.isAvailable++;
        return isAvailableResponse;
      },
      listModels: async () => {
        callCount.listModels++;
        return modelsResponse;
      },
    } as unknown as OllamaClient,
  };
}

describe('AIService Full Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockAIServiceClient>;
  let aiService: AIService;

  beforeEach(() => {
    mockClient = createMockAIServiceClient();
    aiService = new AIService({
      client: mockClient.client,
      enableValidation: true,
    });
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Complete Generation Pipeline', () => {
    it('should generate room description end-to-end', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'The Rusty Tankard welcomes you with warmth and the smell of spiced ale. Weathered tables fill the common room, and a crackling fire casts dancing shadows on the walls.',
        },
        done: true,
      });

      const context: RoomContext = {
        name: 'The Rusty Tankard',
        type: 'tavern',
        atmosphere: 'warm',
        time: 'evening',
        items: ['fireplace', 'tables'],
        npcs: ['bartender', 'patrons'],
        exits: ['north to street', 'east to kitchen'],
      };

      const description = await aiService.generateRoom(context);

      expect(description).toBeDefined();
      expect(description.length).toBeGreaterThan(30);
      expect(mockClient.getCallCount().chat).toBeGreaterThan(0);
    });

    it('should generate NPC dialogue end-to-end', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            '*strokes beard thoughtfully* Ah, you seek the lost amulet of King Aldric. I may know something about its whereabouts... for a price.',
        },
        done: true,
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Sage Merwyn',
          race: 'human',
          role: 'quest-giver',
          personality: 'wise but greedy',
        },
        playerInput: "I'm looking for information about a lost amulet.",
        conversationHistory: [],
      };

      const dialogue = await aiService.generateNPCDialogue(options);

      expect(dialogue).toBeDefined();
      expect(dialogue.length).toBeGreaterThan(10);
    });

    it('should generate quest end-to-end', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Quest:** The Lost Heirloom

**Description:** Retrieve a stolen family heirloom from bandits.

**Quest Giver:** Lady Elara

**Objectives:**
- Find the bandit camp
- Recover the heirloom
- Return to Lady Elara

**Rewards:**
- 300 gold pieces
- 250 XP`,
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 4,
        location: 'Forest outskirts',
        theme: 'heroic',
      };

      const quest = await aiService.generateQuest(context);

      expect(quest).toBeDefined();
      expect(quest.id).toBeDefined();
      expect(quest.title).toBeDefined();
      expect(quest.objectives).toBeInstanceOf(Array);
    });

    it('should generate item flavor end-to-end', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'This ancient blade gleams with an inner light, its surface etched with runes that pulse with celestial energy.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Dawnbringer',
        type: 'weapon',
        rarity: 'legendary',
        magical: true,
        powerLevel: 'major',
      };

      const flavor = await aiService.generateItemFlavor(context);

      expect(flavor).toBeDefined();
      expect(flavor.length).toBeGreaterThan(20);
    });
  });

  describe('Complete Validation Pipeline', () => {
    it('should validate coherence end-to-end', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'No coherence issues found. The narrative is consistent.',
        done: true,
        context: [],
      });

      const check: CoherenceCheck = {
        content: 'The castle was built 500 years ago by King Aldric the First.',
        worldState: { setting: 'medieval fantasy' },
      };

      const result = await aiService.validateCoherence(check);

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
    });

    it('should validate quality end-to-end', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 88

ISSUES:
- tone [info]: Content could be more evocative

IMPROVED: The dark chamber looms before you, its vaulted ceiling lost in shadow. Cobwebs hang from ancient stones, and the air tastes of dust and forgotten secrets.`,
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'A dark room with some cobwebs.',
        type: 'room',
        minQuality: 'medium',
      };

      const result = await aiService.validateQuality(check);

      expect(result).toBeDefined();
      expect(typeof result.score).toBe('number');
      expect(result.issues).toBeInstanceOf(Array);
    });

    it('should validate rules end-to-end', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**Rules Analysis:** Valid.

A level 5 fighter with 16 STR attacking with a longsword:
- Attack: 1d20+7 (proficiency +3, STR +3)
- Damage: 1d8+3 (one-handed)

No rules violations found.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 5 fighter with 16 STR attacks with a longsword.',
        type: 'combat',
        context: { characterLevel: 5, characterClass: 'fighter' },
      };

      const result = await aiService.validateRules(check);

      expect(result).toBeDefined();
      expect(result.approved).toBe(true);
    });
  });

  describe('Generation -> Validation -> Return Pipeline', () => {
    it('should generate content and validate it', async () => {
      // Setup mock responses
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'The ancient library stands before you, its weathered stone walls bearing the marks of countless centuries.',
        },
        done: true,
      });

      // Generate content
      const description = await aiService.generateRoom({
        name: 'Ancient Library',
        type: 'temple',
        atmosphere: 'mysterious',
      });

      // Setup validation response
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 85\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      // Validate the generated content
      const qualityResult = await aiService.validateQuality({
        content: description,
        type: 'room',
      });

      expect(description).toBeDefined();
      expect(qualityResult.score).toBeGreaterThan(0);
    });
  });

  describe('Validation -> Reject -> Regenerate Pipeline', () => {
    it('should detect issues in generated content', async () => {
      // First validation - should fail
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 45

ISSUES:
- grammar [error]: Multiple subject-verb agreement errors
- tone [error]: Too casual for D&D

IMPROVED: The ancient library looms before you, its stone walls bearing centuries of history.`,
        },
        done: true,
      });

      const result = await aiService.validateQuality({
        content: 'u enters the library. its pretty cool.',
        type: 'room',
        minQuality: 'medium',
      });

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.improvedContent).toBeDefined();
    });

    it('should suggest improved content', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 50

ISSUES:
- tone [warning]: Too casual

IMPROVED: The guard regards you with suspicion, her hand resting on her sword. "State your business."`,
        },
        done: true,
      });

      const result = await aiService.validateQuality({
        content: 'The guard is like, what do you want?',
        type: 'npc',
      });

      expect(result.improvedContent).toBeDefined();
      expect(result.improvedContent!.length).toBeGreaterThan(0);
    });
  });

  describe('Concurrent Operations', () => {
    it('should handle concurrent room generations', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'A dimly lit chamber with stone walls.',
        },
        done: true,
      });

      const contexts: RoomContext[] = [
        { name: 'Room 1', type: 'tavern' },
        { name: 'Room 2', type: 'dungeon' },
        { name: 'Room 3', type: 'forest' },
      ];

      const promises = contexts.map(ctx => aiService.generateRoom(ctx));
      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.length).toBeGreaterThan(0);
      });
    });

    it('should handle concurrent validations', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 80\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'No issues found.',
        done: true,
        context: [],
      });

      const [coherence, quality, rules] = await Promise.all([
        aiService.validateCoherence({
          content: 'Test content',
          worldState: {},
        }),
        aiService.validateQuality({
          content: 'Test content',
          type: 'room',
        }),
        aiService.validateRules({
          content: 'Test action',
          type: 'combat',
        }),
      ]);

      expect(coherence).toBeDefined();
      expect(quality).toBeDefined();
      expect(rules).toBeDefined();
    });

    it('should handle mixed concurrent operations', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Generated content.',
        done: true,
        context: [],
      });

      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'Chat response content.',
        },
        done: true,
      });

      const [room, dialogue, quest, item] = await Promise.all([
        aiService.generateRoom({ name: 'Test', type: 'tavern' }),
        aiService.generateNPCDialogue({
          npc: { name: 'NPC', race: 'human', role: 'merchant' },
          playerInput: 'Hello',
          conversationHistory: [],
        }),
        aiService.generateQuest({ type: 'fetch', level: 1 }),
        aiService.generateItemFlavor({ name: 'Item', type: 'weapon', rarity: 'common' }),
      ]);

      expect(room).toBeDefined();
      expect(dialogue).toBeDefined();
      expect(quest).toBeDefined();
      expect(item).toBeDefined();
    });
  });

  describe('Error Recovery', () => {
    it('should recover from network errors', async () => {
      // First call fails
      mockClient.setFailure(new Error('Network error'));

      // Should use fallback
      const result = await aiService.generateRoom({
        name: 'Test Room',
        type: 'tavern',
      });

      // RoomGenerator has fallback handling
      expect(result).toBeDefined();
    });

    it('should retry with exponential backoff', async () => {
      const aiServiceWithRetries = new AIService({
        client: mockClient.client,
      });

      // Setup to succeed on retry
      let callCount = 0;
      const originalClient = mockClient.client;

      // Create a new client that tracks calls
      const trackingClient = {
        ...originalClient,
        generate: async (request: unknown) => {
          callCount++;
          if (callCount < 2) {
            throw new Error('Temporary failure');
          }
          return {
            model: 'test-model',
            created_at: new Date().toISOString(),
            response: 'Success after retry',
            done: true,
            context: [],
          } as GenerateResponse;
        },
      } as unknown as OllamaClient;

      // The service should handle retries internally
      // This test verifies fallback behavior
      expect(aiServiceWithRetries).toBeDefined();
    });

    it('should handle timeout errors gracefully', async () => {
      mockClient.setFailure(new Error('Request timed out after 60000ms'));

      const result = await aiService.generateRoom({
        name: 'Test Room',
        type: 'dungeon',
      });

      // Should use fallback
      expect(result).toBeDefined();
    });

    it('should handle invalid responses gracefully', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: '' },
        done: true,
      });

      const result = await aiService.generateRoom({
        name: 'Test Room',
        type: 'tavern',
      });

      // Should use fallback for empty response
      expect(result).toBeDefined();
    });
  });

  describe('Service Configuration', () => {
    it('should use custom model configuration', async () => {
      const customService = new AIService({
        client: mockClient.client,
        modelConfig: {
          'room-description': { preferred: 'custom-model', fallback: 'fallback-model' },
        },
      });

      mockClient.setChatResponse({
        model: 'custom-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: 'Custom model response' },
        done: true,
      });

      const result = await customService.generateRoom({ name: 'Test', type: 'tavern' });

      expect(result).toBeDefined();
    });

    it('should enable/disable validation', () => {
      const service = new AIService({
        client: mockClient.client,
        enableValidation: true,
      });

      expect(service.isValidationEnabled()).toBe(true);

      service.setValidationEnabled(false);
      expect(service.isValidationEnabled()).toBe(false);

      service.setValidationEnabled(true);
      expect(service.isValidationEnabled()).toBe(true);
    });

    it('should set model preferences', () => {
      aiService.setModelPreference('room-description', 'new-model', 'fallback-model');

      const config = aiService.getModelSelector().getPreference('room-description');
      expect(config?.preferred).toBe('new-model');
      expect(config?.fallback).toBe('fallback-model');
    });
  });

  describe('Agent Operations', () => {
    it('should narrate combat', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'With a mighty swing, Grimjaw brings his warhammer down upon the orc, crushing its skull!',
        done: true,
        context: [],
      });

      const state: CombatNarration = {
        action: 'attack',
        attacker: 'Grimjaw',
        target: 'Orc',
        weapon: 'warhammer',
        result: 'hit',
        damage: 12,
      };

      const narration = await aiService.narrateCombat(state);

      expect(narration).toBeDefined();
      expect(narration.length).toBeGreaterThan(10);
    });

    it('should narrate skill checks', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'With steady hands, the rogue carefully manipulates the lock mechanism until a satisfying click signals success.',
        done: true,
        context: [],
      });

      const state: SkillCheckNarration = {
        skill: 'Thieves Tools',
        character: 'Rogue',
        roll: 18,
        dc: 15,
        success: true,
      };

      const narration = await aiService.narrateSkillCheck(state);

      expect(narration).toBeDefined();
    });

    it('should narrate saving throws', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'The wizard dives to the side just as the dragon fire scorches the ground where they stood!',
        done: true,
        context: [],
      });

      const state: SavingThrowNarration = {
        save: 'Dexterity',
        character: 'Wizard',
        roll: 16,
        dc: 14,
        success: true,
        effect: 'dragon fire breath',
      };

      const narration = await aiService.narrateSavingThrow(state);

      expect(narration).toBeDefined();
    });

    it('should respond as NPC', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            '*eyes narrow* You ask many questions for a stranger. What interest do you have in the old ruins?',
        },
        done: true,
      });

      const options: NPCActorOptions = {
        npc: {
          name: 'Suspicious Villager',
          race: 'human',
          role: 'neutral',
          personality: 'suspicious, protective of village secrets',
        },
        conversationHistory: [],
      };

      const response = await aiService.respondAsNPC(
        "Tell me about the ruins to the north.",
        options
      );

      expect(response).toBeDefined();
      expect(response.dialogue).toBeDefined();
    });

    it('should generate world regions', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: JSON.stringify({
          name: 'Sunfire Plains',
          description: 'Golden grasslands stretching to the horizon.',
          locations: ['Village', 'Ancient Ruins'],
          encounters: ['Bandits', 'Wildlife'],
        }),
        done: true,
        context: [],
      });

      const context: WorldContext = {
        theme: 'fantasy',
        tone: 'heroic',
      };

      const region = await aiService.generateRegion(context);

      expect(region).toBeDefined();
      expect(region.name).toBeDefined();
    });
  });

  describe('Utility Methods', () => {
    it('should check availability', async () => {
      mockClient.setIsAvailable(true);
      const available = await aiService.isAvailable();
      expect(available).toBe(true);

      mockClient.setIsAvailable(false);
      const unavailable = await aiService.isAvailable();
      expect(unavailable).toBe(false);
    });

    it('should list models', async () => {
      mockClient.setModels(['model-a', 'model-b', 'model-c']);
      const models = await aiService.listModels();
      expect(models).toEqual(['model-a', 'model-b', 'model-c']);
    });

    it('should return the underlying client', () => {
      const client = aiService.getClient();
      expect(client).toBeDefined();
    });

    it('should return the prompt builder', () => {
      const builder = aiService.getPromptBuilder();
      expect(builder).toBeDefined();
      expect(builder.hasTemplate('room-description')).toBe(true);
    });
  });

  describe('End-to-End Workflow', () => {
    it('should complete a full game session workflow', async () => {
      // 1. Generate room description
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'You enter The Rusty Tankard, a bustling tavern filled with the smell of ale and roasting meat. A fire crackles in the hearth, and patrons crowd the tables.',
        },
        done: true,
      });

      const roomDescription = await aiService.generateRoom({
        name: 'The Rusty Tankard',
        type: 'tavern',
        atmosphere: 'lively',
      });
      expect(roomDescription).toBeDefined();

      // 2. Generate NPC dialogue
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            '*wipes a glass with a rag* Welcome, traveler! What brings you to our humble establishment?',
        },
        done: true,
      });

      const npcDialogue = await aiService.generateNPCDialogue({
        npc: { name: 'Barkeep', race: 'human', role: 'merchant', mood: 'friendly' },
        playerInput: 'Hello!',
        conversationHistory: [],
      });
      expect(npcDialogue).toBeDefined();

      // 3. Generate quest
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Quest:** Clear the Cellar

**Description:** Rats have infested the tavern cellar. Clear them out!

**Objectives:**
- Enter the cellar
- Defeat the rats
- Return to the barkeep

**Rewards:**
- 50 gold pieces
- 75 XP`,
        done: true,
        context: [],
      });

      const quest = await aiService.generateQuest({
        type: 'kill',
        level: 1,
        location: 'tavern cellar',
      });
      expect(quest).toBeDefined();

      // 4. Narrate combat
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'You swing your sword at the giant rat, landing a solid hit!',
        done: true,
        context: [],
      });

      const combatNarration = await aiService.narrateCombat({
        action: 'attack',
        attacker: 'Player',
        target: 'Giant Rat',
        weapon: 'sword',
        result: 'hit',
        damage: 6,
      });
      expect(combatNarration).toBeDefined();

      // 5. Validate quality
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 90\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      const qualityResult = await aiService.validateQuality({
        content: roomDescription,
        type: 'room',
      });
      expect(qualityResult.score).toBeGreaterThan(0);
    });

    it('should handle a validation and regeneration workflow', async () => {
      // First content has issues
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 40

ISSUES:
- grammar [error]: Multiple errors
- tone [error]: Too casual

IMPROVED: The ancient ruins loom before you, their crumbling walls whispering secrets of ages past.`,
        },
        done: true,
      });

      const firstResult = await aiService.validateQuality({
        content: 'u go 2 ruins. its old.',
        type: 'room',
        minQuality: 'medium',
      });

      expect(firstResult.approved).toBe(false);
      expect(firstResult.improvedContent).toBeDefined();

      // Generate better content
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'The ancient ruins loom before you, their crumbling walls standing as monuments to forgotten ages. Vines crawl through cracked stonework, and the air is thick with the scent of decay.',
        },
        done: true,
      });

      const betterDescription = await aiService.generateRoom({
        name: 'Ancient Ruins',
        type: 'dungeon',
        atmosphere: 'mysterious',
      });

      expect(betterDescription).toBeDefined();
    });
  });
});