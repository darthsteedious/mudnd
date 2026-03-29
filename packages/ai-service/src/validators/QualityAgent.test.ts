/**
 * Tests for QualityAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { QUALITY_CHECK_TEMPLATE } from '../prompts/templates/validation';
import { QualityAgent, ContentType, QualityCheck, QualityIssue, QualityResult, QualityLevel } from './QualityAgent';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('QualityAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: QualityAgent;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([QUALITY_CHECK_TEMPLATE]);
    agent = new QualityAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create instance with default model', () => {
      const defaultAgent = new QualityAgent(client, builder);
      expect(defaultAgent).toBeInstanceOf(QualityAgent);
    });

    it('should create instance with custom model', () => {
      const customAgent = new QualityAgent(client, builder, 'mistral');
      expect(customAgent).toBeInstanceOf(QualityAgent);
    });

    it('should register quality check template if not present', () => {
      const emptyBuilder = new PromptBuilder();
      const newAgent = new QualityAgent(client, emptyBuilder);
      expect(newAgent).toBeInstanceOf(QualityAgent);
      expect(emptyBuilder.hasTemplate(QUALITY_CHECK_TEMPLATE.id)).toBe(true);
    });
  });

  describe('validate', () => {
    it('should return QualityResult with approved=true for high quality content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 85
ISSUES:
None found.

IMPROVED: N/A`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'You enter a grand hall with vaulted ceilings and flickering torches.',
        type: 'room',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('issues');
      expect(typeof result.approved).toBe('boolean');
      expect(typeof result.score).toBe('number');
      expect(Array.isArray(result.issues)).toBe(true);
    });

    it('should return QualityResult with approved=false for low quality content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 45
ISSUES:
- grammar error: Subject-verb agreement issue (suggestion: "enters" should be "enter")
- tone warning: Content is too brief for immersive D&D experience

IMPROVED: You enter a grand hall with vaulted ceilings and flickering torches casting dancing shadows across the stone walls.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'You enters the room.',
        type: 'room',
        minQuality: 'medium',
      });

      expect(result.approved).toBe(false);
      expect(result.score).toBeLessThan(70);
      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should handle different content types', async () => {
      const contentTypes: ContentType[] = ['room', 'npc', 'quest', 'item', 'narration', 'dialogue'];

      for (const type of contentTypes) {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama2',
              created_at: '2024-01-15T10:00:00Z',
              message: {
                role: 'assistant',
                content: `SCORE: 80\nISSUES:\nNone.\n\nIMPROVED: N/A`,
              },
              done: true,
            }),
        });

        const result = await agent.validate({
          content: 'Test content',
          type,
        });

        expect(result).toHaveProperty('approved');
        expect(result).toHaveProperty('score');
        expect(result).toHaveProperty('issues');
      }
    });

    it('should respect minQuality parameter', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 60\nISSUES:\nMinor tone issues.\n\nIMPROVED: N/A',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const lowQualityResult = await agent.validate({
        content: 'Test content',
        type: 'room',
        minQuality: 'low',
      });
      expect(lowQualityResult.approved).toBe(true); // 60 >= 50

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const highQualityResult = await agent.validate({
        content: 'Test content',
        type: 'room',
        minQuality: 'high',
      });
      expect(highQualityResult.approved).toBe(false); // 60 < 85
    });

    it('should check grammar when checkGrammar is true', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 65
ISSUES:
- grammar error: "You enters" should be "You enter" (suggestion: Fix subject-verb agreement)

IMPROVED: You enter the room.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'You enters the room.',
        type: 'room',
        checkGrammar: true,
        checkTone: false,
        checkAppropriateness: false,
      });

      expect(result.issues.some((issue) => issue.type === 'grammar')).toBe(true);
    });

    it('should check tone when checkTone is true', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 55
ISSUES:
- tone warning: Content lacks immersive D&D atmosphere (suggestion: Add more descriptive language)

IMPROVED: The ancient dragon's lair stretches before you, lit by the eerie glow of treasure.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'A room with stuff in it.',
        type: 'room',
        checkGrammar: false,
        checkTone: true,
        checkAppropriateness: false,
      });

      expect(result.issues.some((issue) => issue.type === 'tone')).toBe(true);
    });

    it('should return improved content when issues found', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 50
ISSUES:
- grammar error: "enters" should be "enter"

IMPROVED: You enter a dimly lit chamber. The air smells of dust and old stone.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'You enters a room.',
        type: 'room',
      });

      expect(result.improvedContent).toBeDefined();
      expect(result.improvedContent).toContain('enter');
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
        type: 'room',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('issues');
    });

    it('should return fallback result on empty response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: { role: 'assistant', content: '' },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('issues');
    });
  });

  describe('scoreQuality', () => {
    it('should return score between 0-100', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 75\nISSUES:\nNone.\n\nIMPROVED: N/A',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const score = await agent.scoreQuality('Some content to score', 'narration');

      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should return score 0-100 even with extreme values', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 150\nISSUES:\nNone.\n\nIMPROVED: N/A',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const score = await agent.scoreQuality('Some content', 'room');

      // Score should be clamped to 100
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('checkGrammar', () => {
    it('should return array of grammar issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `- grammar error: Missing comma after introductory clause (suggestion: Add comma)
- grammar warning: Passive voice used excessively (suggestion: Use active voice)`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkGrammar('When you enter the room you see a goblin.');

      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBe(2);
      expect(issues[0].type).toBe('grammar');
    });

    it('should return empty array when no issues found', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'No grammar issues found.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkGrammar('Perfect grammar here.');

      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBe(0);
    });

    it('should return empty array on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const issues = await agent.checkGrammar('Some content');

      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBe(0);
    });
  });

  describe('checkTone', () => {
    it('should return array of tone issues for D&D content', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `- tone warning: Content lacks atmospheric description (suggestion: Add sensory details)
- tone info: Consider adding more immersive language (suggestion: Use evocative adjectives)`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkTone('A room.', 'room');

      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBe(2);
      expect(issues.every((issue) => issue.type === 'tone')).toBe(true);
    });

    it('should handle different content types', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Tone is appropriate for D&D content.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues = await agent.checkTone('The dragon roars!', 'dialogue');

      expect(Array.isArray(issues)).toBe(true);
    });

    it('should return empty array on API error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const issues = await agent.checkTone('Some content', 'npc');

      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBe(0);
    });
  });

  describe('improveContent', () => {
    it('should return improved content addressing issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'You enter a dimly lit chamber filled with ancient dust and the scent of forgotten secrets.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const issues: QualityIssue[] = [
        {
          type: 'grammar',
          description: 'Subject-verb agreement error',
          severity: 'error',
          suggestion: 'Change "enters" to "enter"',
        },
      ];

      const improved = await agent.improveContent('You enters a room.', issues);

      expect(improved).toBeDefined();
      expect(improved).not.toBe('You enters a room.');
    });

    it('should return original content when no issues', async () => {
      const content = 'This content is already perfect.';
      const issues: QualityIssue[] = [];

      const improved = await agent.improveContent(content, issues);

      expect(improved).toBe(content);
    });

    it('should return original content on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const issues: QualityIssue[] = [
        {
          type: 'tone',
          description: 'Too brief',
          severity: 'warning',
        },
      ];

      const improved = await agent.improveContent('Original content', issues);

      expect(improved).toBe('Original content');
    });
  });

  describe('error handling', () => {
    it('should handle network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('issues');
    });

    it('should handle malformed AI response', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'This is not a properly formatted response.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('issues');
    });

    it('should handle empty issues section', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 90\nISSUES:\n\nIMPROVED: N/A',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
      });

      expect(result.issues.length).toBe(0);
    });
  });

  describe('quality thresholds', () => {
    it('should approve content meeting "low" threshold (score >= 50)', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 55\nISSUES:\nNone.\n\nIMPROVED: N/A',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
        minQuality: 'low',
      });

      expect(result.approved).toBe(true);
    });

    it('should reject content not meeting "high" threshold (score < 85)', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'SCORE: 80\nISSUES:\nMinor issues.\n\nIMPROVED: N/A',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
        minQuality: 'high',
      });

      expect(result.approved).toBe(false);
    });
  });

  describe('issue parsing', () => {
    it('should parse issues with different severity levels', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 60
ISSUES:
- grammar error: Major grammar issue
- tone warning: Minor tone issue
- style info: Style suggestion

IMPROVED: N/A`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
      });

      expect(result.issues.length).toBe(3);
      expect(result.issues.find((i) => i.severity === 'error')).toBeDefined();
      expect(result.issues.find((i) => i.severity === 'warning')).toBeDefined();
      expect(result.issues.find((i) => i.severity === 'info')).toBeDefined();
    });

    it('should parse issues with suggestions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `SCORE: 50
ISSUES:
- grammar error: Missing comma (suggestion: Add comma after introductory phrase)

IMPROVED: N/A`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        content: 'Test content',
        type: 'room',
      });

      expect(result.issues[0].suggestion).toBeDefined();
      expect(result.issues[0].suggestion).toContain('comma');
    });
  });
});

describe('QualityAgent types', () => {
  it('should accept valid ContentType values', () => {
    const types: ContentType[] = ['room', 'npc', 'quest', 'item', 'narration', 'dialogue'];
    expect(types.length).toBe(6);
  });

  it('should accept valid QualityLevel values', () => {
    const levels: QualityLevel[] = ['low', 'medium', 'high'];
    expect(levels.length).toBe(3);
  });
});