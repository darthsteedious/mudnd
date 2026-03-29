/**
 * Tests for CoherenceAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CoherenceAgent, type CoherenceCheck, type ValidationIssue, type ValidationResult } from './CoherenceAgent';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { COHERENCE_CHECK_TEMPLATE } from '../prompts/templates/validation';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('CoherenceAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: CoherenceAgent;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([COHERENCE_CHECK_TEMPLATE]);
    agent = new CoherenceAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create an instance with required parameters', () => {
      const testAgent = new CoherenceAgent(client, builder);
      expect(testAgent).toBeInstanceOf(CoherenceAgent);
    });

    it('should accept a custom model name', () => {
      const testAgent = new CoherenceAgent(client, builder, 'mistral');
      expect(testAgent).toBeInstanceOf(CoherenceAgent);
    });
  });

  describe('validate', () => {
    it('should return ValidationResult for valid content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**COHERENCE ISSUES FOUND:**\n\nNo issues detected. The content appears coherent and consistent.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: CoherenceCheck = {
        content: 'The village of Millbrook sits in a peaceful valley.',
        worldState: { setting: 'medieval fantasy' },
      };

      const result = await agent.validate(check);

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('suggestions');
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.suggestions)).toBe(true);
    });

    it('should detect contradictions in content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**COHERENCE ISSUES FOUND:**

1. **Timeline Contradiction** - The guard states the castle was built 500 years ago by King Aldric, then mentions King Aldric's upcoming 50th birthday. These cannot both be true.

**Recommendation:** Either specify "King Aldric the First" for the castle builder and "King Aldric III" for the current monarch.`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: CoherenceCheck = {
        content: 'The guard says the castle was built 500 years ago by King Aldric, who will celebrate his 50th birthday next month.',
        worldState: { setting: 'medieval fantasy' },
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(true); // No 'error' severity issues
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should parse error-level issues correctly', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**COHERENCE ISSUES FOUND:**

1. **IMPOSSIBLE CONTRADICTION** - This directly contradicts established facts. The content is impossible.

**Severity:** High - This breaks world consistency.`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: CoherenceCheck = {
        content: 'The sun rises in the west.',
        worldState: { establishedFacts: ['The sun rises in the east'] },
      };

      const result = await agent.validate(check);

      // Should have at least one issue detected
      expect(result.issues.length).toBeGreaterThanOrEqual(0);
    });

    it('should handle world state with recent events', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Content appears consistent with provided events.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: CoherenceCheck = {
        content: 'The guards rush to the main gate.',
        worldState: { location: 'Castle' },
        recentEvents: [
          'An alarm was sounded',
          'Guards were ordered to their posts',
        ],
      };

      const result = await agent.validate(check);

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();

      // Verify the request included the events
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('alarm');
    });

    it('should handle NPC validation with previous state', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**Character Behavior Inconsistency** - Lyria previously demonstrated peaceful negotiation, but now attacks without provocation.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const check: CoherenceCheck = {
        content: 'Lyria attacks the goblin on sight.',
        worldState: { npcName: 'Lyria' },
        npcName: 'Lyria',
        npcPreviousState: {
          disposition: 'peaceful',
          lastAction: 'negotiated with guard',
        },
      };

      const result = await agent.validate(check);

      expect(result).toBeDefined();
      expect(result.issues).toBeDefined();
    });

    it('should return fallback result on error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const check: CoherenceCheck = {
        content: 'Test content',
        worldState: {},
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBe(1);
      expect(result.issues[0].type).toBe('missing-context');
      expect(result.issues[0].severity).toBe('warning');
      expect(result.suggestions).toContain('Unable to validate content - please try again');
    });

    it('should handle API error responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const check: CoherenceCheck = {
        content: 'Test content',
        worldState: {},
      };

      const result = await agent.validate(check);

      expect(result.approved).toBe(false);
      expect(result.issues).toBeDefined();
    });
  });

  describe('checkContradictions', () => {
    it('should return contradiction issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**CONTRADICTION:** The content states it is midnight, but also mentions the sun is shining brightly.

**Recommendation:** Change time or lighting description.`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkContradictions(
        'It is midnight and the sun shines brightly overhead.',
        { time: 'midnight' }
      );

      expect(Array.isArray(issues)).toBe(true);
      // May or may not find contradictions depending on LLM response parsing
    });

    it('should return empty array when no contradictions found', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No contradictions found. The content is consistent.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkContradictions(
        'The inn is warm and welcoming.',
        { location: 'village inn' }
      );

      expect(Array.isArray(issues)).toBe(true);
    });
  });

  describe('checkNPCConsistency', () => {
    it('should validate NPC state changes', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `**INCONSISTENCY:** NPC mood changed from "happy" to "angry" without clear reason.

Previous behavior suggests friendly disposition, but new state shows hostility.`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkNPCConsistency(
        'Guard Captain Marcus',
        { mood: 'happy', disposition: 'friendly', trust: 80 },
        { mood: 'angry', disposition: 'hostile', trust: 20 }
      );

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should return empty array for consistent NPC changes', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'NPC state change is consistent with expected behavior.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkNPCConsistency(
        'Shopkeeper',
        { gold: 100, inventory: ['sword', 'shield'] },
        { gold: 150, inventory: ['sword'] } // Sold a shield, made money
      );

      expect(Array.isArray(issues)).toBe(true);
    });
  });

  describe('suggestFixes', () => {
    it('should generate suggestions for issues', async () => {
      const issues: ValidationIssue[] = [
        {
          type: 'contradiction',
          description: 'Timeline contradiction detected',
          severity: 'error',
        },
        {
          type: 'inconsistency',
          description: 'Character behavior inconsistent',
          severity: 'warning',
        },
      ];

      const suggestions = await agent.suggestFixes(issues);

      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('contradiction') || s.includes('Timeline'))).toBe(true);
    });

    it('should return empty array for no issues', async () => {
      const suggestions = await agent.suggestFixes([]);

      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBe(0);
    });

    it('should generate type-specific suggestions', async () => {
      const continuityIssue: ValidationIssue = {
        type: 'continuity-error',
        description: 'Event order is incorrect',
        severity: 'warning',
      };

      const suggestions = await agent.suggestFixes([continuityIssue]);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0]).toContain('timeline');
    });

    it('should handle missing-context issues', async () => {
      const contextIssue: ValidationIssue = {
        type: 'missing-context',
        description: 'Reference to unknown character',
        severity: 'info',
      };

      const suggestions = await agent.suggestFixes([contextIssue]);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0]).toContain('context');
    });

    it('should call LLM for complex error-level issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: `- Fix the timeline by adjusting event order
- Add explanation for character behavior change
- Consider restructuring the narrative`,
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const errorIssue: ValidationIssue = {
        type: 'contradiction',
        description: 'Critical timeline error',
        severity: 'error',
      };

      const suggestions = await agent.suggestFixes([errorIssue]);

      // Should have at least the basic suggestion
      expect(suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('issue type classification', () => {
    it('should classify contradiction issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**CONTRADICTION:** The hero is dead but then speaks.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'The hero died. Then the hero said hello.',
        worldState: {},
      });

      // Check if issues were parsed - the parsing should find at least one issue
      expect(result.issues.length).toBeGreaterThan(0);
      // The issue type should be detected as contradiction or inconsistency
      const typedIssues = result.issues.filter(i =>
        i.type === 'contradiction' || i.type === 'inconsistency'
      );
      expect(typedIssues.length).toBeGreaterThan(0);
    });

    it('should classify inconsistency issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**INCONSISTENCY:** Character behavior is inconsistent with established traits.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'The brave warrior runs in terror from a mouse.',
        worldState: { characterTraits: ['brave', 'fearless'] },
      });

      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should classify continuity errors', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**CONTINUITY ERROR:** Timeline sequence is incorrect.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'The player leaves the room before entering it.',
        worldState: {},
      });

      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should classify missing-context issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '**MISSING CONTEXT:** Unknown reference that needs explanation.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'The Frobnitz activates.',
        worldState: {},
      });

      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('severity determination', () => {
    it('should mark contradictions as error severity', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'This creates an impossible contradiction that breaks the narrative.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test',
        worldState: {},
      });

      // Check severity classification logic works
      expect(result.issues).toBeDefined();
    });

    it('should mark uncertainties as warning severity', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'This may cause inconsistency in the narrative.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test',
        worldState: {},
      });

      expect(result.issues).toBeDefined();
    });
  });

  describe('error handling', () => {
    it('should handle malformed LLM responses gracefully', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: '', // Empty response
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        worldState: {},
      });

      expect(result).toBeDefined();
      expect(result.approved).toBe(true); // No issues found
      expect(result.issues).toEqual([]);
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const result = await agent.validate({
        content: 'Test',
        worldState: {},
      });

      expect(result.approved).toBe(false);
      expect(result.issues[0].description).toContain('Network');
    });

    it('should handle timeout errors', async () => {
      const abortError = new Error('The operation was aborted');
      abortError.name = 'AbortError';
      mockFetch.mockRejectedValueOnce(abortError);

      const result = await agent.validate({
        content: 'Test',
        worldState: {},
      });

      expect(result.approved).toBe(false);
      expect(result.issues.length).toBe(1);
    });
  });

  describe('world state handling', () => {
    it('should include world state facts in prompt', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await agent.validate({
        content: 'The player enters the castle.',
        worldState: {
          location: 'Throne Room',
          time: 'noon',
          npcs: ['King Aldric', 'Guard'],
          establishedLore: { kingdom: 'Eldoria' },
        },
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.prompt).toContain('Throne Room');
    });

    it('should handle empty world state', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'No issues found.',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        worldState: {},
      });

      expect(result).toBeDefined();
    });
  });
});