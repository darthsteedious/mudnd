/**
 * Tests for ToneAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import {
  ToneAgent,
  CampaignTone,
  ToneCheck,
  ToneIssue,
  ToneResult,
  ToneDetection,
} from './ToneAgent';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('ToneAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: ToneAgent;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder();
    agent = new ToneAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create instance with default model', () => {
      const defaultAgent = new ToneAgent(client, builder);
      expect(defaultAgent).toBeInstanceOf(ToneAgent);
    });

    it('should create instance with custom model', () => {
      const customAgent = new ToneAgent(client, builder, 'mistral');
      expect(customAgent).toBeInstanceOf(ToneAgent);
    });

    it('should initialize tone characteristics', () => {
      const tones: CampaignTone[] = ['serious', 'lighthearted', 'dark', 'heroic', 'horror', 'whimsical'];
      for (const tone of tones) {
        const guidelines = agent.getToneGuidelines(tone);
        expect(Array.isArray(guidelines)).toBe(true);
        expect(guidelines.length).toBeGreaterThan(0);
      }
    });
  });

  describe('validate', () => {
    it('should return ToneResult with approved=true for matching tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "heroic", "confidence": 0.9}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      // Second call for analyzeToneIssues (returns no issues)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The brave knight raises her sword and charges valiantly into battle!',
        expectedTone: 'heroic',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('detectedTone');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('suggestions');
      expect(result.approved).toBe(true);
      expect(result.detectedTone).toBe('heroic');
      expect(result.confidence).toBeGreaterThanOrEqual(0.7);
      expect(result.issues.length).toBe(0);
    });

    it('should return ToneResult with approved=false for mismatched tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "lighthearted", "confidence": 0.85}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      // Second call for analyzeToneIssues
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: `TYPE: tone-mismatch
DESCRIPTION: Content contains humor when dark tone expected
SEVERITY: error
SUGGESTED_FIX: Remove jokes and add grim descriptions`,
            },
            done: true,
          }),
      });

      // Third call for suggestions
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '- Add darker descriptions\n- Remove humor',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The goblin trips over his own feet and everyone laughs!',
        expectedTone: 'dark',
      });

      expect(result.approved).toBe(false);
      expect(result.detectedTone).toBe('lighthearted');
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues[0].type).toBe('tone-mismatch');
    });

    it('should handle serious tone validation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "serious", "confidence": 0.85}',
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The council meets to discuss grave matters.',
        expectedTone: 'serious',
      });

      expect(result.detectedTone).toBe('serious');
      expect(result.approved).toBe(true);
    });

    it('should handle lighthearted tone validation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "lighthearted", "confidence": 0.82}',
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The jester juggles pies while telling jokes!',
        expectedTone: 'lighthearted',
      });

      expect(result.detectedTone).toBe('lighthearted');
      expect(result.approved).toBe(true);
    });

    it('should handle dark tone validation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "dark", "confidence": 0.78}',
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'Shadows consume the land as despair fills every heart.',
        expectedTone: 'dark',
      });

      expect(result.detectedTone).toBe('dark');
      expect(result.approved).toBe(true);
    });

    it('should handle horror tone validation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "horror", "confidence": 0.88}',
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'A creeping dread fills you as something moves in the shadows.',
        expectedTone: 'horror',
      });

      expect(result.detectedTone).toBe('horror');
      expect(result.approved).toBe(true);
    });

    it('should handle whimsical tone validation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "whimsical", "confidence": 0.92}',
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'Sparkling fairies dance on moonbeams in this enchanted garden.',
        expectedTone: 'whimsical',
      });

      expect(result.detectedTone).toBe('whimsical');
      expect(result.approved).toBe(true);
    });

    it('should provide suggestions for tone adjustment', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "serious", "confidence": 0.75}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: `TYPE: style-break
DESCRIPTION: Content lacks whimsical elements
SEVERITY: warning
SUGGESTED_FIX: Add magical descriptions`,
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '- Add more fantastical descriptions\n- Include whimsical dialogue\n- Use magical imagery',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The wizard studies quietly.',
        expectedTone: 'whimsical',
      });

      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should handle API errors gracefully', async () => {
      // When API fails, the agent should use fallback detection
      // This test verifies the fallback behavior works correctly

      // Use content that would trigger fallback detection
      const result = await agent.validate({
        content: 'The dark shadows bring doom and despair.',
        expectedTone: 'dark',
      });

      // Should still return a valid result structure
      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('detectedTone');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('suggestions');
    });

    it('should handle empty response gracefully', async () => {
      // Mock empty response for detectTone - will trigger fallback detection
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

      // Provide mocks for subsequent API calls if tone mismatch
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: { role: 'assistant', content: 'NO ISSUES FOUND' },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'Test content',
        expectedTone: 'heroic',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('detectedTone');
    });

    it('should use context when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "heroic", "confidence": 0.85}',
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The hero defeats the dragon!',
        expectedTone: 'heroic',
        context: 'Epic finale of a campaign',
      });

      expect(result).toHaveProperty('approved');
    });
  });

  describe('detectTone', () => {
    it('should detect heroic tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "heroic", "confidence": 0.85}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('The brave knight charges into battle with valor!');

      expect(result.tone).toBe('heroic');
      expect(result.confidence).toBe(0.85);
    });

    it('should detect dark tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "dark", "confidence": 0.9}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('Shadows consume the land as despair fills every heart.');

      expect(result.tone).toBe('dark');
      expect(result.confidence).toBe(0.9);
    });

    it('should detect lighthearted tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "lighthearted", "confidence": 0.75}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('The jester juggles three pies while singing a silly song!');

      expect(result.tone).toBe('lighthearted');
      expect(result.confidence).toBe(0.75);
    });

    it('should detect horror tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "horror", "confidence": 0.88}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('A creeping dread fills you as something moves in the shadows.');

      expect(result.tone).toBe('horror');
      expect(result.confidence).toBe(0.88);
    });

    it('should detect whimsical tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "whimsical", "confidence": 0.92}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('Sparkling fairies dance on moonbeams in this enchanted garden.');

      expect(result.tone).toBe('whimsical');
      expect(result.confidence).toBe(0.92);
    });

    it('should detect serious tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "serious", "confidence": 0.8}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('The council deliberates on matters of grave importance.');

      expect(result.tone).toBe('serious');
      expect(result.confidence).toBe(0.8);
    });

    it('should use fallback detection on API error', async () => {
      mockFetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));

      const result = await agent.detectTone('The dark shadows bring doom and despair.');

      // Should use fallback keyword detection
      expect(result).toHaveProperty('tone');
      expect(result).toHaveProperty('confidence');
      expect(result.tone).toBe('dark'); // Contains 'dark', 'doom', 'despair' keywords
    });

    it('should use fallback detection on malformed response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'This is not valid JSON',
            },
            done: true,
          }),
      });

      const result = await agent.detectTone('Test content');

      expect(result).toHaveProperty('tone');
      expect(result).toHaveProperty('confidence');
    });

    it('should clamp confidence values to valid range', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "heroic", "confidence": 1.5}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.detectTone('Brave hero content');

      expect(result.confidence).toBeLessThanOrEqual(1);
    });
  });

  describe('adjustTone', () => {
    it('should adjust content to target tone', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'The valiant warrior strikes with heroic valor, charging into glory!',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.adjustTone('The guy hits the monster.', 'heroic');

      expect(result).toContain('valiant');
    });

    it('should preserve key information when adjusting', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'In the village of Millbrook, a shadow falls as darkness spreads.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.adjustTone(
        'In the village of Millbrook, something bad happens.',
        'dark'
      );

      expect(result).toContain('Millbrook');
    });

    it('should return original content on API error', async () => {
      mockFetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));

      const original = 'Original content here';
      const result = await agent.adjustTone(original, 'heroic');

      expect(result).toBe(original);
    });

    it('should return original content on empty response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: { role: 'assistant', content: '' }, // empty content
            done: true,
          }),
      });

      const original = 'Original content';
      const result = await agent.adjustTone(original, 'serious');

      // Empty content returns original
      expect(result).toBe(original);
    });
  });

  describe('getToneGuidelines', () => {
    it('should return guidelines for serious tone', () => {
      const guidelines = agent.getToneGuidelines('serious');
      expect(guidelines).toContain('formal language');
      expect(guidelines).toContain('gravitas');
    });

    it('should return guidelines for lighthearted tone', () => {
      const guidelines = agent.getToneGuidelines('lighthearted');
      expect(guidelines).toContain('humor');
      expect(guidelines).toContain('puns');
    });

    it('should return guidelines for dark tone', () => {
      const guidelines = agent.getToneGuidelines('dark');
      expect(guidelines).toContain('grim atmosphere');
      expect(guidelines).toContain('ominous descriptions');
    });

    it('should return guidelines for heroic tone', () => {
      const guidelines = agent.getToneGuidelines('heroic');
      expect(guidelines).toContain('triumph');
      expect(guidelines).toContain('valor');
    });

    it('should return guidelines for horror tone', () => {
      const guidelines = agent.getToneGuidelines('horror');
      expect(guidelines).toContain('fear');
      expect(guidelines).toContain('dread');
    });

    it('should return guidelines for whimsical tone', () => {
      const guidelines = agent.getToneGuidelines('whimsical');
      expect(guidelines).toContain('magical');
      expect(guidelines).toContain('playful');
    });

    it('should return array of strings', () => {
      const guidelines = agent.getToneGuidelines('heroic');
      expect(Array.isArray(guidelines)).toBe(true);
      expect(guidelines.length).toBeGreaterThan(0);
      expect(typeof guidelines[0]).toBe('string');
    });
  });

  describe('tone mixing', () => {
    it('should handle content with mixed tones', async () => {
      // Content that could be both heroic and lighthearted
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "heroic", "confidence": 0.6}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NO ISSUES FOUND',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The brave knight jokes while defeating the dragon!',
        expectedTone: 'heroic',
      });

      // Should still pass but with lower confidence
      expect(result.confidence).toBeLessThan(0.7);
    });
  });

  describe('issue parsing', () => {
    it('should parse tone-mismatch issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "lighthearted", "confidence": 0.85}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: `TYPE: tone-mismatch
DESCRIPTION: Content contains puns when serious tone expected
SEVERITY: error
SUGGESTED_FIX: Remove puns and use formal language`,
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '- Use formal language\n- Remove humor',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The skeleton walks into a bar...',
        expectedTone: 'serious',
      });

      expect(result.issues.length).toBe(1);
      expect(result.issues[0].type).toBe('tone-mismatch');
      expect(result.issues[0].severity).toBe('error');
      expect(result.issues[0].suggestedFix).toBeDefined();
    });

    it('should parse style-break issues', async () => {
      // Use mismatched tones to ensure issues are analyzed
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "lighthearted", "confidence": 0.75}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: `TYPE: style-break
DESCRIPTION: Modern slang breaks fantasy immersion
SEVERITY: warning
SUGGESTED_FIX: Replace modern terms with period-appropriate language`,
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '- Use period-appropriate language\n- Avoid modern slang',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'The cool wizard does a vibe check',
        expectedTone: 'serious',
      });

      expect(result.issues.length).toBe(1);
      expect(result.issues[0].type).toBe('style-break');
      expect(result.issues[0].severity).toBe('warning');
    });

    it('should parse inappropriate-content issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: '{"tone": "horror", "confidence": 0.8}',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: `TYPE: inappropriate-content
DESCRIPTION: Graphic violence exceeds lighthearted tone
SEVERITY: error
SUGGESTED_FIX: Reduce violence description`,
            },
            done: true,
          }),
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '- Reduce graphic descriptions\n- Use lighter language',
            },
            done: true,
          }),
      });

      const result = await agent.validate({
        content: 'Gruesome violence description...',
        expectedTone: 'lighthearted',
      });

      expect(result.issues.length).toBe(1);
      expect(result.issues[0].type).toBe('inappropriate-content');
    });
  });

  describe('error handling', () => {
    it('should handle network errors gracefully', async () => {
      // When network fails, the agent uses fallback detection
      // Use content with clear tone keywords for reliable fallback
      const result = await agent.validate({
        content: 'The brave hero triumphs over evil with valor and glory!',
        expectedTone: 'heroic',
      });

      // Should return a valid result using fallback detection
      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('detectedTone');
      expect(result).toHaveProperty('issues');
    });

    it('should handle malformed JSON response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'Not valid JSON at all',
            },
            done: true,
          }),
      });

      const result = await agent.detectTone('Test content');

      expect(result).toHaveProperty('tone');
      expect(result).toHaveProperty('confidence');
    });

    it('should handle invalid tone values', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "invalid_tone", "confidence": 0.8}',
            },
            done: true,
          }),
      });

      const result = await agent.detectTone('Test content');

      // Should fall back to default
      expect(result.tone).toBe('serious');
    });

    it('should handle invalid confidence values', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: '{"tone": "heroic", "confidence": "invalid"}',
            },
            done: true,
          }),
      });

      const result = await agent.detectTone('Brave content');

      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });
  });

  describe('fallback detection', () => {
    it('should use keyword detection when AI fails', async () => {
      mockFetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));

      const result = await agent.detectTone('The dark shadows bring death and despair to the grim land.');

      // Fallback should detect 'dark' keywords
      expect(result.tone).toBe('dark');
    });

    it('should fallback to serious tone for neutral content', async () => {
      mockFetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));

      const result = await agent.detectTone('The building exists.');

      // Neutral content should default to serious
      expect(result.tone).toBe('serious');
    });
  });
});

describe('ToneAgent types', () => {
  it('should accept valid CampaignTone values', () => {
    const tones: CampaignTone[] = ['serious', 'lighthearted', 'dark', 'heroic', 'horror', 'whimsical'];
    expect(tones.length).toBe(6);
  });

  it('should accept valid ToneIssueType values', () => {
    const types: Array<'tone-mismatch' | 'inappropriate-content' | 'style-break'> = [
      'tone-mismatch',
      'inappropriate-content',
      'style-break',
    ];
    expect(types.length).toBe(3);
  });

  it('should accept valid ToneIssueSeverity values', () => {
    const severities: Array<'error' | 'warning'> = ['error', 'warning'];
    expect(severities.length).toBe(2);
  });
});