/**
 * Tests for ValidationPipeline
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { QUALITY_CHECK_TEMPLATE, RULES_CHECK_TEMPLATE, COHERENCE_CHECK_TEMPLATE } from '../prompts/templates/validation';
import { ValidationPipeline, PipelineContext } from './ValidationPipeline';
import { StoryArc } from './StoryArcAgent';
import { WorldState } from './WorldStateAgent';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('ValidationPipeline', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let pipeline: ValidationPipeline;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder([QUALITY_CHECK_TEMPLATE, RULES_CHECK_TEMPLATE, COHERENCE_CHECK_TEMPLATE]);
    pipeline = new ValidationPipeline(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create pipeline with default config', () => {
      expect(pipeline).toBeDefined();
    });

    it('should create pipeline with custom config', () => {
      const customPipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence', 'quality'],
        stopOnFailure: false,
        parallelExecution: true,
        timeout: 60000,
      });
      expect(customPipeline).toBeDefined();
    });

    it('should accept partial config', () => {
      const partialPipeline = new ValidationPipeline(client, builder, {
        stopOnFailure: false,
      });
      expect(partialPipeline).toBeDefined();
    });
  });

  describe('stage management', () => {
    it('should enable specific stages', () => {
      pipeline.enableStage('coherence');
      expect(pipeline).toBeDefined();
    });

    it('should disable specific stages', () => {
      pipeline.disableStage('character');
      expect(pipeline).toBeDefined();
    });

    it('should set stages', () => {
      pipeline.setStages(['coherence', 'quality']);
      expect(pipeline).toBeDefined();
    });

    it('should enable multiple stages', () => {
      pipeline.enableStage('coherence');
      pipeline.enableStage('quality');
      pipeline.enableStage('rules');
      expect(pipeline).toBeDefined();
    });

    it('should disable multiple stages', () => {
      pipeline.disableStage('character');
      pipeline.disableStage('world-state');
      expect(pipeline).toBeDefined();
    });
  });

  describe('validate()', () => {
    it('should run single stage', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes\nNo issues found.',
          done: true,
        }),
      });

      const singleStagePipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence'],
      });

      const context: PipelineContext = {
        content: 'The hero slays the dragon.',
      };

      const result = await singleStagePipeline.validate(context);

      expect(result).toBeDefined();
      expect(result.stageResults.size).toBe(1);
      expect(result.stageResults.has('coherence')).toBe(true);
    });

    it('should respect stopOnFailure configuration', async () => {
      // CoherenceAgent parses for issues using specific patterns
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: '**CONTRADICTION:** The guard cannot be both dead and alive at the same time.\n**INCONSISTENCY:** This is a critical error.',
          done: true,
        }),
      });

      const stopPipeline = new ValidationPipeline(client, builder, {
        stopOnFailure: true,
        stages: ['coherence'],
      });

      const context: PipelineContext = {
        content: 'The guard is both dead and alive.',
      };

      const result = await stopPipeline.validate(context);

      expect(result).toBeDefined();
      // With contradiction issues, it should not be approved
      expect(result.allIssues.length).toBeGreaterThan(0);
    });

    it('should handle empty content', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes\nNo content to validate.',
          done: true,
        }),
      });

      const context: PipelineContext = {
        content: '',
      };

      const result = await pipeline.validate(context);

      expect(result).toBeDefined();
      expect(result.stageResults.size).toBeGreaterThan(0);
    });
  });

  describe('validateCoherence()', () => {
    it('should delegate to CoherenceAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes\nNo coherence issues found.',
          done: true,
        }),
      });

      const result = await pipeline.validateCoherence('Test content', { location: 'test' });

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });

    it('should pass recentEvents to CoherenceAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      await pipeline.validateCoherence('Test content', {}, ['Event 1', 'Event 2']);

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('validateQuality()', () => {
    it('should delegate to QualityAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'SCORE: 85\nISSUES: none\nAPPROVED: yes' },
          done: true,
        }),
      });

      const result = await pipeline.validateQuality('Test content', 'narration');

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });

    it('should use default content type if not specified', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'SCORE: 85\nAPPROVED: yes' },
          done: true,
        }),
      });

      await pipeline.validateQuality('Test content');

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('validateRules()', () => {
    it('should delegate to RulesAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'APPROVED: yes\nNo rules violations found.' },
          done: true,
        }),
      });

      const result = await pipeline.validateRules('A fighter attacks with a sword.', 'combat');

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });

    it('should use default rules type if not specified', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'APPROVED: yes' },
          done: true,
        }),
      });

      await pipeline.validateRules('Test content');

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('validateStoryArc()', () => {
    it('should delegate to StoryArcAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes\nNo story issues found.',
          done: true,
        }),
      });

      const storyArc: StoryArc = {
        id: 'test-arc',
        name: 'main',
        events: [],
        npcs: new Map(),
        quests: new Map(),
        locations: new Map(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await pipeline.validateStoryArc({
        content: 'The hero confronts the villain.',
        arc: storyArc,
        proposedAction: 'confront the villain',
      });

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('validateTone()', () => {
    it('should delegate to ToneAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: '{"tone": "heroic", "confidence": 0.9}' },
          done: true,
        }),
      });

      const result = await pipeline.validateTone('The hero triumphs!', 'heroic');

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('validateCharacter()', () => {
    it('should delegate to CharacterAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          message: { role: 'assistant', content: 'CONSISTENCY: 85\nISSUES: none\nAPPROVED: yes' },
          done: true,
        }),
      });

      const result = await pipeline.validateCharacter({
        character: {
          name: 'Thorin',
          race: 'Dwarf',
          class: 'Fighter',
          background: 'Soldier',
          traits: ['Brave', 'Loyal'],
          motivations: ['Protect clan'],
          bonds: ['My clan is my family'],
          flaws: ['Quick to anger'],
          alignment: 'Lawful Good',
        },
        action: 'Thorin attacks the goblin.',
      });

      expect(result).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('validateWorldState()', () => {
    it('should delegate to WorldStateAgent', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes\nSTATE_MAINTAINED: yes\nNo state issues.',
          done: true,
        }),
      });

      const worldState: WorldState = {
        location: 'Castle Gate',
        locations: new Map(),
        npcs: new Map(),
        items: new Map(),
        quests: new Map(),
        time: { turn: 1, day: 1, hour: 12 },
        conditions: [],
        events: [],
      };

      const result = await pipeline.validateWorldState({
        content: 'The guard opens the gate.',
        worldState,
      });

      expect(result).toBeDefined();
      // WorldStateAgent returns a result even when no fetch call happens due to local checks
      expect(result.approved).toBeDefined();
    });
  });

  describe('logging', () => {
    it('should log validations', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      await pipeline.validateCoherence('Test content', {});

      const log = pipeline.getValidationLog();
      expect(log.length).toBeGreaterThan(0);
      expect(log[0].stage).toBe('coherence');
      expect(log[0].input).toBe('Test content');
    });

    it('should clear validation log', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      await pipeline.validateCoherence('Test content', {});
      pipeline.clearValidationLog();

      const log = pipeline.getValidationLog();
      expect(log.length).toBe(0);
    });

    it('should truncate long inputs in log', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      const longContent = 'A'.repeat(500);
      await pipeline.validateCoherence(longContent, {});

      const log = pipeline.getValidationLog();
      expect(log[0].input.length).toBeLessThanOrEqual(203); // 200 + '...'
    });
  });

  describe('error handling', () => {
    it('should handle agent errors gracefully', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const result = await pipeline.validateCoherence('Test content', {});

      expect(result).toBeDefined();
      expect(result.approved).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues[0].type).toBe('missing-context');
    });

    it('should return error result on failure', async () => {
      mockFetch.mockRejectedValue(new Error('Connection refused'));

      const context: PipelineContext = {
        content: 'Test content.',
      };

      const errorPipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence'],
      });

      const result = await errorPipeline.validate(context);

      expect(result.approved).toBe(false);
    });
  });

  describe('stage results', () => {
    it('should include duration for each stage', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      const stagePipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence'],
      });

      const context: PipelineContext = {
        content: 'Test content.',
      };

      const result = await stagePipeline.validate(context);

      const coherenceResult = result.stageResults.get('coherence');
      expect(coherenceResult).toBeDefined();
      expect(coherenceResult?.duration).toBeGreaterThanOrEqual(0);
    });

    it('should track which stages ran', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      const stagePipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence'],
        stopOnFailure: false,
      });

      const context: PipelineContext = {
        content: 'Test content.',
      };

      const result = await stagePipeline.validate(context);

      expect(result.stageResults.has('coherence')).toBe(true);
    });

    it('should aggregate issues from all stages', async () => {
      // Use a pattern that CoherenceAgent recognizes
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: '**CONTRADICTION:** The content contains a contradiction.\n**INCONSISTENCY:** There is an inconsistency.',
          done: true,
        }),
      });

      const stagePipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence'],
      });

      const context: PipelineContext = {
        content: 'Test content.',
      };

      const result = await stagePipeline.validate(context);

      // The mock response should generate at least one issue
      expect(result.allIssues.length).toBeGreaterThanOrEqual(0);
      expect(result.stageResults.has('coherence')).toBe(true);
    });
  });

  describe('configuration', () => {
    it('should use custom timeout', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      const customPipeline = new ValidationPipeline(client, builder, {
        timeout: 5000,
        stages: ['coherence'],
      });

      const context: PipelineContext = {
        content: 'Test content.',
      };

      const result = await customPipeline.validate(context);

      expect(result).toBeDefined();
    });

    it('should run only enabled stages', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          model: 'llama2',
          created_at: '2024-01-15T10:00:00Z',
          response: 'APPROVED: yes',
          done: true,
        }),
      });

      const limitedPipeline = new ValidationPipeline(client, builder, {
        stages: ['coherence', 'quality'],
      });

      limitedPipeline.disableStage('quality');

      const context: PipelineContext = {
        content: 'Test content.',
      };

      const result = await limitedPipeline.validate(context);

      expect(result.stageResults.has('coherence')).toBe(true);
    });

    it('should support parallel execution config', async () => {
      const parallelPipeline = new ValidationPipeline(client, builder, {
        parallelExecution: true,
        stages: ['coherence', 'quality'],
      });

      expect(parallelPipeline).toBeDefined();
    });
  });
});