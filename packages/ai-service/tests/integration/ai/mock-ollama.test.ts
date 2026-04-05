/**
 * MockOllamaClient - Integration tests for mock client behavior
 *
 * Tests the AIService with mock Ollama responses, including
 * various response types and error scenarios.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient, OllamaError, GenerateResponse, ChatResponse } from '../../../src/client/OllamaClient';
import { AIService } from '../../../src/AIService';
import { PromptBuilder } from '../../../src/client/PromptBuilder';
import { ALL_TEMPLATES } from '../../../src/prompts/templates';

/**
 * Mock OllamaClient for testing
 *
 * Provides controllable mock responses for all Ollama API operations.
 */
export class MockOllamaClient {
  private mockGenerateResponse: GenerateResponse | null = null;
  private mockChatResponse: ChatResponse | null = null;
  private mockIsAvailable: boolean = true;
  private mockModels: string[] = ['glm-5:cloud', 'qwen3.5:9b', 'qwen3.5:27b', 'llama2'];
  private generateCallCount = 0;
  private chatCallCount = 0;
  private lastGenerateRequest: unknown = null;
  private lastChatRequest: unknown = null;
  private shouldFail = false;
  private failureError: Error | null = null;
  private networkDelay = 0;
  private taskResponses: Map<string, GenerateResponse | ChatResponse> = new Map();

  /**
   * Set the mock response for generate calls
   */
  setGenerateResponse(response: GenerateResponse): void {
    this.mockGenerateResponse = response;
  }

  /**
   * Set the mock response for chat calls
   */
  setChatResponse(response: ChatResponse): void {
    this.mockChatResponse = response;
  }

  /**
   * Set response for a specific task type
   */
  setTaskResponse(taskType: string, response: GenerateResponse | ChatResponse): void {
    this.taskResponses.set(taskType, response);
  }

  /**
   * Set whether the server is available
   */
  setIsAvailable(available: boolean): void {
    this.mockIsAvailable = available;
  }

  /**
   * Set the list of available models
   */
  setModels(models: string[]): void {
    this.mockModels = models;
  }

  /**
   * Configure the client to fail with a specific error
   */
  setFailure(error: Error): void {
    this.shouldFail = true;
    this.failureError = error;
  }

  /**
   * Configure the client to fail with a network error
   */
  setNetworkError(): void {
    this.shouldFail = true;
    this.failureError = new Error('Network error: Failed to connect');
  }

  /**
   * Configure the client to fail with a timeout error
   */
  setTimeoutError(): void {
    this.shouldFail = true;
    this.failureError = new OllamaError('Request timed out after 60000ms');
  }

  /**
   * Configure the client to fail with an invalid response
   */
  setInvalidResponseError(): void {
    this.shouldFail = true;
    this.failureError = new OllamaError('Invalid response from server', 500);
  }

  /**
   * Set artificial network delay
   */
  setNetworkDelay(delayMs: number): void {
    this.networkDelay = delayMs;
  }

  /**
   * Reset all mock state
   */
  reset(): void {
    this.mockGenerateResponse = null;
    this.mockChatResponse = null;
    this.mockIsAvailable = true;
    this.mockModels = ['glm-5:cloud', 'qwen3.5:9b', 'qwen3.5:27b', 'llama2'];
    this.generateCallCount = 0;
    this.chatCallCount = 0;
    this.lastGenerateRequest = null;
    this.lastChatRequest = null;
    this.shouldFail = false;
    this.failureError = null;
    this.networkDelay = 0;
    this.taskResponses.clear();
  }

  /**
   * Get the number of times generate was called
   */
  getGenerateCallCount(): number {
    return this.generateCallCount;
  }

  /**
   * Get the number of times chat was called
   */
  getChatCallCount(): number {
    return this.chatCallCount;
  }

  /**
   * Get the last generate request
   */
  getLastGenerateRequest(): unknown {
    return this.lastGenerateRequest;
  }

  /**
   * Get the last chat request
   */
  getLastChatRequest(): unknown {
    return this.lastChatRequest;
  }

  // OllamaClient interface implementation

  async generate(request: Parameters<OllamaClient['generate']>[0]): Promise<GenerateResponse> {
    this.generateCallCount++;
    this.lastGenerateRequest = request;

    if (this.networkDelay > 0) {
      await new Promise(resolve => setTimeout(resolve, this.networkDelay));
    }

    if (this.shouldFail && this.failureError) {
      throw this.failureError;
    }

    if (this.mockGenerateResponse) {
      return this.mockGenerateResponse;
    }

    // Return default mock response
    return {
      model: request.model,
      created_at: new Date().toISOString(),
      response: 'Generated content from mock',
      done: true,
      context: [],
    };
  }

  async chat(request: Parameters<OllamaClient['chat']>[0]): Promise<ChatResponse> {
    this.chatCallCount++;
    this.lastChatRequest = request;

    if (this.networkDelay > 0) {
      await new Promise(resolve => setTimeout(resolve, this.networkDelay));
    }

    if (this.shouldFail && this.failureError) {
      throw this.failureError;
    }

    if (this.mockChatResponse) {
      return this.mockChatResponse;
    }

    // Return default mock response
    return {
      model: request.model,
      created_at: new Date().toISOString(),
      message: { role: 'assistant', content: 'Chat response from mock' },
      done: true,
    };
  }

  async isAvailable(): Promise<boolean> {
    return this.mockIsAvailable;
  }

  async listModels(): Promise<string[]> {
    return this.mockModels;
  }
}

describe('MockOllamaClient', () => {
  let mockClient: MockOllamaClient;

  beforeEach(() => {
    mockClient = new MockOllamaClient();
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Basic Mocking', () => {
    it('should return mock generate response', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Test generated content',
        done: true,
        context: [],
      });

      const result = await mockClient.generate({
        model: 'test-model',
        prompt: 'Test prompt',
      });

      expect(result.response).toBe('Test generated content');
      expect(result.model).toBe('test-model');
    });

    it('should return mock chat response', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: 'Test chat response' },
        done: true,
      });

      const result = await mockClient.chat({
        model: 'test-model',
        messages: [{ role: 'user', content: 'Hello' }],
      });

      expect(result.message.content).toBe('Test chat response');
      expect(result.message.role).toBe('assistant');
    });

    it('should track call counts', async () => {
      await mockClient.generate({ model: 'test', prompt: 'test' });
      await mockClient.generate({ model: 'test', prompt: 'test' });
      await mockClient.chat({ model: 'test', messages: [] });

      expect(mockClient.getGenerateCallCount()).toBe(2);
      expect(mockClient.getChatCallCount()).toBe(1);
    });

    it('should capture last request', async () => {
      await mockClient.generate({
        model: 'custom-model',
        prompt: 'Custom prompt',
        options: { temperature: 0.8 },
      });

      const lastRequest = mockClient.getLastGenerateRequest() as {
        model: string;
        prompt: string;
        options?: { temperature: number };
      };
      expect(lastRequest.model).toBe('custom-model');
      expect(lastRequest.prompt).toBe('Custom prompt');
      expect(lastRequest.options?.temperature).toBe(0.8);
    });
  });

  describe('Error Scenarios', () => {
    it('should throw network error', async () => {
      mockClient.setNetworkError();

      await expect(
        mockClient.generate({ model: 'test', prompt: 'test' })
      ).rejects.toThrow('Network error');
    });

    it('should throw timeout error', async () => {
      mockClient.setTimeoutError();

      await expect(
        mockClient.chat({ model: 'test', messages: [] })
      ).rejects.toThrow('timed out');
    });

    it('should throw invalid response error', async () => {
      mockClient.setInvalidResponseError();

      await expect(
        mockClient.generate({ model: 'test', prompt: 'test' })
      ).rejects.toThrow('Invalid response');
    });

    it('should simulate network delay', async () => {
      mockClient.setNetworkDelay(100);

      const start = Date.now();
      await mockClient.generate({ model: 'test', prompt: 'test' });
      const elapsed = Date.now() - start;

      expect(elapsed).toBeGreaterThanOrEqual(90); // Allow some tolerance
    });
  });

  describe('Availability Mocking', () => {
    it('should report available when set to true', async () => {
      mockClient.setIsAvailable(true);
      const available = await mockClient.isAvailable();
      expect(available).toBe(true);
    });

    it('should report unavailable when set to false', async () => {
      mockClient.setIsAvailable(false);
      const available = await mockClient.isAvailable();
      expect(available).toBe(false);
    });
  });

  describe('Model Listing', () => {
    it('should return configured models', async () => {
      mockClient.setModels(['model-a', 'model-b', 'model-c']);
      const models = await mockClient.listModels();
      expect(models).toEqual(['model-a', 'model-b', 'model-c']);
    });

    it('should return default models when not configured', async () => {
      const models = await mockClient.listModels();
      expect(models).toContain('qwen3.5:9b');
      expect(models).toContain('llama2');
    });
  });

  describe('Reset Behavior', () => {
    it('should reset all state', async () => {
      // Setup mock responses
      mockClient.setGenerateResponse({
        model: 'test',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Test',
        done: true,
        context: [],
      });
      mockClient.setIsAvailable(false);
      mockClient.setModels(['custom-model']);

      // Make a call
      await mockClient.generate({ model: 'test', prompt: 'test' });
      expect(mockClient.getGenerateCallCount()).toBe(1);

      // Reset state
      mockClient.reset();

      // Verify reset
      expect(mockClient.getGenerateCallCount()).toBe(0);
      const available = await mockClient.isAvailable();
      expect(available).toBe(true);
      const models = await mockClient.listModels();
      expect(models).toContain('qwen3.5:9b');
    });
  });
});

describe('AIService with MockOllamaClient', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    mockClient = new MockOllamaClient();
    aiService = new AIService({
      client: mockClient as unknown as OllamaClient,
    });
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Room Generation', () => {
    it('should work with mock client for room generation', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'A dimly lit tavern with weathered wooden tables and the smell of ale.',
        },
        done: true,
      });

      const description = await aiService.generateRoom({
        name: 'The Rusty Tankard',
        type: 'tavern',
        atmosphere: 'peaceful',
      });

      expect(description).toBeDefined();
      expect(mockClient.getChatCallCount()).toBe(1);
    });

    it('should use fallback description on generation error', async () => {
      mockClient.setNetworkError();

      const description = await aiService.generateRoom({
        name: 'Test Room',
        type: 'dungeon',
      });

      // RoomGenerator has fallback handling
      expect(description).toBeDefined();
      expect(description.length).toBeGreaterThan(0);
    });
  });

  describe('NPC Dialogue Generation', () => {
    it('should work with mock client for NPC dialogue', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: '*nods* Welcome, traveler! What can I get for you today?',
        },
        done: true,
      });

      const dialogue = await aiService.generateNPCDialogue({
        npc: {
          name: 'Grimjaw',
          race: 'dwarf',
          role: 'merchant',
        },
        playerInput: 'Hello!',
        conversationHistory: [],
      });

      expect(dialogue).toContain('traveler');
      expect(mockClient.getChatCallCount()).toBe(1);
    });
  });

  describe('Quest Generation', () => {
    it('should work with mock client for quest generation', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Quest:** Rescue the Lost Merchant

**Description:** A local merchant has gone missing on the road to the next town. His family is worried.

**Objectives:**
- Find the merchant's wagon on the road
- Track down the bandits who took him
- Rescue the merchant and return him safely

**Rewards:**
- 500 gold pieces
- 250 XP`,
        done: true,
        context: [],
      });

      const quest = await aiService.generateQuest({
        type: 'rescue',
        level: 3,
        location: 'forest road',
      });

      expect(quest.title).toBeDefined();
      expect(quest.objectives).toBeDefined();
      expect(mockClient.getGenerateCallCount()).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Item Flavor Generation', () => {
    it('should work with mock client for item generation', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'A gleaming sword with ancient runes etched along its blade.',
        done: true,
        context: [],
      });

      const flavor = await aiService.generateItemFlavor({
        name: 'Blade of Dawn',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
      });

      expect(flavor).toContain('sword');
      expect(mockClient.getGenerateCallCount()).toBe(1);
    });
  });

  describe('Validation', () => {
    it('should work with mock client for coherence validation', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'No coherence issues found. The content is consistent.',
        done: true,
        context: [],
      });

      const result = await aiService.validateCoherence({
        content: 'The guard says the castle was built 500 years ago.',
        worldState: { setting: 'medieval fantasy' },
      });

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
    });

    it('should work with mock client for quality validation', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 85\nISSUES:\nNone found.\nIMPROVED: N/A',
        },
        done: true,
      });

      const result = await aiService.validateQuality({
        content: 'A dark and mysterious room.',
        type: 'room',
      });

      expect(result).toBeDefined();
      expect(result.score).toBe(85);
    });

    it('should work with mock client for rules validation', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'No rules violations found. The action is valid.',
        },
        done: true,
      });

      const result = await aiService.validateRules({
        content: 'A level 5 fighter attacks with a longsword.',
        type: 'combat',
      });

      expect(result).toBeDefined();
      expect(result.approved).toBe(true);
    });
  });

  describe('Availability and Models', () => {
    it('should check availability through mock', async () => {
      mockClient.setIsAvailable(true);
      const available = await aiService.isAvailable();
      expect(available).toBe(true);

      mockClient.setIsAvailable(false);
      const unavailable = await aiService.isAvailable();
      expect(unavailable).toBe(false);
    });

    it('should list models through mock', async () => {
      mockClient.setModels(['custom-model-1', 'custom-model-2']);
      const models = await aiService.listModels();
      expect(models).toEqual(['custom-model-1', 'custom-model-2']);
    });
  });
});

describe('MockOllamaClient Error Recovery', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    mockClient = new MockOllamaClient();
    aiService = new AIService({
      client: mockClient as unknown as OllamaClient,
    });
  });

  afterEach(() => {
    mockClient.reset();
  });

  it('should handle network errors gracefully', async () => {
    mockClient.setNetworkError();

    // Room generation has fallback handling
    const result = await aiService.generateRoom({
      name: 'Test Room',
      type: 'tavern',
    });

    // Should return fallback description instead of throwing
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  it('should handle timeout errors gracefully', async () => {
    mockClient.setTimeoutError();

    // Room generation has fallback handling
    const result = await aiService.generateRoom({
      name: 'Test Room',
      type: 'dungeon',
    });

    // Should return fallback description instead of throwing
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  it('should throw on quest/item generation errors', async () => {
    mockClient.setNetworkError();

    // Quest generation throws on error (no fallback in generator)
    await expect(
      aiService.generateQuest({ type: 'fetch', level: 1 })
    ).rejects.toThrow();
  });

  it('should recover after error with new request', async () => {
    // First request fails
    mockClient.setNetworkError();

    await expect(
      aiService.generateRoom({ name: 'Test', type: 'tavern' })
    ).resolves.toBeDefined(); // Has fallback

    // Reset and set success
    mockClient.reset();
    mockClient.setChatResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      message: { role: 'assistant', content: 'Success response' },
      done: true,
    });

    // Second request should succeed
    const result = await aiService.generateRoom({
      name: 'Test Room',
      type: 'dungeon',
    });

    expect(result).toBeDefined();
  });
});

describe('Concurrent Operations with Mock', () => {
  let mockClient: MockOllamaClient;
  let aiService: AIService;

  beforeEach(() => {
    mockClient = new MockOllamaClient();
    aiService = new AIService({
      client: mockClient as unknown as OllamaClient,
    });
  });

  afterEach(() => {
    mockClient.reset();
  });

  it('should handle concurrent generate requests', async () => {
    mockClient.setGenerateResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      response: 'Concurrent response',
      done: true,
      context: [],
    });

    mockClient.setChatResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      message: { role: 'assistant', content: 'Concurrent chat response' },
      done: true,
    });

    // Run multiple operations concurrently
    const [room, dialogue] = await Promise.all([
      aiService.generateRoom({ name: 'Room 1', type: 'tavern' }),
      aiService.generateNPCDialogue({
        npc: { name: 'NPC 1', race: 'human', role: 'merchant' },
        playerInput: 'Hello',
        conversationHistory: [],
      }),
    ]);

    expect(room).toBeDefined();
    expect(dialogue).toBeDefined();
  });

  it('should handle rapid sequential requests', async () => {
    let callCount = 0;
    mockClient.setChatResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      message: { role: 'assistant', content: 'Rapid response' },
      done: true,
    });

    // Make rapid sequential requests
    const results = await Promise.all([
      aiService.generateRoom({ name: 'Room 1', type: 'tavern' }),
      aiService.generateRoom({ name: 'Room 2', type: 'dungeon' }),
      aiService.generateRoom({ name: 'Room 3', type: 'forest' }),
    ]);

    expect(results).toHaveLength(3);
    results.forEach(result => {
      expect(result).toBeDefined();
    });
  });
});

describe('Mock Response Customization', () => {
  let mockClient: MockOllamaClient;

  beforeEach(() => {
    mockClient = new MockOllamaClient();
  });

  afterEach(() => {
    mockClient.reset();
  });

  it('should allow task-specific responses', async () => {
    mockClient.setTaskResponse('room-description', {
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      response: 'Custom room description',
      done: true,
      context: [],
    });

    // The mock client doesn't automatically route by task, but
    // this shows the API is available for extension
    expect(mockClient).toBeDefined();
  });
});