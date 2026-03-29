/**
 * Validators Integration Tests
 *
 * End-to-end tests for all validator agents with mock client.
 * Tests CoherenceAgent, QualityAgent, and RulesAgent.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OllamaClient, GenerateResponse, ChatResponse } from '../../../src/client/OllamaClient';
import { PromptBuilder } from '../../../src/client/PromptBuilder';
import { CoherenceAgent, CoherenceCheck, ValidationResult } from '../../../src/validators/CoherenceAgent';
import { QualityAgent, QualityCheck, QualityResult } from '../../../src/validators/QualityAgent';
import { RulesAgent, RulesCheck, RulesResult } from '../../../src/validators/RulesAgent';
import { ALL_TEMPLATES } from '../../../src/prompts/templates';

/**
 * Mock client creator for validators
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
            response: 'No issues found. Content is valid.',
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
            message: { role: 'assistant', content: 'Content approved.' },
            done: true,
          };
        }
        return mockResponses.chat;
      },
    } as unknown as OllamaClient,
  };
}

describe('CoherenceAgent Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let coherenceAgent: CoherenceAgent;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    coherenceAgent = new CoherenceAgent(mockClient.client, promptBuilder, 'test-model');
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Content Validation', () => {
    it('should approve coherent content', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `The content is coherent and consistent. No contradictions or timeline errors found.

**Recommendation:** None needed. The narrative flows well.`,
        done: true,
        context: [],
      });

      const check: CoherenceCheck = {
        content: 'The guard says the castle was built 500 years ago by King Aldric the First.',
        worldState: { setting: 'medieval fantasy' },
      };

      const result = await coherenceAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.approved).toBe(true);
      expect(result.issues).toBeInstanceOf(Array);
    });

    it('should detect contradictions', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**CONTRADICTION:** The content contains a contradiction.

**Issue:** The character Lyria previously declared she wanted to negotiate peacefully, but now immediately attacks without attempting dialogue.

**Recommendation:** Add context explaining the sudden change in behavior.`,
        done: true,
        context: [],
      });

      const check: CoherenceCheck = {
        content:
          'Lyria enters the room and immediately attacks the goblin. Before entering, Lyria had declared she wanted to negotiate peacefully.',
        worldState: { setting: 'fantasy' },
        recentEvents: ['Lyria negotiated with the previous guard successfully'],
      };

      const result = await coherenceAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should detect timeline errors', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**CONTRADICTION:** Timeline contradiction found.

The content states the journey takes 2 hours, but the distance is 300+ miles which is impossible.

**Recommendation:** Increase travel time or establish magical transportation.`,
        done: true,
        context: [],
      });

      const check: CoherenceCheck = {
        content:
          'The party travels from Saltmarsh to Ironpeak. The journey takes two hours.',
        worldState: {
          setting: 'fantasy',
          facts: ['Saltmarsh is on the southern coast', 'Ironpeak is in the northern mountains (300+ miles)'],
        },
      };

      const result = await coherenceAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('NPC Consistency', () => {
    it('should validate NPC state changes', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `NPC state change validated. No inconsistencies detected.

The change from "neutral" to "friendly" after receiving a gift is consistent and logical.`,
        done: true,
        context: [],
      });

      const issues = await coherenceAgent.checkNPCConsistency(
        'Merchant',
        { disposition: 'neutral', mood: 'suspicious' },
        { disposition: 'friendly', mood: 'happy' }
      );

      expect(issues).toBeInstanceOf(Array);
    });

    it('should detect NPC behavior inconsistencies', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**INCONSISTENCY:** NPC behavior change without justification.

**Issue:** The merchant was marked as "suspicious of all strangers" but now trusts the party completely without explanation.

**Recommendation:** Add reason for trust (payment, shared enemy, etc.)`,
        done: true,
        context: [],
      });

      const issues = await coherenceAgent.checkNPCConsistency(
        'Suspicious Merchant',
        { disposition: 'hostile', trustLevel: 0, knownFacts: ['hates all strangers'] },
        { disposition: 'helpful', trustLevel: 100, knownFacts: ['trusts the party completely'] }
      );

      expect(issues.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should return fallback result on validation error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
        chat: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const agent = new CoherenceAgent(errorClient, promptBuilder, 'test-model');

      const check: CoherenceCheck = {
        content: 'Test content',
        worldState: {},
      };

      const result = await agent.validate(check);

      // Should return fallback result
      expect(result).toBeDefined();
      expect(result.approved).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('Fix Suggestions', () => {
    it('should suggest fixes for issues', async () => {
      const issues = [
        { type: 'contradiction' as const, description: 'Timeline contradiction', severity: 'error' as const },
        { type: 'inconsistency' as const, description: 'Character behavior change', severity: 'warning' as const },
      ];

      const suggestions = await coherenceAgent.suggestFixes(issues);

      expect(suggestions).toBeInstanceOf(Array);
      expect(suggestions.length).toBeGreaterThan(0);
    });
  });
});

describe('QualityAgent Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let qualityAgent: QualityAgent;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    qualityAgent = new QualityAgent(mockClient.client, promptBuilder, 'test-model');
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Content Quality Scoring', () => {
    it('should score high-quality content highly', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 92

ISSUES:
None found. The content is well-written, evocative, and appropriate for D&D.

IMPROVED: N/A`,
        },
        done: true,
      });

      const check: QualityCheck = {
        content:
          'The ancient library stretches before you, its vaulted ceiling lost in shadow. Dust motes dance in the pale light filtering through cracked windows, and the smell of aged parchment fills the air.',
        type: 'room',
      };

      const result = await qualityAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.score).toBeGreaterThan(80);
      expect(result.approved).toBe(true);
    });

    it('should identify grammar issues', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 65

ISSUES:
- grammar [warning]: "You enters" should be "You enter" - subject-verb agreement error
- grammar [info]: "the the" is a duplicate word

IMPROVED: You enter the room. The air is thick with dust.`,
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'You enters the room. The the air is thick with dust.',
        type: 'room',
        checkGrammar: true,
      };

      const result = await qualityAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.some(i => i.type === 'grammar')).toBe(true);
    });

    it('should identify tone issues', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 60

ISSUES:
- tone [warning]: Content is too casual for D&D setting. Modern slang breaks immersion.
- tone [info]: Consider more evocative, fantasy-appropriate language.

IMPROVED: The guard eyes you warily, her hand resting on her sword hilt. "State your business, traveler."`,
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'The guard is like, totally checking you out. She says, "What do you want?"',
        type: 'dialogue',
        checkTone: true,
      };

      const result = await qualityAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.some(i => i.type === 'tone')).toBe(true);
    });
  });

  describe('Quality Threshold', () => {
    it('should approve content above threshold', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 85\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'A well-crafted room description.',
        type: 'room',
        minQuality: 'medium',
      };

      const result = await qualityAgent.validate(check);

      expect(result.approved).toBe(true);
    });

    it('should reject content below threshold', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 45

ISSUES:
- content [error]: Content is too short and lacks detail
- style [warning]: No sensory details provided
- tone [error]: Inappropriate for D&D setting

IMPROVED: The dark chamber looms before you. Cobwebs hang from the ceiling, and the air smells of decay. What secrets lie within?`,
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'A room.',
        type: 'room',
        minQuality: 'high',
      };

      const result = await qualityAgent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.score).toBeLessThan(85);
    });
  });

  describe('Grammar Checking', () => {
    it('should check grammar separately', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `- grammar [error]: "You walks" should be "You walk"
- grammar [warning]: Missing comma after introductory clause`,
        },
        done: true,
      });

      const issues = await qualityAgent.checkGrammar('You walks into the room and see a table.');

      expect(issues).toBeInstanceOf(Array);
      expect(issues.some(i => i.type === 'grammar')).toBe(true);
    });
  });

  describe('Tone Checking', () => {
    it('should check D&D tone appropriateness', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            '- tone [warning]: Modern language breaks immersion\n- tone [info]: Consider fantasy-appropriate phrasing',
        },
        done: true,
      });

      const issues = await qualityAgent.checkTone(
        'The NPC is basically a chill dude who hangs out.',
        'npc'
      );

      expect(issues).toBeInstanceOf(Array);
    });
  });

  describe('Content Improvement', () => {
    it('should suggest improved content', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 55

ISSUES:
- grammar [error]: Subject-verb agreement
- tone [warning]: Too casual

IMPROVED: The ancient library stretches before you, its vaulted ceiling lost in shadow. Dust motes dance in pale light filtering through cracked windows.`,
        },
        done: true,
      });

      const check: QualityCheck = {
        content: 'You goes into the library. Its pretty cool.',
        type: 'room',
      };

      const result = await qualityAgent.validate(check);

      expect(result.improvedContent).toBeDefined();
    });

    it('should improve content based on issues', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content:
            'The improved version fixes grammar and adds evocative details while maintaining the original intent.',
        },
        done: true,
      });

      const issues = [
        { type: 'grammar' as const, description: 'Subject-verb agreement', severity: 'error' as const },
      ];

      const improved = await qualityAgent.improveContent(
        'You enters the room.',
        issues
      );

      expect(improved).toBeDefined();
      expect(improved.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should return fallback result on error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
        chat: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const agent = new QualityAgent(errorClient, promptBuilder, 'test-model');

      const check: QualityCheck = {
        content: 'Test content',
        type: 'room',
      };

      const result = await agent.validate(check);

      // Should return fallback result
      expect(result).toBeDefined();
      expect(typeof result.score).toBe('number');
      expect(result.issues).toBeInstanceOf(Array);
    });
  });

  describe('Content Type Validation', () => {
    it('should validate room descriptions', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 80\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      const result = await qualityAgent.validate({
        content: 'A dimly lit chamber with stone walls.',
        type: 'room',
      });

      expect(result).toBeDefined();
    });

    it('should validate NPC dialogue', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 75\nISSUES:\nNone major\nIMPROVED: N/A',
        },
        done: true,
      });

      const result = await qualityAgent.validate({
        content: 'Welcome, traveler! What brings you to our humble establishment?',
        type: 'npc',
      });

      expect(result).toBeDefined();
    });

    it('should validate quest descriptions', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 70\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      const result = await qualityAgent.validate({
        content: 'Rescue the missing villager from the goblin cave.',
        type: 'quest',
      });

      expect(result).toBeDefined();
    });
  });
});

describe('RulesAgent Integration Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let rulesAgent: RulesAgent;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    rulesAgent = new RulesAgent(mockClient.client, promptBuilder, 'test-model');
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Combat Rules Validation', () => {
    it('should approve valid combat actions', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**Rules Analysis:** Valid combat action.

**Attack Roll:** 1d20+7 (proficiency +3, STR +4) - Correct for level 5 fighter with 16 STR.

**Damage:** 1d8+4 (longsword one-handed) or 1d10+4 (versatile two-handed).

**Severity:** Low

No rules violations found.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 5 fighter attacks with a longsword, rolling 1d20+7 to hit.',
        type: 'combat',
        context: { characterLevel: 5, characterClass: 'fighter' },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.approved).toBe(true);
    });

    it('should detect invalid combat mechanics', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**ISSUE FOUND:** Invalid attack calculation.

**Issue:** A level 1 fighter with 16 STR should have +5 to hit (proficiency +2, STR +3), not +10.

**Severity:** High

**Recommendation:** Correct the modifier to +5.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 1 fighter with 16 STR attacks with +10 to hit.',
        type: 'combat',
        context: { characterLevel: 1, characterClass: 'fighter' },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('Spell Rules Validation', () => {
    it('should validate spell slots', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**ISSUE FOUND:** Invalid spell slot usage.

**Issue:** A level 6 wizard does not have 4th-level spell slots. 4th-level slots unlock at character level 7.

**Severity:** High

Cannot cast Fireball at 4th level at character level 6.

**Recommendation:** Either cast at 3rd level (8d6 damage) or increase wizard level to 7+ for 4th-level slots.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 6 wizard casts Fireball at 4th level.',
        type: 'spell',
        context: { characterLevel: 6, spellLevel: 4 },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should approve valid spell usage', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: '**Rules Analysis:** Valid spell usage.\n\nFireball is a 3rd-level spell. A level 5 wizard has two 3rd-level slots, so this is valid.\n\nNo rules violations found.',
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 5 wizard casts Fireball.',
        type: 'spell',
        context: { characterLevel: 5 },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
    });
  });

  describe('Item Rules Validation', () => {
    it('should validate item rarity', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**Rules Analysis:** Valid item.

A +1 longsword is an uncommon magic item, appropriate for level 5 characters.

No rules violations found.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 5 character finds a +1 longsword.',
        type: 'item',
        context: { characterLevel: 5, itemRarity: 'uncommon' },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
    });

    it('should detect overpowered items', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**ISSUE FOUND:** Balance concern.

**Issue:** A +3 weapon is very rare and typically found at much higher levels. For level 2 characters, this may be overpowered.

**Severity:** Medium

**Recommendation:** Consider reducing to +1 or increasing the challenge rating of encounters.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 2 character receives a +3 legendary sword.',
        type: 'item',
        context: { characterLevel: 2 },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('Skill Check Validation', () => {
    it('should validate skill check modifiers', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**Rules Analysis:** Valid skill check.

A level 5 rogue with 18 DEX and Expertise in Thieves' Tools would have:
- DEX modifier: +4
- Proficiency: +3
- Expertise: +3 (doubled)
- Total: +10

DC 25 is "Very Hard" - achievable with a roll of 15+.

No rules violations found.`,
        },
        done: true,
      });

      const check: RulesCheck = {
        content: 'A level 5 rogue with 18 DEX and Expertise in Thieves Tools attempts to pick a DC 25 lock.',
        type: 'skill',
        context: { characterLevel: 5, characterClass: 'rogue' },
      };

      const result = await rulesAgent.validate(check);

      expect(result).toBeDefined();
    });
  });

  describe('Rule Explanations', () => {
    it('should provide rule explanations', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**Spell Slots by Level:**

A wizard gains spell slots according to their level:
- Level 1-2: 2 first-level slots
- Level 3-4: 4 first-level, 2 second-level slots
- Level 5-6: 4 first-level, 3 second-level, 2 third-level slots
- Level 7-8: gains 4th-level slots
- Level 9-10: gains 5th-level slots

Fireball is a 3rd-level spell, so it requires a 3rd-level slot or higher.

Reference: Player's Handbook, Chapter 3 (Spellcasting)`,
        },
        done: true,
      });

      const explanation = await rulesAgent.explainRule({
        type: 'rules-violation',
        description: 'Spell slot calculation',
        severity: 'info',
      });

      expect(explanation).toBeDefined();
      expect(explanation.length).toBeGreaterThan(10);
    });
  });

  describe('Error Handling', () => {
    it('should return fallback result on error', async () => {
      const errorClient = {
        generate: async () => {
          throw new Error('Network error');
        },
        chat: async () => {
          throw new Error('Network error');
        },
      } as unknown as OllamaClient;

      const agent = new RulesAgent(errorClient, promptBuilder, 'test-model');

      const check: RulesCheck = {
        content: 'A level 5 fighter attacks.',
        type: 'combat',
      };

      const result = await agent.validate(check);

      // Should return fallback result
      expect(result).toBeDefined();
      expect(result.approved).toBe(true); // Fallback approves with caution
    });
  });
});

describe('Validation Pipeline Tests', () => {
  let mockClient: ReturnType<typeof createMockClient>;
  let coherenceAgent: CoherenceAgent;
  let qualityAgent: QualityAgent;
  let rulesAgent: RulesAgent;
  let promptBuilder: PromptBuilder;

  beforeEach(() => {
    mockClient = createMockClient();
    promptBuilder = new PromptBuilder(ALL_TEMPLATES);
    coherenceAgent = new CoherenceAgent(mockClient.client, promptBuilder, 'test-model');
    qualityAgent = new QualityAgent(mockClient.client, promptBuilder, 'test-model');
    rulesAgent = new RulesAgent(mockClient.client, promptBuilder, 'test-model');
  });

  afterEach(() => {
    mockClient.reset();
  });

  describe('Full Validation Pipeline', () => {
    it('should pass all validations for good content', async () => {
      // Setup all mocks for approval
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'No coherence issues found. The content is consistent.',
        done: true,
        context: [],
      });

      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 90\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      const worldState = { setting: 'fantasy' };

      // Run coherence check
      const coherenceResult = await coherenceAgent.validate({
        content: 'The ancient castle stands before you.',
        worldState,
      });

      // Run quality check
      const qualityResult = await qualityAgent.validate({
        content: 'The ancient castle stands before you, its towers reaching toward the storm-wracked sky.',
        type: 'room',
      });

      // Run rules check
      const rulesResult = await rulesAgent.validate({
        content: 'A level 5 fighter enters the castle.',
        type: 'movement',
      });

      expect(coherenceResult.approved).toBe(true);
      expect(qualityResult.approved).toBe(true);
      expect(rulesResult.approved).toBe(true);
    });

    it('should reject content with coherence issues', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: `**CONTRADICTION:** Timeline contradiction found.

The content states the journey takes 2 hours, but the distance is 300 miles, which is impossible.`,
        done: true,
        context: [],
      });

      const coherenceResult = await coherenceAgent.validate({
        content: 'The journey from Saltmarsh to Ironpeak takes 2 hours.',
        worldState: { facts: ['Distance is 300 miles'] },
      });

      expect(coherenceResult.approved).toBe(false);
      expect(coherenceResult.issues.length).toBeGreaterThan(0);
    });

    it('should reject content with quality issues', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 40

ISSUES:
- grammar [error]: Multiple subject-verb agreement errors
- tone [error]: Too casual for D&D setting
- style [warning]: Too short, lacks detail

IMPROVED: The ancient castle looms before you, its dark towers reaching toward a storm-wracked sky.`,
        },
        done: true,
      });

      const qualityResult = await qualityAgent.validate({
        content: 'u goes 2 castle. its cool.',
        type: 'room',
        minQuality: 'medium',
      });

      expect(qualityResult.approved).toBe(false);
      expect(qualityResult.issues.length).toBeGreaterThan(0);
    });

    it('should reject content with rules violations', async () => {
      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: `**ISSUE FOUND:** Invalid spell slot usage.

**Issue:** A level 1 wizard cannot cast Fireball (3rd level spell).

**Severity:** High

**Recommendation:** Increase wizard level to 5+ or use a different spell.`,
        },
        done: true,
      });

      const rulesResult = await rulesAgent.validate({
        content: 'A level 1 wizard casts Fireball.',
        type: 'spell',
        context: { characterLevel: 1 },
      });

      expect(rulesResult.approved).toBe(false);
      expect(rulesResult.issues.length).toBeGreaterThan(0);
    });
  });

  describe('Concurrent Validation', () => {
    it('should handle concurrent validations', async () => {
      mockClient.setGenerateResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Content validated. No issues found.',
        done: true,
        context: [],
      });

      mockClient.setChatResponse({
        model: 'test-model',
        created_at: '2024-01-01T00:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 85\nISSUES:\nNone\nIMPROVED: N/A',
        },
        done: true,
      });

      const [coherenceResult, qualityResult, rulesResult] = await Promise.all([
        coherenceAgent.validate({ content: 'Test content', worldState: {} }),
        qualityAgent.validate({ content: 'Test content', type: 'room' }),
        rulesAgent.validate({ content: 'Test content', type: 'movement' }),
      ]);

      expect(coherenceResult).toBeDefined();
      expect(qualityResult).toBeDefined();
      expect(rulesResult).toBeDefined();
    });
  });
});