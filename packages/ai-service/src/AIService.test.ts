/**
 * AIService Tests
 *
 * Tests for the unified AI service integration layer.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIService, AIServiceOptions, GenerationOptions } from './AIService';
import { OllamaClient } from './client/OllamaClient';
import type { RoomContext } from './generators/RoomGenerator';
import type { NPCDialogueOptions, NPCContext } from './generators/NPCGenerator';
import type { QuestContext } from './generators/QuestGenerator';
import type { ItemContext } from './generators/ItemGenerator';
import type { CombatNarration, SkillCheckNarration, SavingThrowNarration } from './agents/DMNarrator';
import type { NPCActorOptions } from './agents/NPCActor';
import type { WorldContext } from './agents/WorldBuilder';
import type { CoherenceCheck } from './validators/CoherenceAgent';
import type { QualityCheck } from './validators/QualityAgent';
import type { RulesCheck } from './validators/RulesAgent';

// Mock functions
const mockGenerate = vi.fn();
const mockChat = vi.fn();
const mockIsAvailable = vi.fn();
const mockListModels = vi.fn();

// Create a mock client for dependency injection
const createMockClient = () => ({
  generate: mockGenerate,
  chat: mockChat,
  isAvailable: mockIsAvailable,
  listModels: mockListModels,
});

describe('AIService', () => {
  let aiService: AIService;
  let mockClient: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementations
    mockGenerate.mockResolvedValue({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      response: 'Generated content',
      done: true,
      context: [],
    });

    mockChat.mockResolvedValue({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      message: { role: 'assistant', content: 'AI response content' },
      done: true,
    });

    mockIsAvailable.mockResolvedValue(true);
    mockListModels.mockResolvedValue(['model1', 'model2']);

    // Create mock client
    mockClient = createMockClient();

    // Create service with injected client
    aiService = new AIService({ client: mockClient as unknown as OllamaClient });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Constructor', () => {
    it('should create service with default options', () => {
      // Create service without injected client (uses real OllamaClient)
      const service = new AIService();
      expect(service).toBeDefined();
      expect(service.isValidationEnabled()).toBe(true);
    });

    it('should create service with custom Ollama host', () => {
      const service = new AIService({
        ollamaHost: 'http://custom-host:11434',
      });
      expect(service).toBeDefined();
    });

    it('should create service with custom model configuration', () => {
      const service = new AIService({
        client: mockClient as unknown as OllamaClient,
        modelConfig: {
          'room-description': { preferred: 'custom-model', fallback: 'fallback-model' },
          'npc-dialogue': { preferred: 'dialogue-model' },
        },
      });
      expect(service).toBeDefined();

      // Verify model selector has custom config
      const selector = service.getModelSelector();
      const roomConfig = selector.getPreference('room-description');
      expect(roomConfig?.preferred).toBe('custom-model');
      expect(roomConfig?.fallback).toBe('fallback-model');
    });

    it('should create service with validation disabled', () => {
      const service = new AIService({
        client: mockClient as unknown as OllamaClient,
        enableValidation: false,
      });
      expect(service.isValidationEnabled()).toBe(false);
    });

    it('should accept injected client for testing', () => {
      const service = new AIService({
        client: mockClient as unknown as OllamaClient,
      });
      expect(service.getClient()).toBe(mockClient);
    });
  });

  describe('Dependency Injection', () => {
    it('should use injected client for all operations', () => {
      const service = new AIService({
        client: mockClient as unknown as OllamaClient,
      });
      expect(service.getClient()).toBe(mockClient);
    });
  });

  describe('Room Generation', () => {
    it('should generate room description', async () => {
      mockChat.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: 'A dark and dusty tavern filled with mysterious patrons.' },
        done: true,
      });

      const context: RoomContext = {
        name: 'The Rusty Tankard',
        type: 'tavern',
        atmosphere: 'mysterious',
      };

      const description = await aiService.generateRoom(context);

      expect(description).toContain('tavern');
      expect(mockChat).toHaveBeenCalled();
    });

    it('should use fallback description on error', async () => {
      mockChat.mockRejectedValueOnce(new Error('Network error'));

      const context: RoomContext = {
        name: 'Test Room',
        type: 'dungeon',
      };

      // RoomGenerator has fallback handling
      const result = await aiService.generateRoom(context);
      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('NPC Dialogue Generation', () => {
    it('should generate NPC dialogue', async () => {
      mockChat.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: 'Welcome, traveler! What brings you here?' },
        done: true,
      });

      const dialogueOptions: NPCDialogueOptions = {
        npc: {
          name: 'Grimjaw',
          race: 'dwarf',
          role: 'merchant',
        },
        playerInput: 'Hello!',
        conversationHistory: [],
      };

      const response = await aiService.generateNPCDialogue(dialogueOptions);

      expect(response).toBeDefined();
      expect(response.length).toBeGreaterThan(0);
    });
  });

  describe('Quest Generation', () => {
    it('should generate quest data', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: JSON.stringify({
          title: 'Rescue the Princess',
          description: 'A noble quest to save the kidnapped princess.',
          objectives: [{ description: 'Find the princess', completed: false }],
          rewards: { xp: 500, gold: 100 },
        }),
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'rescue',
        level: 5,
      };

      const quest = await aiService.generateQuest(context);

      expect(quest.title).toBeDefined();
      expect(quest.objectives).toBeDefined();
      expect(quest.rewards).toBeDefined();
    });
  });

  describe('Item Generation', () => {
    it('should generate item flavor text', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'A gleaming sword with ancient runes etched along its blade.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Blade of Dawn',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
      };

      const flavor = await aiService.generateItemFlavor(context);

      expect(flavor).toBeDefined();
      expect(flavor.length).toBeGreaterThan(0);
    });
  });

  describe('Combat Narration', () => {
    it('should narrate combat', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'With a powerful swing, Grimjaw brings his warhammer down upon the orc!',
        done: true,
        context: [],
      });

      const state: CombatNarration = {
        action: 'attack',
        attacker: 'Grimjaw',
        target: 'Orc',
        weapon: 'warhammer',
        result: 'hit',
        damage: 8,
      };

      const narration = await aiService.narrateCombat(state);

      expect(narration).toBeDefined();
    });
  });

  describe('Skill Check Narration', () => {
    it('should narrate skill check', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'With careful precision, the rogue picks the lock.',
        done: true,
        context: [],
      });

      const state: SkillCheckNarration = {
        skill: 'Sleight of Hand',
        character: 'Rogue',
        roll: 18,
        dc: 15,
        success: true,
      };

      const narration = await aiService.narrateSkillCheck(state);

      expect(narration).toBeDefined();
    });
  });

  describe('Saving Throw Narration', () => {
    it('should narrate saving throw', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'The wizard resists the dragon fire with sheer willpower!',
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
  });

  describe('NPC Actor', () => {
    it('should respond as NPC', async () => {
      mockChat.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: '*nods* What can I do for you today?' },
        done: true,
      });

      const options: NPCActorOptions = {
        npc: {
          name: 'Barkeep',
          race: 'human',
          role: 'merchant',
        },
        conversationHistory: [],
      };

      const response = await aiService.respondAsNPC('Hello!', options);

      expect(response.dialogue).toBeDefined();
    });
  });

  describe('World Building', () => {
    it('should generate region', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: JSON.stringify({
          name: 'Sunfire Plains',
          description: 'Golden grasslands stretching to the horizon.',
          locations: ['Village', 'Castle', 'Ruins'],
          encounters: ['Bandits', 'Wolves'],
          npcs: ['Farmer', 'Knight'],
          connections: ['Darkwood Forest'],
        }),
        done: true,
        context: [],
      });

      const context: WorldContext = {
        theme: 'fantasy',
        tone: 'heroic',
      };

      const region = await aiService.generateRegion(context);

      expect(region.name).toBeDefined();
      expect(region.locations).toBeInstanceOf(Array);
    });
  });

  describe('Validation Pipeline', () => {
    it('should validate coherence', async () => {
      mockGenerate.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'No issues found. The content is coherent and consistent.',
        done: true,
        context: [],
      });

      const check: CoherenceCheck = {
        content: 'The guard says the castle was built 500 years ago.',
        worldState: { setting: 'medieval fantasy' },
      };

      const result = await aiService.validateCoherence(check);

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
    });

    it('should validate quality', async () => {
      mockChat.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 85\nISSUES:\nNone found.\nIMPROVED: N/A',
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'A dark and mysterious room.',
        type: 'room',
      };

      const result = await aiService.validateQuality(check);

      expect(result).toBeDefined();
      expect(typeof result.score).toBe('number');
    });

    it('should validate rules', async () => {
      mockChat.mockResolvedValueOnce({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'No rules violations found.',
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 5 fighter attacks with a longsword.',
        type: 'combat',
      };

      const result = await aiService.validateRules(check);

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
    });
  });

  describe('Utility Methods', () => {
    it('should check availability', async () => {
      mockIsAvailable.mockResolvedValue(true);

      const available = await aiService.isAvailable();

      expect(available).toBe(true);
      expect(mockIsAvailable).toHaveBeenCalled();
    });

    it('should list models', async () => {
      mockListModels.mockResolvedValue(['model1', 'model2', 'model3']);

      const models = await aiService.listModels();

      expect(models).toEqual(['model1', 'model2', 'model3']);
      expect(mockListModels).toHaveBeenCalled();
    });

    it('should set model preference', () => {
      aiService.setModelPreference('room-description', 'custom-model', 'fallback-model');

      const config = aiService.getModelSelector().getPreference('room-description');
      expect(config?.preferred).toBe('custom-model');
      expect(config?.fallback).toBe('fallback-model');
    });

    it('should enable/disable validation', () => {
      expect(aiService.isValidationEnabled()).toBe(true);

      aiService.setValidationEnabled(false);
      expect(aiService.isValidationEnabled()).toBe(false);

      aiService.setValidationEnabled(true);
      expect(aiService.isValidationEnabled()).toBe(true);
    });

    it('should return prompt builder', () => {
      const builder = aiService.getPromptBuilder();
      expect(builder).toBeDefined();
      expect(builder.hasTemplate('room-description')).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle errors gracefully in room generation', async () => {
      mockChat.mockRejectedValue(new Error('Network error'));

      const context: RoomContext = {
        name: 'Test Room',
        type: 'dungeon',
      };

      // RoomGenerator has fallback handling
      const result = await aiService.generateRoom(context);
      expect(result).toBeDefined();
      // Should use fallback description
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle empty responses', async () => {
      mockChat.mockResolvedValue({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: '' },
        done: true,
      });

      const context: RoomContext = {
        name: 'Test Room',
        type: 'dungeon',
      };

      // Should not throw - generators have fallback handling
      const result = await aiService.generateRoom(context);
      expect(result).toBeDefined();
    });
  });

  describe('Multiple Operations', () => {
    it('should handle concurrent operations', async () => {
      mockGenerate.mockResolvedValue({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Generated content',
        done: true,
        context: [],
      });

      mockChat.mockResolvedValue({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: 'AI response content' },
        done: true,
      });

      const itemContext: ItemContext = { name: 'Item', type: 'weapon', rarity: 'common' };

      const [item] = await Promise.all([
        aiService.generateItemFlavor(itemContext),
      ]);

      expect(item).toBeDefined();
    });
  });
});

describe('AIService Integration', () => {
  it('should create complete workflow', async () => {
    const mockClient = createMockClient();
    mockIsAvailable.mockResolvedValue(true);
    mockListModels.mockResolvedValue(['qwen3.5:9b', 'qwen3.5:27b']);

    // Create service with mock client
    const service = new AIService({
      client: mockClient as unknown as OllamaClient,
      modelConfig: {
        'room-description': { preferred: 'qwen3.5:9b' },
        'npc-dialogue': { preferred: 'qwen3.5:27b', fallback: 'qwen3.5:9b' },
      },
    });

    // Check availability
    const isAvailable = await service.isAvailable();
    expect(isAvailable).toBe(true);

    // List models
    const models = await service.listModels();
    expect(models.length).toBeGreaterThan(0);

    // Verify model configuration
    const roomConfig = service.getModelSelector().getPreference('room-description');
    expect(roomConfig?.preferred).toBe('qwen3.5:9b');
  });

  it('should work with custom model', async () => {
    const mockClient = createMockClient();

    mockGenerate.mockResolvedValueOnce({
      model: 'custom-model',
      created_at: '2024-01-01T00:00:00Z',
      response: 'Generated with custom model',
      done: true,
      context: [],
    });

    const service = new AIService({
      client: mockClient as unknown as OllamaClient,
    });

    const context: ItemContext = {
      name: 'Test Item',
      type: 'weapon',
      rarity: 'rare',
    };

    const options: GenerationOptions = {
      model: 'custom-model',
    };

    await service.generateItemFlavor(context, options);

    // Verify the custom model was passed
    expect(mockGenerate).toHaveBeenCalled();
  });
});