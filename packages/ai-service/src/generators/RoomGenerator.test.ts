/**
 * Tests for RoomGenerator
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient, OllamaError } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { RoomGenerator, type RoomContext } from './RoomGenerator';
import { ROOM_DESCRIPTION_TEMPLATE } from '../prompts/templates/room';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('RoomGenerator', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let generator: RoomGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([ROOM_DESCRIPTION_TEMPLATE]);
    generator = new RoomGenerator(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generate()', () => {
    it('returns description string', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'The Rusty Tankard welcomes you with warmth and the scent of spiced ale.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'The Rusty Tankard',
        type: 'tavern',
        atmosphere: 'peaceful',
        time: 'evening',
      };

      const description = await generator.generate(context);

      expect(description).toBe('The Rusty Tankard welcomes you with warmth and the scent of spiced ale.');
    });

    it('includes sensory details in generated descriptions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'The cold stone walls drip with moisture. You hear the distant sound of dripping water and smell the musty odor of ancient stone.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Dark Cave',
        type: 'cave',
        atmosphere: 'mysterious',
      };

      const description = await generator.generate(context);

      // Verify the call was made with proper prompt
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages).toBeDefined();
      expect(body.messages[0].role).toBe('system');
      expect(body.messages[1].role).toBe('user');
      expect(body.messages[1].content).toContain('Dark Cave');
      expect(body.messages[1].content).toContain('cave');
    });

    it('handles different room types', async () => {
      const roomTypes = ['tavern', 'dungeon', 'forest', 'castle', 'cave', 'shop', 'temple', 'house'] as const;

      for (const type of roomTypes) {
        const mockResponse = {
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: {
            role: 'assistant',
            content: `Description for ${type}`,
          },
          done: true,
        };

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        });

        const context: RoomContext = {
          name: `Test ${type}`,
          type,
        };

        const description = await generator.generate(context);
        expect(description).toBe(`Description for ${type}`);
      }

      expect(mockFetch).toHaveBeenCalledTimes(roomTypes.length);
    });

    it('respects atmosphere setting', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'An eerie silence fills the haunted hall. Shadows move of their own accord.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Haunted Manor',
        type: 'house',
        atmosphere: 'haunted',
      };

      const description = await generator.generate(context);

      // Verify atmosphere was included in prompt
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('haunted');
    });

    it('handles light/dark variations', async () => {
      const lightingTests: Array<{ lighting: 'bright' | 'dim' | 'dark'; expectedHint: string }> = [
        { lighting: 'bright', expectedHint: 'bright' },
        { lighting: 'dim', expectedHint: 'dim' },
        { lighting: 'dark', expectedHint: 'dark' },
      ];

      for (const { lighting, expectedHint } of lightingTests) {
        const mockResponse = {
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: {
            role: 'assistant',
            content: `Description in ${lighting} lighting`,
          },
          done: true,
        };

        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        });

        const context: RoomContext = {
          name: 'Test Room',
          type: 'dungeon',
          lighting,
        };

        await generator.generate(context);

        const callArgs = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
        const body = JSON.parse(callArgs[1].body);
        expect(body.messages[1].content).toContain(expectedHint);
      }
    });

    it('handles bright lighting with visibility instructions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Bright sunlight illuminates every corner of the room.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Sunlit Chamber',
        type: 'castle',
        lighting: 'bright',
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('well-lit');
    });

    it('handles dark lighting with sensory focus', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'In the pitch black, you rely on sound and smell to navigate.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Dark Cellar',
        type: 'dungeon',
        lighting: 'dark',
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('darkness');
    });

    it('error handling with fallback', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const context: RoomContext = {
        name: 'Fallback Room',
        type: 'tavern',
      };

      const description = await generator.generate(context);

      // Should return fallback description
      expect(description).toContain('tavern');
      expect(description).toContain('ale');
    });

    it('returns fallback when AI response is empty', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Empty Room',
        type: 'dungeon',
      };

      const description = await generator.generate(context);

      // Should return fallback description
      expect(description).toContain('stone');
    });

    it('uses fallback description on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const context: RoomContext = {
        name: 'Network Error Room',
        type: 'forest',
      };

      const description = await generator.generate(context);

      // Should return fallback description
      expect(description).toContain('forest');
    });

    it('includes items in context', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'A room with various items.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Treasure Room',
        type: 'dungeon',
        items: ['golden chalice', 'ancient sword', 'mysterious orb'],
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('golden chalice');
      expect(body.messages[1].content).toContain('ancient sword');
      expect(body.messages[1].content).toContain('mysterious orb');
    });

    it('includes NPCs in context', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'NPCs are present in the room.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Busy Tavern',
        type: 'tavern',
        npcs: ['bartender', 'patrons', 'bard'],
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('bartender');
      expect(body.messages[1].content).toContain('patrons');
    });

    it('includes exits in context', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Exits lead in various directions.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Crossroads',
        type: 'dungeon',
        exits: ['north to treasure room', 'east to guard chamber', 'south to entrance'],
      };

      await generator.generate(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('north to treasure room');
    });
  });

  describe('generateWithContext()', () => {
    it('returns description and context', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'A mystical temple filled with ancient power.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: RoomContext = {
        name: 'Ancient Temple',
        type: 'temple',
        atmosphere: 'mysterious',
      };

      const result = await generator.generateWithContext(context);

      expect(result.description).toBe('A mystical temple filled with ancient power.');
      expect(result.context).toEqual(context);
    });

    it('returns fallback with context on error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const context: RoomContext = {
        name: 'Test Temple',
        type: 'temple',
        items: ['altar', 'candles'],
      };

      const result = await generator.generateWithContext(context);

      expect(result.description).toContain('sacred space');
      expect(result.context).toEqual(context);
    });
  });

  describe('generateBatch()', () => {
    it('generates multiple descriptions', async () => {
      const contexts: RoomContext[] = [
        { name: 'Room 1', type: 'tavern' },
        { name: 'Room 2', type: 'dungeon' },
        { name: 'Room 3', type: 'forest' },
      ];

      // Mock responses for each context
      contexts.forEach((ctx, i) => {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: `Description for ${ctx.name}`,
            },
            done: true,
          }),
        });
      });

      const descriptions = await generator.generateBatch(contexts);

      expect(descriptions).toHaveLength(3);
      expect(descriptions[0]).toBe('Description for Room 1');
      expect(descriptions[1]).toBe('Description for Room 2');
      expect(descriptions[2]).toBe('Description for Room 3');
    });

    it('handles partial failures with fallbacks', async () => {
      const contexts: RoomContext[] = [
        { name: 'Success Room', type: 'tavern' },
        { name: 'Fail Room', type: 'dungeon' },
        { name: 'Another Success', type: 'forest' },
      ];

      // First succeeds
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'Success description' },
          done: true,
        }),
      });

      // Second fails
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Third succeeds
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'Another success' },
          done: true,
        }),
      });

      const descriptions = await generator.generateBatch(contexts);

      expect(descriptions).toHaveLength(3);
      expect(descriptions[0]).toBe('Success description');
      expect(descriptions[1]).toContain('stone'); // fallback
      expect(descriptions[2]).toBe('Another success');
    });
  });

  describe('default atmosphere', () => {
    it('applies default atmosphere based on room type', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Test' },
        done: true,
      };

      // Test dungeon defaults to 'dangerous'
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({ name: 'Test', type: 'dungeon' });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('dangerous');

      // Test castle defaults to 'mysterious'
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({ name: 'Test', type: 'castle' });

      const secondCallArgs = mockFetch.mock.calls[1];
      const secondBody = JSON.parse(secondCallArgs[1].body);
      expect(secondBody.messages[1].content).toContain('mysterious');
    });
  });

  describe('constructor', () => {
    it('registers room template if not already present', () => {
      const emptyBuilder = new PromptBuilder();
      const newGenerator = new RoomGenerator(client, emptyBuilder);

      expect(emptyBuilder.hasTemplate(ROOM_DESCRIPTION_TEMPLATE.id)).toBe(true);
    });

    it('accepts custom model name', () => {
      const customGenerator = new RoomGenerator(client, builder, 'mistral');
      expect(customGenerator).toBeInstanceOf(RoomGenerator);
    });

    it('uses default model when not specified', () => {
      const defaultGenerator = new RoomGenerator(client, builder);
      expect(defaultGenerator).toBeInstanceOf(RoomGenerator);
    });
  });

  describe('time of day', () => {
    it('includes time of day in prompt', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Night description' },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({
        name: 'Night Tavern',
        type: 'tavern',
        time: 'night',
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('night');
    });
  });

  describe('hazards', () => {
    it('includes hazards in prompt when specified', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Dangerous room description' },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({
        name: 'Trap Room',
        type: 'dungeon',
        hazards: ['spike trap', 'poison gas', 'collapsing ceiling'],
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[1].content).toContain('spike trap');
      expect(body.messages[1].content).toContain('poison gas');
    });
  });

  describe('fallback descriptions', () => {
    it('enhances fallback with items', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const description = await generator.generate({
        name: 'Test Room',
        type: 'tavern',
        items: ['table', 'chairs', 'bar'],
      });

      expect(description).toContain('table');
      expect(description).toContain('chairs');
      expect(description).toContain('bar');
    });

    it('enhances fallback with NPCs', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const description = await generator.generate({
        name: 'Test Room',
        type: 'shop',
        npcs: ['shopkeeper', 'customer'],
      });

      expect(description).toContain('shopkeeper');
      expect(description).toContain('customer');
    });

    it('enhances fallback with exits', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const description = await generator.generate({
        name: 'Test Room',
        type: 'cave',
        exits: ['north to deeper cave', 'south to entrance'],
      });

      expect(description).toContain('north to deeper cave');
      expect(description).toContain('south to entrance');
    });

    it('uses type-specific fallback', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const description = await generator.generate({
        name: 'Test Temple',
        type: 'temple',
      });

      expect(description).toContain('sacred');
      expect(description).toContain('Candles');
    });
  });

  describe('API call parameters', () => {
    it('uses correct model', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Test' },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({ name: 'Test', type: 'tavern' });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe('llama2');
    });

    it('uses custom model when specified', async () => {
      const customGenerator = new RoomGenerator(client, builder, 'mistral');

      const mockResponse = {
        model: 'mistral',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Test' },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await customGenerator.generate({ name: 'Test', type: 'tavern' });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe('mistral');
    });

    it('uses appropriate temperature', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Test' },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({ name: 'Test', type: 'tavern' });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.options.temperature).toBe(0.7);
    });

    it('sends system message', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: { role: 'assistant', content: 'Test' },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await generator.generate({ name: 'Test', type: 'tavern' });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[0].role).toBe('system');
      expect(body.messages[0].content).toContain('dungeon master');
    });
  });
});