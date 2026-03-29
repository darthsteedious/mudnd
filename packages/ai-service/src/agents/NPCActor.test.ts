/**
 * Tests for NPCActor
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NPCActor, NPCActorOptions, NPCResponse } from './NPCActor.js';
import { OllamaClient, ChatMessage } from '../client/OllamaClient.js';
import { PromptBuilder } from '../client/PromptBuilder.js';
import { NPC_DIALOGUE_TEMPLATE, NPC_INTRODUCTION_TEMPLATE } from '../prompts/templates/npc.js';
import { NPCContext } from '../generators/NPCGenerator.js';

// Mock OllamaClient
const createMockClient = () => ({
  chat: vi.fn(),
  generate: vi.fn(),
  isAvailable: vi.fn(),
  listModels: vi.fn(),
  getModelInfo: vi.fn(),
});

type MockClient = ReturnType<typeof createMockClient>;

describe('NPCActor', () => {
  let mockClient: MockClient;
  let builder: PromptBuilder;
  let actor: NPCActor;

  // Default NPC for testing
  const defaultNPC: NPCContext = {
    name: 'Grimjaw',
    race: 'dwarf',
    role: 'merchant',
    personality: 'gruff but fair, loves quality work',
    mood: 'neutral',
    currentLocation: 'The Rusty Tankard',
  };

  beforeEach(() => {
    mockClient = createMockClient();
    builder = new PromptBuilder([NPC_DIALOGUE_TEMPLATE, NPC_INTRODUCTION_TEMPLATE]);
    actor = new NPCActor(mockClient as unknown as OllamaClient, builder);
  });

  describe('constructor', () => {
    it('should create NPCActor with default model', () => {
      expect(actor).toBeDefined();
    });

    it('should accept custom model', () => {
      const customActor = new NPCActor(mockClient as unknown as OllamaClient, builder, 'custom-model');
      expect(customActor).toBeDefined();
    });

    it('should register dialogue template if not present', () => {
      const emptyBuilder = new PromptBuilder();
      new NPCActor(mockClient as unknown as OllamaClient, emptyBuilder);
      expect(emptyBuilder.hasTemplate('npc-dialogue')).toBe(true);
    });
  });

  describe('respond', () => {
    it('should return NPC response with dialogue', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Welcome to my shop! What can I get for you today?',
        },
        done: true,
      };

      mockClient.chat.mockResolvedValue(mockResponse);

      const options: NPCActorOptions = {
        npc: defaultNPC,
        conversationHistory: [],
      };

      const result = await actor.respond('Hello!', options);

      expect(result.dialogue).toBe('Welcome to my shop! What can I get for you today?');
      expect(mockClient.chat).toHaveBeenCalledTimes(1);
    });

    it('should maintain conversation history', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'As I mentioned before, the sword is 50 gold.',
        },
        done: true,
      };

      mockClient.chat.mockResolvedValue(mockResponse);

      const conversationHistory: ChatMessage[] = [
        { role: 'user', content: 'How much for this sword?' },
        { role: 'assistant', content: 'That fine blade will cost you 50 gold.' },
      ];

      const options: NPCActorOptions = {
        npc: defaultNPC,
        conversationHistory,
      };

      await actor.respond('I asked about the sword already.', options);

      const callArgs = mockClient.chat.mock.calls[0][0];
      expect(callArgs.messages).toHaveLength(4); // system + 2 history + prompt
    });

    it('should handle different NPC roles', async () => {
      const enemyNPC: NPCContext = {
        name: 'Dark Wizard',
        race: 'human',
        role: 'enemy',
        mood: 'hostile',
      };

      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: '*draws weapon* You dare challenge me?',
        },
        done: true,
      });

      const options: NPCActorOptions = {
        npc: enemyNPC,
        conversationHistory: [],
      };

      const result = await actor.respond('Prepare to die!', options);

      expect(result.dialogue).toContain('draws weapon');
      expect(result.action).toBe('draws weapon');
    });

    it('should detect quest offers in dialogue', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: "I have a quest for you! Will you help me retrieve the stolen artifact?",
        },
        done: true,
      });

      const questGiver: NPCContext = {
        name: 'Elder Marcus',
        race: 'human',
        role: 'quest-giver',
      };

      const options: NPCActorOptions = {
        npc: questGiver,
        conversationHistory: [],
      };

      const result = await actor.respond('What brings you here?', options);

      expect(result.questOffered).toBeDefined();
      expect(result.questOffered).toContain('quest');
    });

    it('should detect information given in dialogue', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: "You can find the blacksmith at the northern end of town. Just look for the smoke.",
        },
        done: true,
      });

      const options: NPCActorOptions = {
        npc: defaultNPC,
        conversationHistory: [],
      };

      const result = await actor.respond('Where is the blacksmith?', options);

      expect(result.informationGiven).toBeDefined();
      expect(result.informationGiven!.length).toBeGreaterThan(0);
    });

    it('should throw error on API failure', async () => {
      mockClient.chat.mockRejectedValue(new Error('Network error'));

      const options: NPCActorOptions = {
        npc: defaultNPC,
        conversationHistory: [],
      };

      await expect(actor.respond('Hello!', options)).rejects.toThrow('Failed to generate NPC response');
    });
  });

  describe('initializeDialogue', () => {
    it('should return greeting for NPC', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'A stout dwarf with a braided beard stands behind the counter. He looks up as you approach, wiping his hands on his apron.',
        },
        done: true,
      });

      const result = await actor.initializeDialogue(defaultNPC);

      expect(result).toContain('dwarf');
      expect(mockClient.chat).toHaveBeenCalledTimes(1);
    });

    it('should use NPC properties in introduction', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Grimjaw the dwarf merchant greets you.',
        },
        done: true,
      });

      await actor.initializeDialogue(defaultNPC);

      const callArgs = mockClient.chat.mock.calls[0][0];
      const systemMessage = callArgs.messages[0];
      expect(systemMessage.role).toBe('system');
    });

    it('should throw error on API failure', async () => {
      mockClient.chat.mockRejectedValue(new Error('Connection failed'));

      await expect(actor.initializeDialogue(defaultNPC)).rejects.toThrow('Failed to initialize dialogue');
    });
  });

  describe('generateFarewell', () => {
    it('should return farewell message', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Safe travels, friend. Come back when you need quality goods!',
        },
        done: true,
      });

      const result = await actor.generateFarewell(defaultNPC);

      expect(result).toContain('Safe travels');
      expect(mockClient.chat).toHaveBeenCalledTimes(1);
    });

    it('should use NPC personality in farewell', async () => {
      const gruffNPC: NPCContext = {
        name: 'Grimjaw',
        race: 'dwarf',
        role: 'merchant',
        personality: 'gruff and direct',
        mood: 'neutral',
      };

      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Hmph. Come back when you have coin.',
        },
        done: true,
      });

      const result = await actor.generateFarewell(gruffNPC);

      expect(result).toBeTruthy();
    });

    it('should throw error on API failure', async () => {
      mockClient.chat.mockRejectedValue(new Error('Timeout'));

      await expect(actor.generateFarewell(defaultNPC)).rejects.toThrow('Failed to generate farewell');
    });
  });

  describe('generateReaction', () => {
    it('should return NPC reaction to event', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: '*eyes widen* What in the nine hells was that?!',
        },
        done: true,
      });

      const result = await actor.generateReaction(defaultNPC, 'A loud explosion is heard nearby.');

      expect(result).toContain('eyes widen');
      expect(mockClient.chat).toHaveBeenCalledTimes(1);
    });

    it('should include world context when provided', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Another attack? This is becoming common.',
        },
        done: true,
      });

      await actor.generateReaction(defaultNPC, 'A goblin raid begins', 'The town has been under frequent attacks.');

      const callArgs = mockClient.chat.mock.calls[0][0];
      const promptMessage = callArgs.messages[1];
      expect(promptMessage.content).toContain('World context');
    });

    it('should adapt reaction to NPC personality', async () => {
      const hostileNPC: NPCContext = {
        name: 'Bandit Chief',
        race: 'human',
        role: 'enemy',
        mood: 'hostile',
      };

      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: '*grabs sword* Time to kill.',
        },
        done: true,
      });

      const result = await actor.generateReaction(hostileNPC, 'An adventurer enters the room.');

      expect(result).toContain('grabs sword');
    });

    it('should throw error on API failure', async () => {
      mockClient.chat.mockRejectedValue(new Error('API error'));

      await expect(actor.generateReaction(defaultNPC, 'Something happens')).rejects.toThrow('Failed to generate reaction');
    });
  });

  describe('parseResponse', () => {
    it('should extract action from asterisk-wrapped text', () => {
      // Access private method for testing
      const actor2 = new NPCActor(mockClient as unknown as OllamaClient, builder);

      // Test through respond method
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: '*draws sword* Come closer if you dare!',
        },
        done: true,
      });

      return actor2.respond('Hello', { npc: defaultNPC, conversationHistory: [] })
        .then((result: NPCResponse) => {
          expect(result.action).toBe('draws sword');
        });
    });

    it('should detect friendly mood change', () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Thank you so much for your help! I am pleased to meet you.',
        },
        done: true,
      });

      return actor.respond('Hello', { npc: defaultNPC, conversationHistory: [] })
        .then((result: NPCResponse) => {
          expect(result.mood).toBe('friendly');
        });
    });

    it('should detect hostile mood change', () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: "I am furious! How dare you insult me!",
        },
        done: true,
      });

      return actor.respond('You are ugly', { npc: defaultNPC, conversationHistory: [] })
        .then((result: NPCResponse) => {
          expect(result.mood).toBe('hostile');
        });
    });
  });

  describe('error handling', () => {
    it('should handle network errors gracefully', async () => {
      mockClient.chat.mockRejectedValue(new Error('Network timeout'));

      await expect(actor.respond('Hello', {
        npc: defaultNPC,
        conversationHistory: [],
      })).rejects.toThrow();
    });

    it('should handle malformed responses gracefully', async () => {
      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: '',
        },
        done: true,
      });

      const result = await actor.respond('Hello', {
        npc: defaultNPC,
        conversationHistory: [],
      });

      expect(result.dialogue).toBe('');
    });
  });

  describe('different NPC roles', () => {
    it('should handle quest-giver NPC', async () => {
      const questGiver: NPCContext = {
        name: 'Village Elder',
        race: 'human',
        role: 'quest-giver',
        questContext: 'Lost artifacts in the ancient ruins',
      };

      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: "I have a task for you. The ancient ruins hold secrets we must uncover.",
        },
        done: true,
      });

      const result = await actor.respond('What can you tell me?', {
        npc: questGiver,
        conversationHistory: [],
      });

      expect(result.dialogue).toBeTruthy();
    });

    it('should handle enemy NPC', async () => {
      const enemy: NPCContext = {
        name: 'Goblin Scout',
        race: 'goblin',
        role: 'enemy',
        mood: 'hostile',
      };

      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: '*snarls* Get out of my territory!',
        },
        done: true,
      });

      const result = await actor.respond('Hello', {
        npc: enemy,
        conversationHistory: [],
      });

      expect(result.dialogue).toContain('snarls');
    });

    it('should handle ally NPC', async () => {
      const ally: NPCContext = {
        name: 'Fellow Adventurer',
        race: 'elf',
        role: 'ally',
        mood: 'friendly',
      };

      mockClient.chat.mockResolvedValue({
        model: 'llama3.2',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant' as const,
          content: 'Friend! Good to see you again.',
        },
        done: true,
      });

      const result = await actor.respond('Hello', {
        npc: ally,
        conversationHistory: [],
      });

      expect(result.dialogue).toContain('Friend');
    });
  });
});