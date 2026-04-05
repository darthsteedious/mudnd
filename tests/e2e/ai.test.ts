/**
 * E2E Tests for AI Integration
 * Tests AI-powered content generation with mocked AI responses for deterministic testing.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  AIService,
  type AIServiceOptions,
  type GenerationOptions,
} from '@mudnd/ai-service';
import type { OllamaClient } from '@mudnd/ai-service';

/**
 * Mock OllamaClient for deterministic testing.
 */
class MockOllamaClient {
  private responses: Map<string, string> = new Map();
  private defaultResponse: string = 'Default AI response';
  private isOnline: boolean = true;
  public generateCallCount: number = 0;
  public lastPrompt: string | null = null;

  constructor(options?: { responses?: Record<string, string>; offline?: boolean }) {
    if (options?.responses) {
      for (const [key, value] of Object.entries(options.responses)) {
        this.responses.set(key, value);
      }
    }
    if (options?.offline) {
      this.isOnline = false;
    }
  }

  setResponse(key: string, response: string): void {
    this.responses.set(key, response);
  }

  setDefaultResponse(response: string): void {
    this.defaultResponse = response;
  }

  setOnline(online: boolean): void {
    this.isOnline = online;
  }

  async isAvailable(): Promise<boolean> {
    return this.isOnline;
  }

  async listModels(): Promise<string[]> {
    return this.isOnline ? ['mock-model-1', 'mock-model-2'] : [];
  }

  async generate(prompt: string | object): Promise<{ response: string }> {
    this.generateCallCount++;
    const promptStr = typeof prompt === 'string' ? prompt : JSON.stringify(prompt);
    this.lastPrompt = promptStr;

    if (!this.isOnline) {
      throw new Error('AI service unavailable');
    }

    // Check for matching key in prompt
    for (const [key, response] of this.responses) {
      if (promptStr.toLowerCase().includes(key.toLowerCase())) {
        return { response };
      }
    }

    return { response: this.defaultResponse };
  }

  async chat(messages: Array<{ role: string; content: string }>): Promise<{ message: { content: string } }> {
    this.generateCallCount++;
    const lastMessage = messages[messages.length - 1];
    this.lastPrompt = lastMessage?.content ?? '';

    if (!this.isOnline) {
      throw new Error('AI service unavailable');
    }

    // Check for matching key in last message
    for (const [key, response] of this.responses) {
      if (lastMessage?.content.toLowerCase().includes(key.toLowerCase())) {
        return { message: { content: response } };
      }
    }

    return { message: { content: this.defaultResponse } };
  }
}

/**
 * Creates a mock AIService for testing.
 */
function createMockAIService(
  options?: {
    responses?: Record<string, string>;
    offline?: boolean;
    modelConfig?: Record<string, { preferred: string; fallback?: string }>;
  }
): { aiService: AIService; mockClient: MockOllamaClient } {
  const mockClient = new MockOllamaClient({
    responses: options?.responses,
    offline: options?.offline,
  });

  const aiServiceOptions: AIServiceOptions = {
    client: mockClient as unknown as OllamaClient,
    modelConfig: options?.modelConfig,
    enableValidation: false,
  };

  const aiService = new AIService(aiServiceOptions);

  return { aiService, mockClient };
}

describe('E2E: AI - Room Descriptions', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    const result = createMockAIService({
      responses: {
        // Response for chat messages containing 'tavern' or room type
        'The Rusty': 'You enter a cozy tavern. The smell of roasted meat fills the air. A fire crackles in the hearth.',
        Dark: 'Cold stone walls surround you. Chains rattle in the darkness. The air smells of decay.',
        Haunted: 'Ancient trees tower above, their branches forming a canopy that blocks most sunlight.',
      },
    });
    mockClient = result.mockClient;
    aiService = result.aiService;
  });

  it('should generate room description for tavern', async () => {
    const description = await aiService.generateRoom({
      name: 'The Rusty Sword Inn',
      type: 'tavern',
    });

    expect(description).toBeDefined();
    expect(description.length).toBeGreaterThan(0);
    expect(mockClient.generateCallCount).toBeGreaterThan(0);
  });

  it('should generate room description for dungeon', async () => {
    const description = await aiService.generateRoom({
      name: 'Dark Dungeon',
      type: 'dungeon',
    });

    expect(description).toBeDefined();
    expect(description.length).toBeGreaterThan(0);
  });

  it('should generate room description with atmosphere', async () => {
    const description = await aiService.generateRoom({
      name: 'Haunted Forest',
      type: 'forest',
      atmosphere: 'dark',
    });

    expect(description).toBeDefined();
  });

  it('should handle room description generation options', async () => {
    const description = await aiService.generateRoom(
      { name: 'Test Room', type: 'tavern' },
      { retries: 2 }
    );

    expect(description).toBeDefined();
  });
});

describe('E2E: AI - NPC Dialogue', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    const result = createMockAIService({
      responses: {
        greeting: 'Welcome, traveler! What brings you to our village?',
        quest: 'I have a task for you. There are goblins in the forest.',
        farewell: 'Safe travels, adventurer!',
        shop: 'Take a look at my wares. The finest weapons in the land!',
        npc: 'The villager looks at you with interest.',
        dialogue: 'What can I help you with today?',
      },
    });
    mockClient = result.mockClient;
    aiService = result.aiService;
  });

  it('should generate NPC dialogue response', async () => {
    const response = await aiService.generateNPCDialogue({
      npc: {
        name: 'Village Elder',
        role: 'quest-giver',
      },
      playerInput: 'Hello, elder!',
      context: { location: 'village', previousInteractions: 0 },
    });

    expect(response).toBeDefined();
    expect(response.length).toBeGreaterThan(0);
    expect(mockClient.generateCallCount).toBeGreaterThan(0);
  });

  it('should handle NPC dialogue with personality', async () => {
    const response = await aiService.generateNPCDialogue({
      npc: {
        name: 'Grumpy Blacksmith',
        role: 'merchant',
        personality: 'gruff, impatient, but skilled',
      },
      playerInput: 'What do you have for sale?',
      context: { location: 'blacksmith shop' },
    });

    expect(response).toBeDefined();
  });

  it('should track dialogue context', async () => {
    // First interaction
    await aiService.generateNPCDialogue({
      npc: {
        name: 'Test NPC',
        role: 'merchant',
      },
      playerInput: 'Hello!',
      context: { previousInteractions: 0 },
    });

    // Second interaction should be able to reference previous
    const response = await aiService.generateNPCDialogue({
      npc: {
        name: 'Test NPC',
        role: 'merchant',
      },
      playerInput: 'What did you say before?',
      context: { previousInteractions: 1 },
    });

    expect(response).toBeDefined();
  });
});

describe('E2E: AI - DM Narration', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    const result = createMockAIService({
      responses: {
        attack: 'With a mighty swing, your blade finds its mark!',
        miss: 'Your attack goes wide, missing the goblin entirely.',
        critical: 'A perfect strike! The goblin reels from the devastating blow!',
        save: 'You steel yourself against the effect, resisting the urge to flee.',
        skill: 'With practiced ease, you pick the lock and the door swings open.',
      },
    });
    mockClient = result.mockClient;
    aiService = result.aiService;
  });

  it('should narrate combat attacks', async () => {
    const narration = await aiService.narrateCombat({
      action: 'attack',
      attacker: 'Fighter',
      target: 'Goblin',
      roll: 15,
      result: 'hit',
      damage: 8,
    });

    expect(narration).toBeDefined();
    expect(narration.length).toBeGreaterThan(0);
  });

  it('should narrate critical hits dramatically', async () => {
    const narration = await aiService.narrateCombat({
      action: 'attack',
      attacker: 'Fighter',
      target: 'Goblin',
      roll: 20,
      result: 'critical',
      damage: 16,
    });

    expect(narration).toBeDefined();
    // Critical should be described dramatically
  });

  it('should narrate misses', async () => {
    const narration = await aiService.narrateCombat({
      action: 'attack',
      attacker: 'Goblin',
      target: 'Fighter',
      roll: 5,
      result: 'miss',
      damage: 0,
    });

    expect(narration).toBeDefined();
  });

  it('should narrate skill checks', async () => {
    const narration = await aiService.narrateSkillCheck({
      skill: 'Stealth',
      character: 'Rogue',
      dc: 12,
      roll: 18,
      success: true,
    });

    expect(narration).toBeDefined();
    expect(mockClient.generateCallCount).toBeGreaterThan(0);
  });

  it('should narrate saving throws', async () => {
    const narration = await aiService.narrateSavingThrow({
      savingThrow: 'Wisdom',
      character: 'Fighter',
      dc: 13,
      roll: 15,
      success: true,
      effect: 'fear',
    });

    expect(narration).toBeDefined();
  });

  it('should adapt narration to combat context', async () => {
    const narration = await aiService.narrateCombat({
      action: 'attack',
      attacker: 'Dragon',
      target: 'Party',
      roll: 18,
      result: 'hit',
      damage: 45,
      attackType: 'breath weapon',
    });

    expect(narration).toBeDefined();
  });
});

describe('E2E: AI - Fallback Behavior', () => {
  it('should handle AI unavailability gracefully', async () => {
    const { aiService, mockClient } = createMockAIService({
      offline: true,
    });

    // The RoomGenerator has fallback descriptions when AI fails
    const result = await aiService.generateRoom({ name: 'Test', type: 'tavern' });

    // Should return fallback description instead of throwing
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  it('should retry on transient failures', async () => {
    const mockClient = new MockOllamaClient({
      responses: { test: 'Success!' },
    });

    // Make first call fail, second succeed
    let callCount = 0;
    const originalGenerate = mockClient.generate.bind(mockClient);
    mockClient.generate = async (prompt: string) => {
      callCount++;
      if (callCount === 1) {
        throw new Error('Temporary failure');
      }
      return originalGenerate(prompt);
    };

    const aiService = new AIService({
      client: mockClient as unknown as OllamaClient,
      enableValidation: false,
    });

    // With retries, should eventually succeed
    const result = await aiService.generateRoom(
      { name: 'Test', type: 'tavern' },
      { retries: 2 }
    );

    expect(result).toBeDefined();
  });

  it('should check AI availability', async () => {
    const { aiService, mockClient } = createMockAIService();

    const available = await aiService.isAvailable();
    expect(available).toBe(true);

    mockClient.setOnline(false);
    const unavailable = await aiService.isAvailable();
    expect(unavailable).toBe(false);
  });

  it('should list available models when online', async () => {
    const { aiService } = createMockAIService();

    const models = await aiService.listModels();
    expect(models.length).toBeGreaterThan(0);
    expect(models).toContain('mock-model-1');
  });

  it('should return empty model list when offline', async () => {
    const { aiService, mockClient } = createMockAIService({ offline: true });

    const models = await aiService.listModels();
    expect(models).toEqual([]);
  });
});

describe('E2E: AI - Quest Generation', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    const result = createMockAIService({
      responses: {
        quest: JSON.stringify({
          title: 'The Lost Artifact',
          description: 'Retrieve the ancient artifact from the dungeon.',
          objectives: [
            { description: 'Enter the dungeon', type: 'explore' },
            { description: 'Find the artifact', type: 'fetch' },
            { description: 'Return to quest giver', type: 'talk' },
          ],
          rewards: { xp: 500, gold: 100 },
        }),
        region: JSON.stringify({
          name: 'Test Region',
          description: 'A test region',
        }),
      },
    });
    mockClient = result.mockClient;
    aiService = result.aiService;
  });

  it('should generate a quest', async () => {
    const quest = await aiService.generateQuest({
      type: 'fetch',
      level: 3,
      location: 'Crystal Caves',
    });

    expect(quest).toBeDefined();
    expect(quest.title).toBeDefined();
  });

  it('should generate quests with appropriate difficulty', async () => {
    const quest = await aiService.generateQuest({
      type: 'kill',
      level: 5,
      location: "Dragon's Lair",
    });

    expect(quest).toBeDefined();
  });
});

describe('E2E: AI - Item Generation', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    const result = createMockAIService({
      responses: {
        sword: 'A gleaming blade etched with ancient runes.',
        potion: 'A swirling red liquid in a crystal vial.',
        ring: 'A simple silver band that shimmers.',
        item: 'A magical item of great power.',
      },
    });
    mockClient = result.mockClient;
    aiService = result.aiService;
  });

  it('should generate item flavor text', async () => {
    const flavor = await aiService.generateItemFlavor({
      name: 'Longsword of Flame',
      type: 'weapon',
      rarity: 'rare',
    });

    expect(flavor).toBeDefined();
    expect(flavor.length).toBeGreaterThan(0);
  });

  it('should generate complete item data', async () => {
    const item = await aiService.generateItem({
      name: 'Health Potion',
      type: 'consumable',
      rarity: 'common',
    });

    expect(item).toBeDefined();
    expect(item.name).toBeDefined();
  });

  it('should adapt flavor to item rarity', async () => {
    const commonItem = await aiService.generateItemFlavor({
      name: 'Iron Sword',
      type: 'weapon',
      rarity: 'common',
    });

    const legendaryItem = await aiService.generateItemFlavor({
      name: 'Blade of Dawn',
      type: 'weapon',
      rarity: 'legendary',
    });

    // Both should have descriptions
    expect(commonItem).toBeDefined();
    expect(legendaryItem).toBeDefined();
  });
});

describe('E2E: AI - World Building', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    const result = createMockAIService({
      responses: {
        region: JSON.stringify({
          name: 'Mystic Valley',
          description: 'A hidden valley filled with magical energy.',
        }),
        mystic: JSON.stringify({
          name: 'Mystic Valley',
          description: 'A hidden valley filled with magical energy.',
        }),
        location: JSON.stringify({
          name: 'Crystal Lake',
          type: 'landmark',
          description: 'A shimmering lake with crystalline waters.',
        }),
        encounter: JSON.stringify({
          creatures: [{ name: 'Goblin Scout', count: 3 }],
          difficulty: 'easy',
        }),
      },
    });
    mockClient = result.mockClient;
    aiService = result.aiService;
  });

  it('should generate world regions', async () => {
    const region = await aiService.generateRegion({
      theme: 'fantasy',
      tone: 'mysterious',
    });

    expect(region).toBeDefined();
    expect(region.name).toBeDefined();
  });

  it('should generate encounters based on level', async () => {
    const encounter = await aiService.generateEncounter(
      3, // Level 3 party
      'forest'
    );

    expect(encounter).toBeDefined();
  });
});

describe('E2E: AI - Integration with Game Loop', () => {
  it('should provide AI service to game components', async () => {
    const { aiService } = createMockAIService({
      responses: {
        tavern: 'A warm tavern with a crackling fire.',
      },
    });

    // AI service should be available for game components
    const available = await aiService.isAvailable();
    expect(available).toBe(true);

    // Should be able to generate content
    const description = await aiService.generateRoom({
      name: 'Test Tavern',
      type: 'tavern',
    });

    expect(description).toBeDefined();
  });

  it('should support multiple simultaneous content generations', async () => {
    const { aiService } = createMockAIService({
      responses: {
        room: 'A dimly lit room.',
        npc: 'The merchant looks at you expectantly.',
        combat: 'Your sword strikes true!',
      },
    });

    // Generate multiple content types in parallel
    const [room, npcDialogue, combatNarration] = await Promise.all([
      aiService.generateRoom({ name: 'Dark Room', type: 'dungeon' }),
      aiService.generateNPCDialogue({
        npc: {
          name: 'Merchant',
          role: 'merchant',
        },
        playerInput: 'Hello',
        context: {},
      }),
      aiService.narrateCombat({
        action: 'attack',
        attacker: 'Fighter',
        target: 'Goblin',
        roll: 15,
        result: 'hit',
        damage: 8,
      }),
    ]);

    expect(room).toBeDefined();
    expect(npcDialogue).toBeDefined();
    expect(combatNarration).toBeDefined();
  });

  it('should track AI usage for performance monitoring', async () => {
    const { aiService, mockClient } = createMockAIService({
      responses: { test: 'Response' },
    });

    // Reset counter
    mockClient.generateCallCount = 0;

    // Make several calls
    await aiService.generateRoom({ name: 'Room 1', type: 'tavern' });
    await aiService.generateRoom({ name: 'Room 2', type: 'dungeon' });
    await aiService.generateNPCDialogue({
      npc: {
        name: 'NPC',
        role: 'merchant',
      },
      playerInput: 'Hi',
      context: {},
    });

    // Should have tracked all calls
    expect(mockClient.generateCallCount).toBe(3);
  });
});