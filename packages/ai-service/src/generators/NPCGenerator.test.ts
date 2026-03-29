/**
 * Tests for NPCGenerator
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient, OllamaError } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { NPCGenerator, type NPCContext, type NPCDialogueOptions, type NPCPersonalityResult } from './NPCGenerator';
import {
  NPC_PERSONALITY_TEMPLATE,
  NPC_DIALOGUE_TEMPLATE,
  NPC_INTRODUCTION_TEMPLATE,
} from '../prompts/templates/npc';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('NPCGenerator', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let generator: NPCGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([NPC_PERSONALITY_TEMPLATE, NPC_DIALOGUE_TEMPLATE, NPC_INTRODUCTION_TEMPLATE]);
    generator = new NPCGenerator(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generatePersonality()', () => {
    it('returns personality result', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Core Traits:** Gruff but caring, perfectionist craftsman, deeply superstitious about quality
**Mannerisms:** Rubs his beard when thinking, uses dwarvish curses under his breath
**Motivations:** Wants to forge a weapon worthy of legend, hopes to train a worthy apprentice
**Attitude:** Initially dismissive of adventurers, but warms up to those who appreciate fine craftsmanship
**Quirk:** Inspects every coin he receives by biting it, claims he can taste counterfeits`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Grimjaw',
        race: 'dwarf',
        role: 'merchant',
        currentLocation: 'The Rusty Tankard',
      };

      const result = await generator.generatePersonality(context);

      expect(result.name).toBe('Grimjaw');
      expect(result.personality).toBeTruthy();
      expect(result.voiceStyle).toBeTruthy();
      expect(result.motivations).toBeInstanceOf(Array);
      expect(result.quirks).toBeInstanceOf(Array);
    });

    it('handles different NPC roles', async () => {
      const roles: Array<NPCContext['role']> = ['merchant', 'quest-giver', 'enemy', 'neutral', 'ally'];

      for (const role of roles) {
        const mockResponse = {
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: `**Core Traits:** Test traits for ${role}\n**Mannerisms:** Test mannerisms\n**Motivations:** Test motivation\n**Quirk:** Test quirk`,
          done: true,
          context: [],
        };

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        });

        const context: NPCContext = {
          name: `Test NPC`,
          race: 'human',
          role,
        };

        const result = await generator.generatePersonality(context);
        expect(result.name).toBe('Test NPC');
        expect(result.personality).toContain('Test traits');
      }

      expect(mockFetch).toHaveBeenCalledTimes(roles.length);
    });

    it('includes faction in prompt when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Core Traits:** Loyal guild member\n**Mannerisms:** Shows guild signet\n**Quirk:** Always checks guild standings`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Guild Member',
        race: 'human',
        role: 'merchant',
        faction: 'Iron Guild',
      };

      await generator.generatePersonality(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('Iron Guild');
    });

    it('includes alignment hint when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Core Traits:** Neutral good alignment\n**Mannerisms:** Helpful demeanor`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Lyria',
        race: 'half-elf',
        role: 'neutral',
        alignmentHint: 'neutral good',
      };

      await generator.generatePersonality(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('neutral good');
    });

    it('returns fallback personality on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const context: NPCContext = {
        name: 'Test NPC',
        race: 'human',
        role: 'merchant',
      };

      const result = await generator.generatePersonality(context);

      // Should return fallback personality
      expect(result.name).toBe('Test NPC');
      expect(result.personality).toBeTruthy();
      expect(result.voiceStyle).toBeTruthy();
      expect(result.motivations).toBeInstanceOf(Array);
    });

    it('uses default model when not specified', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Core Traits:** Test',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Test',
        race: 'human',
        role: 'neutral',
      };

      await generator.generatePersonality(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe('llama2');
    });

    it('accepts custom model parameter', async () => {
      const mockResponse = {
        model: 'mistral',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Core Traits:** Test',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Test',
        race: 'human',
        role: 'neutral',
      };

      await generator.generatePersonality(context, 'mistral');

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe('mistral');
    });
  });

  describe('generateDialogue()', () => {
    it('returns response string', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '*Grimjaw looks up from his forge* "What can I get for you today?"',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Grimjaw',
          race: 'dwarf',
          role: 'merchant',
          personality: 'gruff but caring',
        },
        playerInput: 'Hello, what do you have for sale?',
      };

      const dialogue = await generator.generateDialogue(options);

      expect(dialogue).toBeTruthy();
      expect(typeof dialogue).toBe('string');
    });

    it('uses conversation history', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'As I mentioned before, the finest steel in town.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Grimjaw',
          race: 'dwarf',
          role: 'merchant',
        },
        playerInput: "What was that about your wares again?",
        conversationHistory: [
          { role: 'user', content: 'Hello' },
          { role: 'assistant', content: 'Greetings! Looking for quality steel?' },
        ],
      };

      await generator.generateDialogue(options);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      // Should include conversation history in messages
      expect(body.messages.length).toBeGreaterThan(2);
    });

    it('handles different NPC moods', async () => {
      const moods: Array<NPCContext['mood']> = ['friendly', 'neutral', 'hostile', 'suspicious'];

      for (const mood of moods) {
        const mockResponse = {
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: {
            role: 'assistant',
            content: `Response for ${mood} mood`,
          },
          done: true,
        };

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        });

        const options: NPCDialogueOptions = {
          npc: {
            name: 'Test NPC',
            race: 'human',
            role: 'neutral',
            mood,
          },
          playerInput: 'Hello',
        };

        const dialogue = await generator.generateDialogue(options);
        expect(dialogue).toBe(`Response for ${mood} mood`);
      }

      expect(mockFetch).toHaveBeenCalledTimes(moods.length);
    });

    it('includes knowledge topics when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Let me tell you about the local ruins...',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Old Bram',
          race: 'human',
          role: 'neutral',
        },
        playerInput: 'Tell me about the area.',
        knowledgeTopics: ['local ruins', 'treasure', 'monsters'],
      };

      await generator.generateDialogue(options);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages.some((m: { content: string }) => m.content.includes('local ruins'))).toBe(true);
    });

    it('includes relationship when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Good to see you again, friend!',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Lyria',
          race: 'half-elf',
          role: 'ally',
        },
        playerInput: 'Hello!',
        relationship: 'trusted friend',
      };

      await generator.generateDialogue(options);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages.some((m: { content: string }) => m.content.includes('trusted friend'))).toBe(true);
    });

    it('returns fallback dialogue on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Test NPC',
          race: 'human',
          role: 'merchant',
          mood: 'friendly',
        },
        playerInput: 'Hello',
      };

      const dialogue = await generator.generateDialogue(options);

      // Should return fallback dialogue
      expect(dialogue).toBeTruthy();
      expect(typeof dialogue).toBe('string');
    });

    it('returns appropriate fallback for each role', async () => {
      const roles: Array<NPCContext['role']> = ['merchant', 'quest-giver', 'enemy', 'neutral', 'ally'];

      for (const role of roles) {
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 400,
          statusText: 'Bad Request',
          text: () => Promise.resolve('{"error": "bad request"}'),
        });

        const options: NPCDialogueOptions = {
          npc: {
            name: 'Test NPC',
            race: 'human',
            role,
          },
          playerInput: 'Hello',
        };

        const dialogue = await generator.generateDialogue(options);
        expect(dialogue).toBeTruthy();
      }
    });
  });

  describe('generateIntroduction()', () => {
    it('returns greeting', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'A muscular dwarf stands before a roaring forge, his braided beard swaying with each powerful strike of his hammer.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const npc: NPCContext = {
        name: 'Grimjaw',
        race: 'dwarf',
        role: 'merchant',
        currentLocation: 'The Rusty Tankard',
        personality: 'gruff perfectionist',
      };

      const introduction = await generator.generateIntroduction(npc);

      expect(introduction).toBeTruthy();
      expect(typeof introduction).toBe('string');
    });

    it('includes NPC details in introduction', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'A half-elf innkeeper with kind eyes welcomes you warmly.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const npc: NPCContext = {
        name: 'Lyria Nightwhisper',
        race: 'half-elf',
        role: 'neutral',
        currentLocation: 'The Rusty Tankard',
      };

      await generator.generateIntroduction(npc);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('Lyria Nightwhisper');
      expect(body.prompt).toContain('half-elf');
    });

    it('includes backstory as notable features', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'An ancient stone guardian with glowing runes stands motionless.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const npc: NPCContext = {
        name: 'Ancient Guardian',
        race: 'construct',
        role: 'neutral',
        backstory: 'massive stone skin, glowing runes, ancient protector',
      };

      await generator.generateIntroduction(npc);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('massive stone skin');
    });

    it('returns fallback introduction on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const npc: NPCContext = {
        name: 'Test NPC',
        race: 'human',
        role: 'merchant',
        currentLocation: 'Test Location',
      };

      const introduction = await generator.generateIntroduction(npc);

      // Should return fallback introduction
      expect(introduction).toBeTruthy();
      expect(introduction).toContain('Test NPC');
      expect(introduction).toContain('human');
    });

    it('handles different NPC roles in introductions', async () => {
      const roles: Array<NPCContext['role']> = ['merchant', 'quest-giver', 'enemy', 'neutral', 'ally'];

      for (const role of roles) {
        const mockResponse = {
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: `Introduction for ${role}`,
          done: true,
          context: [],
        };

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        });

        const npc: NPCContext = {
          name: 'Test NPC',
          race: 'human',
          role,
        };

        const introduction = await generator.generateIntroduction(npc);
        expect(introduction).toBeTruthy();
      }

      expect(mockFetch).toHaveBeenCalledTimes(roles.length);
    });
  });

  describe('error handling', () => {
    it('handles network errors gracefully in generatePersonality', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const context: NPCContext = {
        name: 'Test NPC',
        race: 'human',
        role: 'merchant',
      };

      const result = await generator.generatePersonality(context);

      // Should return fallback without throwing
      expect(result.name).toBe('Test NPC');
      expect(result.personality).toBeTruthy();
    });

    it('handles network errors gracefully in generateDialogue', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Test NPC',
          race: 'human',
          role: 'merchant',
        },
        playerInput: 'Hello',
      };

      const dialogue = await generator.generateDialogue(options);

      // Should return fallback dialogue
      expect(dialogue).toBeTruthy();
    });

    it('handles network errors gracefully in generateIntroduction', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const npc: NPCContext = {
        name: 'Test NPC',
        race: 'human',
        role: 'merchant',
      };

      const introduction = await generator.generateIntroduction(npc);

      // Should return fallback introduction
      expect(introduction).toBeTruthy();
    });

    it('handles OllamaError correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('{"error": "model not found"}'),
      });

      const context: NPCContext = {
        name: 'Test NPC',
        race: 'human',
        role: 'merchant',
      };

      // Should not throw, should return fallback
      const result = await generator.generatePersonality(context);
      expect(result.name).toBe('Test NPC');
    });
  });

  describe('personality parsing', () => {
    it('parses structured personality response correctly', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Core Traits:** Gruff but caring, perfectionist craftsman
**Mannerisms:** Rubs beard, speaks in dwarvish curses
**Motivations:** Forge legendary weapon, train apprentice
**Attitude:** Dismissive at first, warms to those who appreciate craft
**Quirk:** Bites every coin to check for counterfeits`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Grimjaw',
        race: 'dwarf',
        role: 'merchant',
      };

      const result = await generator.generatePersonality(context);

      expect(result.name).toBe('Grimjaw');
      expect(result.voiceStyle).toContain('Rubs beard');
      expect(result.motivations.length).toBeGreaterThan(0);
      expect(result.quirks.length).toBeGreaterThan(0);
    });

    it('handles unstructured response gracefully', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'This is a simple unstructured personality description without formatting.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: NPCContext = {
        name: 'Simple NPC',
        race: 'human',
        role: 'neutral',
      };

      const result = await generator.generatePersonality(context);

      expect(result.name).toBe('Simple NPC');
      expect(result.personality).toBe('This is a simple unstructured personality description without formatting.');
    });
  });

  describe('fallback responses', () => {
    it('provides role-appropriate fallback personalities', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const context: NPCContext = {
        name: 'Merchant NPC',
        race: 'human',
        role: 'merchant',
        currentLocation: 'Marketplace',
      };

      const result = await generator.generatePersonality(context);

      expect(result.name).toBe('Merchant NPC');
      expect(result.personality).toContain('practical');
      expect(result.voiceStyle).toContain('business');
    });

    it('provides mood-appropriate fallback dialogue', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Hostile NPC',
          race: 'orc',
          role: 'enemy',
          mood: 'hostile',
        },
        playerInput: 'Hello',
      };

      const dialogue = await generator.generateDialogue(options);

      expect(dialogue).toContain('*glowers*');
    });

    it('provides role-appropriate fallback introductions', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const npc: NPCContext = {
        name: 'Shopkeeper',
        race: 'human',
        role: 'merchant',
        currentLocation: 'Town Square',
      };

      const introduction = await generator.generateIntroduction(npc);

      expect(introduction).toContain('Shopkeeper');
      expect(introduction).toContain('human');
      expect(introduction).toContain('merchant');
    });
  });
});