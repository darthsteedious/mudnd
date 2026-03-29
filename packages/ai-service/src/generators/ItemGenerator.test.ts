/**
 * Tests for ItemGenerator
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { ItemGenerator, type ItemContext, type ItemFlavorResult } from './ItemGenerator';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('ItemGenerator', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let generator: ItemGenerator;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder();
    generator = new ItemGenerator(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create generator with default options', () => {
      const gen = new ItemGenerator(client, builder);
      expect(gen).toBeInstanceOf(ItemGenerator);
    });

    it('should accept custom model option', () => {
      const gen = new ItemGenerator(client, builder, { model: 'mistral' });
      expect(gen).toBeInstanceOf(ItemGenerator);
    });

    it('should accept temperature option', () => {
      const gen = new ItemGenerator(client, builder, { temperature: 0.5 });
      expect(gen).toBeInstanceOf(ItemGenerator);
    });

    it('should accept includeExamples option', () => {
      const gen = new ItemGenerator(client, builder, { includeExamples: false });
      expect(gen).toBeInstanceOf(ItemGenerator);
    });

    it('should register templates with builder', () => {
      const newBuilder = new PromptBuilder();
      new ItemGenerator(client, newBuilder);

      expect(newBuilder.hasTemplate('item-flavor')).toBe(true);
      expect(newBuilder.hasTemplate('item-description')).toBe(true);
      expect(newBuilder.hasTemplate('item-magical')).toBe(true);
    });
  });

  describe('generateFlavor()', () => {
    it('should return flavor text for a weapon', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'The blade gleams with an ancient power, its edge honed to impossible sharpness.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Ancient Blade',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
      };

      const result = await generator.generateFlavor(context);

      expect(result).toBe('The blade gleams with an ancient power, its edge honed to impossible sharpness.');
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/generate',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Ancient Blade'),
        })
      );
    });

    it('should include optional context in prompt', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Flavor text response',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Dragon Scale Armor',
        type: 'armor',
        rarity: 'very-rare',
        origin: 'Dragon\'s lair',
        materials: ['dragon scales', 'enchanted leather'],
        previousOwner: 'Ancient warrior',
      };

      await generator.generateFlavor(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('Dragon Scale Armor');
      expect(body.prompt).toContain('armor');
      expect(body.prompt).toContain('very-rare');
      expect(body.prompt).toContain("Dragon's lair");
      expect(body.prompt).toContain('dragon scales, enchanted leather');
      expect(body.prompt).toContain('Ancient warrior');
    });

    it('should respect includeExamples option', async () => {
      const genNoExamples = new ItemGenerator(client, builder, { includeExamples: false });

      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Flavor text',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Test Item',
        type: 'misc',
        rarity: 'common',
      };

      await genNoExamples.generateFlavor(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).not.toContain('Input:');
      expect(body.prompt).not.toContain('Output:');
    });

    it('should use custom model when specified', async () => {
      const customGenerator = new ItemGenerator(client, builder, { model: 'mistral' });

      const mockResponse = {
        model: 'mistral',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Custom model response',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Test Item',
        type: 'potion',
        rarity: 'uncommon',
      };

      await customGenerator.generateFlavor(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe('mistral');
    });

    it('should handle different rarities', async () => {
      const rarities: Array<'common' | 'uncommon' | 'rare' | 'very-rare' | 'legendary'> = [
        'common',
        'uncommon',
        'rare',
        'very-rare',
        'legendary',
      ];

      for (const rarity of rarities) {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: `${rarity} item flavor`,
              done: true,
              context: [],
            }),
        });

        const context: ItemContext = {
          name: 'Test Item',
          type: 'weapon',
          rarity,
        };

        const result = await generator.generateFlavor(context);
        expect(result).toBe(`${rarity} item flavor`);
      }
    });
  });

  describe('generateDescription()', () => {
    it('should return full description', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'A masterfully crafted longsword with ancient runes etched along the blade...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Ancient Sword',
        type: 'weapon',
        rarity: 'rare',
        quality: 'excellent',
      };

      const result = await generator.generateDescription(context);

      expect(result).toContain('masterfully crafted');
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/generate',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should include known properties for identified items', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Detailed description with magical properties visible...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Enchanted Blade',
        type: 'weapon',
        rarity: 'uncommon',
        magical: true,
        knownProperties: ['+1 to attack', 'glows near undead'],
      };

      await generator.generateDescription(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('+1 to attack, glows near undead');
    });

    it('should include damage information when provided', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'The item shows signs of wear...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Worn Shield',
        type: 'armor',
        rarity: 'common',
        damage: 'scratched surface, dented edge',
      };

      await generator.generateDescription(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('scratched surface, dented edge');
    });

    it('should use default quality when not specified', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Description text',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Simple Item',
        type: 'misc',
        rarity: 'common',
      };

      await generator.generateDescription(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('good'); // default quality
    });
  });

  describe('generateMagicalProperties()', () => {
    it('should return empty array for non-magical items', async () => {
      const context: ItemContext = {
        name: 'Steel Sword',
        type: 'weapon',
        rarity: 'common',
        magical: false,
      };

      const result = await generator.generateMagicalProperties(context);

      expect(result).toEqual([]);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should return properties for magical items', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**Activation:** Attunement required.

**Primary Effect:** +1 bonus to attack and damage rolls.

**Passive Effect:** Glows faintly near danger.`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Enchanted Sword',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
        powerLevel: 'moderate',
      };

      const result = await generator.generateMagicalProperties(context);

      expect(result.length).toBeGreaterThan(0);
      expect(result.some((p) => p.includes('Activation'))).toBe(true);
      expect(result.some((p) => p.includes('Primary Effect'))).toBe(true);
    });

    it('should include theme and creator when provided', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Magical properties here...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Ancient Staff',
        type: 'weapon',
        rarity: 'very-rare',
        magical: true,
        theme: 'fire magic',
        creator: 'The Fire Mage',
      };

      await generator.generateMagicalProperties(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('fire magic');
      expect(body.prompt).toContain('The Fire Mage');
    });

    it('should include curse information when present', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Cursed properties...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Cursed Amulet',
        type: 'misc',
        rarity: 'rare',
        magical: true,
        curse: true,
      };

      await generator.generateMagicalProperties(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('Has curse');
    });

    it('should use default power level based on rarity', async () => {
      const mockResponse = {
        model: 'llama3.2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Properties...',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const context: ItemContext = {
        name: 'Legendary Blade',
        type: 'weapon',
        rarity: 'legendary',
        magical: true,
        // No powerLevel specified - should default to 'major' for legendary
      };

      await generator.generateMagicalProperties(context);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.prompt).toContain('major');
    });
  });

  describe('generateFullItem()', () => {
    it('should return complete item data', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'A gleaming blade of ancient origin...',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'The blade shows master craftsmanship...',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: '**Primary Effect:** +2 to attack.',
              done: true,
              context: [],
            }),
        });

      const context: ItemContext = {
        name: 'Legendary Sword',
        type: 'weapon',
        rarity: 'legendary',
        magical: true,
        level: 15,
      };

      const result = await generator.generateFullItem(context);

      expect(result.name).toBe('Legendary Sword');
      expect(result.flavor).toBe('A gleaming blade of ancient origin...');
      expect(result.description).toBe('The blade shows master craftsmanship...');
      expect(result.magicalProperties).toBeDefined();
      expect(result.magicalProperties!.length).toBeGreaterThan(0);
      expect(result.value).toBeDefined();
      expect(result.value!.gold).toBeGreaterThan(0);
    });

    it('should omit magical properties for non-magical items', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'A simple iron sword...',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'Basic iron sword with worn grip...',
              done: true,
              context: [],
            }),
        });

      const context: ItemContext = {
        name: 'Iron Sword',
        type: 'weapon',
        rarity: 'common',
        magical: false,
      };

      const result = await generator.generateFullItem(context);

      expect(result.name).toBe('Iron Sword');
      expect(result.flavor).toBe('A simple iron sword...');
      expect(result.description).toBe('Basic iron sword with worn grip...');
      expect(result.magicalProperties).toBeUndefined();
      expect(result.value).toBeDefined();
    });

    it('should handle different item types', async () => {
      const types: Array<'weapon' | 'armor' | 'potion' | 'scroll' | 'misc' | 'quest'> = [
        'weapon',
        'armor',
        'potion',
        'scroll',
        'misc',
        'quest',
      ];

      for (const type of types) {
        mockFetch
          .mockResolvedValueOnce({
            ok: true,
            json: () =>
              Promise.resolve({
                model: 'llama3.2',
                created_at: '2024-01-15T10:00:00Z',
                response: `${type} flavor`,
                done: true,
                context: [],
              }),
          })
          .mockResolvedValueOnce({
            ok: true,
            json: () =>
              Promise.resolve({
                model: 'llama3.2',
                created_at: '2024-01-15T10:00:00Z',
                response: `${type} description`,
                done: true,
                context: [],
              }),
          });

        const context: ItemContext = {
          name: `Test ${type}`,
          type,
          rarity: 'common',
        };

        const result = await generator.generateFullItem(context);

        expect(result.name).toBe(`Test ${type}`);
        expect(result.flavor).toBe(`${type} flavor`);
        expect(result.description).toBe(`${type} description`);
      }
    });

    it('should estimate value based on rarity', async () => {
      const testCases: Array<{ rarity: ItemFlavorResult['value'] extends { gold: number } ? 'common' | 'uncommon' | 'rare' | 'very-rare' | 'legendary' : never; minGold: number }> = [
        { rarity: 'common', minGold: 10 },
        { rarity: 'uncommon', minGold: 100 },
        { rarity: 'rare', minGold: 1000 },
        { rarity: 'very-rare', minGold: 10000 },
        { rarity: 'legendary', minGold: 100000 },
      ];

      for (const testCase of testCases) {
        mockFetch
          .mockResolvedValueOnce({
            ok: true,
            json: () =>
              Promise.resolve({
                model: 'llama3.2',
                created_at: '2024-01-15T10:00:00Z',
                response: 'flavor',
                done: true,
                context: [],
              }),
          })
          .mockResolvedValueOnce({
            ok: true,
            json: () =>
              Promise.resolve({
                model: 'llama3.2',
                created_at: '2024-01-15T10:00:00Z',
                response: 'description',
                done: true,
                context: [],
              }),
          });

        const context: ItemContext = {
          name: 'Test Item',
          type: 'misc',
          rarity: testCase.rarity as 'common' | 'uncommon' | 'rare' | 'very-rare' | 'legendary',
        };

        const result = await generator.generateFullItem(context);

        expect(result.value!.gold).toBeGreaterThanOrEqual(testCase.minGold);
      }
    });
  });

  describe('error handling', () => {
    it('should propagate Ollama errors from generateFlavor', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "model not loaded"}'),
      });

      const context: ItemContext = {
        name: 'Test Item',
        type: 'weapon',
        rarity: 'common',
      };

      await expect(generator.generateFlavor(context)).rejects.toThrow();
    });

    it('should propagate Ollama errors from generateDescription', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('{"error": "model not found"}'),
      });

      const context: ItemContext = {
        name: 'Test Item',
        type: 'armor',
        rarity: 'common',
      };

      await expect(generator.generateDescription(context)).rejects.toThrow();
    });

    it('should propagate Ollama errors from generateMagicalProperties', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        text: () => Promise.resolve('{"error": "service unavailable"}'),
      });

      const context: ItemContext = {
        name: 'Magic Item',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
      };

      await expect(generator.generateMagicalProperties(context)).rejects.toThrow();
    });

    it('should propagate Ollama errors from generateFullItem', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "generation failed"}'),
      });

      const context: ItemContext = {
        name: 'Test Item',
        type: 'misc',
        rarity: 'common',
      };

      await expect(generator.generateFullItem(context)).rejects.toThrow();
    });
  });

  describe('value estimation', () => {
    it('should increase value for magical items', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'flavor',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'description',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: '**Primary Effect:** +1 to attack.',
              done: true,
              context: [],
            }),
        });

      const context: ItemContext = {
        name: 'Magic Sword',
        type: 'weapon',
        rarity: 'uncommon',
        magical: true,
      };

      const result = await generator.generateFullItem(context);

      // Magical items should have double base value
      expect(result.value!.gold).toBeGreaterThan(100);
    });

    it('should increase value with item level', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'flavor',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'description',
              done: true,
              context: [],
            }),
        });

      const context: ItemContext = {
        name: 'Leveled Item',
        type: 'weapon',
        rarity: 'rare',
        level: 10,
      };

      const result = await generator.generateFullItem(context);

      // Higher level should increase value
      expect(result.value!.gold).toBeGreaterThan(1000);
    });

    it('should apply type multipliers', async () => {
      // Test weapon (1.5x multiplier)
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'flavor',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'description',
              done: true,
              context: [],
            }),
        });

      const weaponContext: ItemContext = {
        name: 'Weapon',
        type: 'weapon',
        rarity: 'rare',
      };

      const weaponResult = await generator.generateFullItem(weaponContext);

      // Test potion (0.5x multiplier)
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'flavor',
              done: true,
              context: [],
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama3.2',
              created_at: '2024-01-15T10:00:00Z',
              response: 'description',
              done: true,
              context: [],
            }),
        });

      const potionContext: ItemContext = {
        name: 'Potion',
        type: 'potion',
        rarity: 'rare',
      };

      const potionResult = await generator.generateFullItem(potionContext);

      // Weapons should be worth more than potions at same rarity
      expect(weaponResult.value!.gold).toBeGreaterThan(potionResult.value!.gold);
    });
  });
});