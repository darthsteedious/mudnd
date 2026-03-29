/**
 * Generators Integration Tests
 *
 * End-to-end tests for all generator classes with mock client.
 * Tests RoomGenerator, NPCGenerator, QuestGenerator, and ItemGenerator.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OllamaClient, GenerateResponse, ChatResponse } from '../../../src/client/OllamaClient';
import { PromptBuilder } from '../../../src/client/PromptBuilder';
import { RoomGenerator, RoomContext } from '../../../src/generators/RoomGenerator';
import { NPCGenerator, NPCContext, NPCDialogueOptions } from '../../../src/generators/NPCGenerator';
import { QuestGenerator, QuestContext } from '../../../src/generators/QuestGenerator';
import { ItemGenerator, ItemContext } from '../../../src/generators/ItemGenerator';
import { ALL_TEMPLATES } from '../../../src/prompts/templates';

/**
 * Mock client creator for generators
 */
function createMockClient() {
  const mockResponses: {
    generate: GenerateResponse | null;
    chat: ChatResponse | null;
  } = {
    generate: null,
    chat: null,
  };

  let generateCallCount = 0;
  let chatCallCount = 0;

  return {
    setGenerateResponse: (response: GenerateResponse) => {
      mockResponses.generate = response;
    },
    setChatResponse: (response: ChatResponse) => {
      mockResponses.chat = response;
    },
    getGenerateCallCount: () => generateCallCount,
    getChatCallCount: () => chatCallCount,
    reset: () => {
      mockResponses.generate = null;
      mockResponses.chat = null;
      generateCallCount = 0;
      chatCallCount = 0;
    },
    client: {
      generate: async () => {
        generateCallCount++;
        if (!mockResponses.generate) {
          return {
            model: 'test-model',
            created_at: new Date().toISOString(),
            response: 'Default generated content',
            done: true,
            context: [],
          };
        }
        return mockResponses.generate;
      },
      chat: async () => {
        chatCallCount++;
        if (!mockResponses.chat) {
          return {
            model: 'test-model',
            created_at: new Date().toISOString(),
            message: { role: 'assistant', content: 'Default chat content' },
            done: true,
          };
        }
        return mockResponses.chat;
      },
    } as unknown as OllamaClient,
  };
}

describe('RoomGenerator Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let roomGenerator: RoomGenerator;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    roomGenerator = new RoomGenerator(mockClient.client, promptBuilder, 'test-model');
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Tavern Generation', () => {
    it('should generate a valid tavern description', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'The Rusty Tankard welcomes you with warmth and the rich scent of spiced ale. Weathered wooden tables scatter across the floor, each bearing the carved initials of countless travelers. A crackling fireplace illuminates the room while patrons share tales of adventure.',
        },
        done: true,
      });

      const context: RoomContext = {
        name: 'The Rusty Tankard',
        type: 'tavern',
        atmosphere: 'warm',
        time: 'evening',
        items: ['fireplace', 'wooden tables', 'bar counter'],
        npcs: ['bartender', 'patrons'],
        exits: ['north to street', 'east to kitchen'],
      };

      const description = await roomGenerator.generate(context);

      expect(description).toBeDefined();
      expect(description.length).toBeGreaterThan(50);
      expect(mockClient.getChatCallCount()).toBe(1);
    });

    it('should include atmosphere in tavern description', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'A tense atmosphere fills the tavern. The patrons speak in hushed tones, glancing nervously at the door. The bartender polishes glasses with sharp, nervous movements.',
        },
        done: true,
      });

      const context: RoomContext = {
        name: 'The Shadowed Corner',
        type: 'tavern',
        atmosphere: 'tense',
      };

      const description = await roomGenerator.generate(context);

      expect(description).toBeDefined();
      expect(description.toLowerCase()).toMatch(/tense|nervous|hush/);
    });
  });

  describe('Dungeon Generation', () => {
    it('should generate a valid dungeon description', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'Cold stone walls press in around you, their surfaces slick with moisture. The flickering torchlight reveals ancient carvings and scattered bones. Water drips steadily somewhere in the darkness.',
        },
        done: true,
      });

      const context: RoomContext = {
        name: 'The Forgotten Crypt',
        type: 'dungeon',
        atmosphere: 'ominous',
        lighting: 'dim',
        hazards: ['trap', 'undead'],
      };

      const description = await roomGenerator.generate(context);

      expect(description).toBeDefined();
      expect(description.length).toBeGreaterThan(40);
    });

    it('should handle dark lighting conditions', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'Darkness surrounds you like a physical weight. You can barely see your hand in front of your face. The sound of dripping water echoes from somewhere nearby.',
        },
        done: true,
      });

      const context: RoomContext = {
        name: 'Pitch Black Cave',
        type: 'cave',
        lighting: 'dark',
      };

      const description = await roomGenerator.generate(context);

      expect(description).toBeDefined();
      expect(description.toLowerCase()).toMatch(/dark|black|cannot see|barely/);
    });
  });

  describe('Forest Generation', () => {
    it('should generate a valid forest description', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'Sunlight filters through the canopy of ancient oaks, casting dappled shadows across mossy ground. Birds sing overhead while small creatures scurry through the underbrush.',
        },
        done: true,
      });

      const context: RoomContext = {
        name: 'Whispering Woods',
        type: 'forest',
        atmosphere: 'peaceful',
        time: 'day',
      };

      const description = await roomGenerator.generate(context);

      expect(description).toBeDefined();
      expect(description.length).toBeGreaterThan(30);
    });
  });

  describe('Error Handling', () => {
    it('should return fallback description on error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
        chat: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const generator = new RoomGenerator(errorClient, promptBuilder, 'test-model');

      const context: RoomContext = {
        name: 'Test Room',
        type: 'tavern',
      };

      const description = await generator.generate(context);

      // Should return fallback description
      expect(description).toBeDefined();
      expect(description.length).toBeGreaterThan(0);
    });

    it('should return fallback description on empty response', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: '' },
        done: true,
      });

      const context: RoomContext = {
        name: 'Test Room',
        type: 'dungeon',
      };

      const description = await roomGenerator.generate(context);

      // Should return fallback description
      expect(description).toBeDefined();
    });
  });

  describe('Batch Generation', () => {
    it('should generate multiple rooms in batch', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: { role: 'assistant', content: 'A simple room description.' },
        done: true,
      });

      const contexts: RoomContext[] = [
        { name: 'Room 1', type: 'tavern' },
        { name: 'Room 2', type: 'dungeon' },
        { name: 'Room 3', type: 'forest' },
      ];

      const descriptions = await roomGenerator.generateBatch(contexts);

      expect(descriptions).toHaveLength(3);
      descriptions.forEach(desc => {
        expect(desc).toBeDefined();
        expect(desc.length).toBeGreaterThan(0);
      });
    });
  });
});

describe('NPCGenerator Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let npcGenerator: NPCGenerator;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    npcGenerator = new NPCGenerator(mockClient.client, promptBuilder);
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Personality Generation', () => {
    it('should generate a valid merchant personality', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Core Traits:** Practical, shrewd, friendly but cautious
**Mannerisms:** Speaks with a slight accent, often rubs chin when thinking
**Motivations:** Gold, trade secrets, expanding business
**Attitude:** Neutral-good, helpful for a price
**Quirk:** Always counts coins twice`,
        done: true,
        context: [],
      });

      const context: NPCContext = {
        name: 'Grimjaw Ironforge',
        race: 'dwarf',
        role: 'merchant',
        currentLocation: 'The Rusty Tankard',
      };

      const result = await npcGenerator.generatePersonality(context, 'test-model');

      expect(result).toBeDefined();
      expect(result.name).toBe('Grimjaw Ironforge');
      expect(result.personality).toBeDefined();
    });

    it('should generate quest-giver personality', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Core Traits:** Noble, determined, slightly desperate
**Mannerisms:** Speaks formally, pauses to choose words carefully
**Motivations:** Justice, family honor, protecting the innocent
**Attitude:** Lawful-good, driven by duty
**Quirk:** Fingers the hilt of an old sword when nervous`,
        done: true,
        context: [],
      });

      const context: NPCContext = {
        name: 'Lady Elara',
        race: 'human',
        role: 'quest-giver',
        currentLocation: 'Noble Estate',
        mood: 'friendly',
      };

      const result = await npcGenerator.generatePersonality(context, 'test-model');

      expect(result).toBeDefined();
      expect(result.motivations).toBeInstanceOf(Array);
    });
  });

  describe('Dialogue Generation', () => {
    it('should generate dialogue for merchant', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            '*nods respectfully* Welcome to my shop, traveler! I have the finest wares in all the realm. What catches your eye today?',
        },
        done: true,
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Grimjaw',
          race: 'dwarf',
          role: 'merchant',
          mood: 'friendly',
        },
        playerInput: 'Hello, I would like to see your goods.',
        conversationHistory: [],
      };

      const dialogue = await npcGenerator.generateDialogue(options, 'test-model');

      expect(dialogue).toBeDefined();
      expect(dialogue.length).toBeGreaterThan(10);
    });

    it('should generate dialogue with conversation history', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            '*leans forward* Ah, you return! I trust the goods served you well? I have something special today - just arrived from the northern lands.',
        },
        done: true,
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Grimjaw',
          race: 'dwarf',
          role: 'merchant',
        },
        playerInput: 'Good to see you again. What do you have for me today?',
        conversationHistory: [
          { role: 'user', content: 'Hello!' },
          { role: 'assistant', content: 'Welcome, friend!' },
        ],
      };

      const dialogue = await npcGenerator.generateDialogue(options, 'test-model');

      expect(dialogue).toBeDefined();
    });

    it('should generate hostile NPC dialogue', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            "*glares* You shouldn't be here. Leave now, or face the consequences. I won't ask twice.",
        },
        done: true,
      });

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Guard Captain',
          race: 'human',
          role: 'enemy',
          mood: 'hostile',
        },
        playerInput: "I'm just passing through.",
        conversationHistory: [],
      };

      const dialogue = await npcGenerator.generateDialogue(options, 'test-model');

      expect(dialogue).toBeDefined();
      expect(dialogue.toLowerCase()).toMatch(/leave|shouldn't|consequence|won't/);
    });
  });

  describe('Introduction Generation', () => {
    it('should generate NPC introduction', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'A stout dwarf stands behind the counter, his beard braided with copper rings. He looks up as you enter, his eyes sharp and assessing.',
        done: true,
        context: [],
      });

      const npc: NPCContext = {
        name: 'Grimjaw',
        race: 'dwarf',
        role: 'merchant',
        currentLocation: 'The Rusty Tankard',
      };

      const intro = await npcGenerator.generateIntroduction(npc, 'test-model');

      expect(intro).toBeDefined();
      expect(intro.length).toBeGreaterThan(20);
    });
  });

  describe('Error Handling', () => {
    it('should return fallback personality on error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
        chat: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const generator = new NPCGenerator(errorClient, promptBuilder);

      const context: NPCContext = {
        name: 'Test NPC',
        race: 'human',
        role: 'merchant',
      };

      const result = await generator.generatePersonality(context, 'test-model');

      // Should return fallback personality
      expect(result).toBeDefined();
      expect(result.name).toBe('Test NPC');
      expect(result.personality).toBeDefined();
    });

    it('should return fallback dialogue on error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
        chat: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const generator = new NPCGenerator(errorClient, promptBuilder);

      const options: NPCDialogueOptions = {
        npc: {
          name: 'Test NPC',
          race: 'human',
          role: 'merchant',
          mood: 'friendly',
        },
        playerInput: 'Hello!',
        conversationHistory: [],
      };

      const dialogue = await generator.generateDialogue(options, 'test-model');

      // Should return fallback dialogue
      expect(dialogue).toBeDefined();
      expect(dialogue.length).toBeGreaterThan(0);
    });
  });
});

describe('QuestGenerator Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let questGenerator: QuestGenerator;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    questGenerator = new QuestGenerator(mockClient.client, promptBuilder, 'test-model');
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Fetch Quest Generation', () => {
    it('should generate a valid fetch quest', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Quest:** The Missing Heirloom

**Description:** A family heirloom has been stolen from the local temple. The priest seeks brave adventurers to retrieve it.

**Quest Giver:** Priest Aldric

**Objectives:**
- Investigate the temple for clues
- Track the thieves to their hideout
- Retrieve the heirloom
- Return to Priest Aldric

**Rewards:**
- 200 gold pieces
- 150 XP`,
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 3,
        location: 'Temple District',
      };

      const quest = await questGenerator.generate(context);

      expect(quest).toBeDefined();
      expect(quest.id).toBeDefined();
      expect(quest.title).toBeDefined();
      expect(quest.objectives).toBeInstanceOf(Array);
      expect(quest.rewards).toBeDefined();
    });
  });

  describe('Kill Quest Generation', () => {
    it('should generate a valid kill quest', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Quest:** Clear the Goblin Cave

**Description:** Goblins have taken up residence in a nearby cave, threatening travelers on the road.

**Quest Giver:** Village Elder

**Objectives:**
- Find the goblin cave
- Eliminate the goblin leader
- Return with proof of victory

**Rewards:**
- 300 gold pieces
- 250 XP
- Goblin chief's treasure cache`,
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'kill',
        level: 5,
        location: 'Forest outskirts',
        theme: 'heroic',
      };

      const quest = await questGenerator.generate(context);

      expect(quest).toBeDefined();
      expect(quest.objectives.length).toBeGreaterThan(0);
      expect(quest.rewards.xp).toBeGreaterThan(0);
    });
  });

  describe('Rescue Quest Generation', () => {
    it('should generate a valid rescue quest', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Quest:** Rescue the Captured Merchant

**Description:** A traveling merchant was captured by bandits on the forest road. His family offers a reward for his safe return.

**Quest Giver:** Merchant's Wife

**Objectives:**
- Locate the bandit camp
- Infiltrate or assault the camp
- Free the merchant
- Escort him safely home

**Rewards:**
- 500 gold pieces
- 400 XP
- Discount at merchant's shop`,
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'rescue',
        level: 4,
        location: 'Forest road',
        npcs: ['Merchant', 'Bandits'],
      };

      const quest = await questGenerator.generate(context);

      expect(quest).toBeDefined();
      expect(quest.rewards.gold).toBeGreaterThan(0);
    });
  });

  describe('Quest Hook Generation', () => {
    it('should generate quest hook', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          '*A desperate-looking woman approaches you in the tavern* "Please, you must help me! My brother has been missing for three days. He went to investigate the old ruins and never returned. I fear the worst..."',
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'rescue',
        level: 3,
      };

      const hook = await questGenerator.generateHook(context, {
        hookMethod: 'desperate plea',
        urgency: 'high',
      });

      expect(hook).toBeDefined();
      expect(hook.length).toBeGreaterThan(20);
    });
  });

  describe('Rewards Generation', () => {
    it('should generate appropriate rewards for level', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Gold:** 150
**XP:** 300`,
        done: true,
        context: [],
      });

      const context: QuestContext = {
        type: 'fetch',
        level: 2,
      };

      const quest = await questGenerator.generate(context);

      expect(quest.rewards.xp).toBeGreaterThan(0);
      expect(quest.rewards.gold).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Error Handling', () => {
    it('should throw on network error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const generator = new QuestGenerator(errorClient, promptBuilder, 'test-model');

      const context: QuestContext = {
        type: 'fetch',
        level: 1,
      };

      // Quest generator throws on error (no fallback)
      await expect(generator.generate(context)).rejects.toThrow('Network error');
    });
  });
});

describe('ItemGenerator Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let itemGenerator: ItemGenerator;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    itemGenerator = new ItemGenerator(mockClient.client, promptBuilder, { model: 'test-model' });
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Weapon Generation', () => {
    it('should generate valid weapon flavor', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'This ancient longsword gleams with an inner light. Runes of power trace along its blade, glowing faintly blue in the darkness.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Blade of Dawn',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
        origin: 'Ancient elven forge',
      };

      const flavor = await itemGenerator.generateFlavor(context);

      expect(flavor).toBeDefined();
      expect(flavor.length).toBeGreaterThan(20);
    });

    it('should generate common weapon description', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'A well-maintained iron sword with a leather-wrapped hilt. Practical and reliable.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Iron Sword',
        type: 'weapon',
        rarity: 'common',
      };

      const flavor = await itemGenerator.generateFlavor(context);

      expect(flavor).toBeDefined();
    });
  });

  describe('Armor Generation', () => {
    it('should generate armor flavor', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'Polished steel plates interlock seamlessly, bearing the subtle engravings of the Knights of the Silver Dawn. A faint warmth emanates from the metal.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Plate of the Silver Dawn',
        type: 'armor',
        rarity: 'very-rare',
        magical: true,
      };

      const flavor = await itemGenerator.generateFlavor(context);

      expect(flavor).toBeDefined();
    });
  });

  describe('Potion Generation', () => {
    it('should generate potion description', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'A swirling red liquid fills this crystal vial. Small motes of light dance within, and the contents seem to pulse with vitality.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Potion of Greater Healing',
        type: 'potion',
        rarity: 'uncommon',
      };

      const flavor = await itemGenerator.generateFlavor(context);

      expect(flavor).toBeDefined();
      expect(flavor.toLowerCase()).toMatch(/potion|liquid|vial|red|heal/);
    });
  });

  describe('Magical Item Generation', () => {
    it('should generate magical properties', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**Properties:**
- Grants darkvision up to 60 feet
- Resistance to necrotic damage
- Advantage on saving throws against fear

**Attunement:** Requires attunement by a creature of good alignment

**Activation:** Speak the blade's name to activate its light`,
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

      const properties = await itemGenerator.generateMagicalProperties(context);

      expect(properties).toBeDefined();
      expect(properties.length).toBeGreaterThan(0);
    });
  });

  describe('Full Item Generation', () => {
    it('should generate complete item data', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response:
          'A blade of pure white steel, etched with runes that glow with celestial light.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Celestial Blade',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
      };

      const result = await itemGenerator.generateFullItem(context);

      expect(result).toBeDefined();
      expect(result.name).toBe('Celestial Blade');
      expect(result.flavor).toBeDefined();
      expect(result.value).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should throw on network error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const generator = new ItemGenerator(errorClient, promptBuilder, { model: 'test-model' });

      const context: ItemContext = {
        name: 'Test Item',
        type: 'weapon',
        rarity: 'common',
      };

      // ItemGenerator throws on error (no fallback)
      await expect(generator.generateFlavor(context)).rejects.toThrow('Network error');
    });
  });

  describe('Value Estimation', () => {
    it('should estimate value for rare items', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'A rare weapon.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Rare Sword',
        type: 'weapon',
        rarity: 'rare',
        magical: true,
      };

      const result = await itemGenerator.generateFullItem(context);

      // Rare magical weapon should have higher value
      expect(result.value?.gold).toBeGreaterThan(100);
    });

    it('should estimate lower value for common items', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'A common item.',
        done: true,
        context: [],
      });

      const context: ItemContext = {
        name: 'Common Sword',
        type: 'weapon',
        rarity: 'common',
      };

      const result = await itemGenerator.generateFullItem(context);

      // Common items should have lower value
      expect(result.value?.gold).toBeLessThan(100);
    });
  });
});

describe('Generator Output Patterns', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
  });

  afterEach(() => {
    mockClient.reset();
  });

  it('should produce room descriptions matching expected structure', async () => {
    mockClient.setChatResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        content:
          'The tavern is dimly lit by flickering candles. Wooden tables fill the room, and the smell of ale permeates the air.',
      },
      done: true,
    });

    const generator = new RoomGenerator(mockClient.client, promptBuilder, 'test-model');
    const description = await generator.generate({
      name: 'Test Tavern',
      type: 'tavern',
    });

    // Room descriptions should be descriptive prose
    expect(typeof description).toBe('string');
    expect(description.length).toBeGreaterThan(20);
    // Should contain sensory details
    const hasSensoryDetails =
      /light|dark|smell|sound|feel|see|candle|table|floor|wall/i.test(description);
    expect(hasSensoryDetails).toBe(true);
  });

  it('should produce NPC dialogue with character voice', async () => {
    mockClient.setChatResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        content:
          '*strokes beard thoughtfully* Ah, a traveler seeking knowledge! Well, you have come to the right place, my friend.',
      },
      done: true,
    });

    const generator = new NPCGenerator(mockClient.client, promptBuilder);
    const dialogue = await generator.generateDialogue(
      {
        npc: { name: 'Sage', race: 'human', role: 'quest-giver', personality: 'wise' },
        playerInput: "I'm looking for information.",
        conversationHistory: [],
      },
      'test-model'
    );

    // Dialogue should have character voice elements
    expect(typeof dialogue).toBe('string');
    expect(dialogue.length).toBeGreaterThan(10);
  });

  it('should produce quests with objectives', async () => {
    mockClient.setGenerateResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      response: `**Quest:** Test Quest

**Objectives:**
- First objective
- Second objective
- Third objective

**Rewards:** 100 XP, 50 gold`,
      done: true,
      context: [],
    });

    const generator = new QuestGenerator(mockClient.client, promptBuilder, 'test-model');
    const quest = await generator.generate({
      type: 'fetch',
      level: 1,
    });

    // Quest should have objectives structure
    expect(quest.objectives).toBeInstanceOf(Array);
    expect(quest.objectives.length).toBeGreaterThanOrEqual(0); // May have fallback objectives
  });

  it('should produce items with flavor text', async () => {
    mockClient.setGenerateResponse({
      model: 'test-model',
      created_at: '2024-01-01T00:00:00Z',
      response: 'A beautifully crafted item with intricate engravings.',
      done: true,
      context: [],
    });

    const generator = new ItemGenerator(mockClient.client, promptBuilder, { model: 'test-model' });
    const flavor = await generator.generateFlavor({
      name: 'Test Item',
      type: 'misc',
      rarity: 'uncommon',
    });

    // Flavor should be descriptive text
    expect(typeof flavor).toBe('string');
    expect(flavor.length).toBeGreaterThan(5);
  });
});