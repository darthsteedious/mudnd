/**
 * Tests for RulesAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RulesAgent, type RulesCheck, type RulesIssue, type RulesResult } from './RulesAgent';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { RULES_CHECK_TEMPLATE } from '../prompts/templates/validation';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('RulesAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: RulesAgent;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([RULES_CHECK_TEMPLATE]);
    agent = new RulesAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create agent with default model', () => {
      const newAgent = new RulesAgent(client, builder);
      expect(newAgent).toBeInstanceOf(RulesAgent);
    });

    it('should create agent with custom model', () => {
      const newAgent = new RulesAgent(client, builder, 'mistral');
      expect(newAgent).toBeInstanceOf(RulesAgent);
    });

    it('should register rules check template if not present', () => {
      const emptyBuilder = new PromptBuilder();
      const newAgent = new RulesAgent(client, emptyBuilder);
      expect(emptyBuilder.hasTemplate('rules-check')).toBe(true);
    });
  });

  describe('validate()', () => {
    it('should return RulesResult for valid content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**Attack Roll (1d20+7):**
- Base proficiency bonus at level 5: +3 ✓
- Strength modifier (assuming +4): +4 ✓
- Total: +7 ✓ **CORRECT**

**ISSUE FOUND:**
- **Damage Calculation:** The +5 modifier requires clarification
- **Severity:** Medium

**Recommendation:** Specify fighting style for accurate damage calculation.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: RulesCheck = {
        content: 'A level 5 fighter attacks with a longsword. They roll 1d20+7 to hit and deal 1d8+5 damage on a hit.',
        type: 'combat',
        context: {
          characterLevel: 5,
          characterClass: 'fighter',
        },
      };

      const result = await agent.validate(check);

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('issues');
      expect(Array.isArray(result.issues)).toBe(true);
    });

    it('should detect rules violations', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**ISSUE FOUND:**
- Level 6 wizards do NOT have 4th-level spell slots
- 4th-level slots unlock at character level 7
- Cannot cast Fireball at 4th level at character level 6

**Severity:** High - Character cannot perform described action at current level.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: RulesCheck = {
        content: 'The wizard casts Fireball at 4th level, dealing 8d6 fire damage. The wizard is level 6.',
        type: 'spell',
        context: {
          characterLevel: 6,
          characterClass: 'wizard',
        },
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should handle different rules types', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '**RULES ANALYSIS:**\n\nAll checks pass. No issues found.',
        },
        done: true,
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const types: Array<'combat' | 'spell' | 'item' | 'skill' | 'ability' | 'movement'> = [
        'combat',
        'spell',
        'item',
        'skill',
        'ability',
        'movement',
      ];

      for (const type of types) {
        const result = await agent.validate({
          content: 'Test content',
          type,
        });
        expect(result).toHaveProperty('approved');
        expect(result).toHaveProperty('issues');
      }
    });

    it('should include context in validation', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '**RULES ANALYSIS:**\n\nContent validated successfully.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await agent.validate({
        content: 'Test content',
        type: 'spell',
        context: {
          characterLevel: 10,
          characterClass: 'wizard',
          spellLevel: 5,
        },
      });

      // Verify the prompt was built with context
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages).toBeDefined();
      expect(body.messages.length).toBeGreaterThan(0);
    });

    it('should return fallback result on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'combat',
      });

      expect(result.approved).toBe(true);
      expect(result.issues).toEqual([]);
      expect(result.explanation).toContain('unavailable');
    });

    it('should return fallback result on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await agent.validate({
        content: 'Test content',
        type: 'combat',
      });

      expect(result.approved).toBe(true);
      expect(result.issues).toEqual([]);
    });
  });

  describe('checkCombat()', () => {
    it('should validate combat actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**Attack Roll:**
- Base attack bonus correct
- Damage calculation valid

**ISSUE FOUND:**
- **Opportunity Attack:** The action would trigger an opportunity attack from the adjacent enemy
- **Severity:** Medium - Warning`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkCombat('Move away from the goblin', ['Fighter', 'Goblin']);

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should include participants in validation', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '**RULES ANALYSIS:**\n\nValid action.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await agent.checkCombat('Attack with longsword', ['Fighter', 'Goblin', 'Dragon']);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      const userMessage = body.messages.find((m: { role: string }) => m.role === 'user');
      expect(userMessage.content).toContain('Fighter');
      expect(userMessage.content).toContain('Goblin');
      expect(userMessage.content).toContain('Dragon');
    });
  });

  describe('checkSpell()', () => {
    it('should validate spell usage', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**Fireball (3rd level spell):**
- Casting time: 1 action ✓
- Range: 150 feet ✓
- Components: V, S, M ✓
- Duration: Instantaneous ✓

**ISSUE FOUND:**
- **High Severity:** Level 3 wizard has only two 1st-level slots and two 2nd-level slots. Cannot cast Fireball without 3rd-level slots.

**Recommendation:** Increase caster level to 5+ for 3rd-level spell slots.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkSpell('Fireball', 3);

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should pass validation for valid spell usage', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '**RULES ANALYSIS:**\n\nAll spell parameters valid. 5th-level wizard has 3rd-level slots available.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkSpell('Fireball', 5);

      expect(Array.isArray(issues)).toBe(true);
    });
  });

  describe('checkItem()', () => {
    it('should validate item properties', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**Longsword +1 (Uncommon magic item):**
- Requires attunement: No ✓
- Damage: 1d8+1 slashing ✓
- Weight: 3 lbs ✓

No issues found. Item appropriate for level 5 character.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkItem('Longsword +1', 5);

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should flag overpowered items for low-level characters', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**ISSUE FOUND:**
- **High Severity:** Vorpal Longsword is a legendary item (typically CR 17+ treasure)
- Level 1 characters should not have access to legendary items
- This would significantly unbalance encounters

**Recommendation:** Consider a more appropriate weapon for level 1, such as a standard longsword or +1 weapon at higher levels.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkItem('Vorpal Longsword', 1);

      expect(Array.isArray(issues)).toBe(true);
    });
  });

  describe('explainRule()', () => {
    it('should return explanation for an issue', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**Spell Slots by Level**

In D&D 5e, spell slots are a limited resource that determines how many spells a caster can use between long rests.

**Key Points:**
- Wizards gain spell slots according to the "Spellcasting" feature table in the PHB (page 113)
- 3rd-level slots unlock at character level 5
- Fireball is a 3rd-level spell, requiring a 3rd-level slot or higher

**Example:** A 5th-level wizard has:
- Four 1st-level slots
- Three 2nd-level slots
- Two 3rd-level slots

This allows them to cast Fireball twice per long rest, or more if they use Arcane Recovery.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issue: RulesIssue = {
        type: 'rules-violation',
        description: 'Level 3 wizard cannot cast Fireball - requires 3rd-level slots',
        severity: 'error',
        rulebook: 'PHB',
        page: 113,
      };

      const explanation = await agent.explainRule(issue);

      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(0);
    });

    it('should include rulebook reference in explanation request', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Explanation of the rule.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issue: RulesIssue = {
        type: 'mechanics',
        description: 'Test issue',
        severity: 'warning',
        rulebook: 'PHB',
        page: 42,
      };

      await agent.explainRule(issue);

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      const userMessage = body.messages.find((m: { role: string }) => m.role === 'user');
      expect(userMessage.content).toContain('PHB');
    });

    it('should handle errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const issue: RulesIssue = {
        type: 'rules-violation',
        description: 'Test issue',
        severity: 'error',
      };

      const explanation = await agent.explainRule(issue);

      expect(explanation).toContain('error');
    });
  });

  describe('error handling', () => {
    it('should handle empty AI response', async () => {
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

      const result = await agent.validate({
        content: 'Test',
        type: 'combat',
      });

      expect(result.approved).toBe(true);
      expect(result.explanation).toContain('unavailable');
    });

    it('should handle null message content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: null,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test',
        type: 'combat',
      });

      expect(result.approved).toBe(true);
    });

    it('should use fallback result on error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      const result = await agent.validate({
        content: 'Test',
        type: 'combat',
      });

      expect(result).toEqual({
        approved: true,
        issues: [],
        explanation: 'Rules validation unavailable - proceeding with caution.',
      });
    });
  });

  describe('severity parsing', () => {
    it('should parse high severity issues as errors', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**ISSUE FOUND:**
- Cannot perform this action at current level
- **Severity:** High - This breaks the rules`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test',
        type: 'spell',
      });

      // The parsing should identify this as an error
      expect(result.approved).toBe(false);
    });

    it('should parse medium severity as warnings', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `**RULES ANALYSIS:**

**ISSUE FOUND:**
- **Balance Concern:** This might be slightly overpowered
- **Severity:** Medium - Consider adjusting`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test',
        type: 'combat',
      });

      // Warnings should still pass validation
      expect(result.approved).toBe(true);
    });
  });
});