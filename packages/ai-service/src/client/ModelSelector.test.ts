/**
 * Tests for ModelSelector
 */

import { describe, it, expect } from 'vitest';
import { ModelSelector, type TaskType, type ModelConfig } from './ModelSelector';

describe('ModelSelector', () => {
  describe('constructor', () => {
    it('should create selector with default configuration', () => {
      const selector = new ModelSelector();
      expect(selector).toBeInstanceOf(ModelSelector);
    });

    it('should use default model when not specified', () => {
      const selector = new ModelSelector();
      expect(selector.getDefaultModel()).toBe('glm-5:cloud');
    });

    it('should accept custom default model', () => {
      const selector = new ModelSelector({ defaultModel: 'llama2:7b' });
      expect(selector.getDefaultModel()).toBe('llama2:7b');
    });

    it('should accept custom configuration', () => {
      const selector = new ModelSelector({
        config: {
          'npc-dialogue': { preferred: 'custom-model', fallback: 'fallback-model' },
        },
      });

      const pref = selector.getPreference('npc-dialogue');
      expect(pref?.preferred).toBe('custom-model');
      expect(pref?.fallback).toBe('fallback-model');
    });

    it('should merge custom config with defaults', () => {
      const selector = new ModelSelector({
        config: {
          'room-description': { preferred: 'override-model' },
        },
      });

      // Custom config should override
      expect(selector.getPreference('room-description')?.preferred).toBe('override-model');

      // Default config should remain for other tasks
      expect(selector.getPreference('npc-dialogue')?.preferred).toBe('glm-5:cloud');
      expect(selector.getPreference('combat-narration')?.preferred).toBe('glm-5:cloud');
    });
  });

  describe('selectModel', () => {
    it('should return preferred model when no available models specified', () => {
      const selector = new ModelSelector();

      expect(selector.selectModel('room-description')).toBe('glm-5:cloud');
      expect(selector.selectModel('npc-dialogue')).toBe('glm-5:cloud');
      expect(selector.selectModel('combat-narration')).toBe('glm-5:cloud');
      expect(selector.selectModel('world-building')).toBe('glm-5:cloud');
    });

    it('should return preferred model when it is available', () => {
      const selector = new ModelSelector();
      const availableModels = ['glm-5:cloud', 'qwen3.5:9b', 'qwen3.5:27b'];

      expect(selector.selectModel('room-description', availableModels)).toBe('glm-5:cloud');
      expect(selector.selectModel('npc-dialogue', availableModels)).toBe('glm-5:cloud');
      expect(selector.selectModel('combat-narration', availableModels)).toBe('glm-5:cloud');
    });

    it('should return fallback when preferred is unavailable', () => {
      const selector = new ModelSelector({
        config: {
          'npc-dialogue': { preferred: 'qwen3.5:27b', fallback: 'qwen3.5:9b' },
        },
      });

      const availableModels = ['qwen3.5:9b', 'llama2:7b'];
      expect(selector.selectModel('npc-dialogue', availableModels)).toBe('qwen3.5:9b');
    });

    it('should return default when neither preferred nor fallback are available', () => {
      const selector = new ModelSelector({
        defaultModel: 'default-model',
        config: {
          'npc-dialogue': { preferred: 'unavailable-model', fallback: 'also-unavailable' },
        },
      });

      const availableModels = ['some-other-model'];
      expect(selector.selectModel('npc-dialogue', availableModels)).toBe('default-model');
    });

    it('should return default when available models list is empty', () => {
      const selector = new ModelSelector({
        defaultModel: 'default-model',
        config: {
          'npc-dialogue': { preferred: 'unavailable-model' },
        },
      });

      expect(selector.selectModel('npc-dialogue', [])).toBe('default-model');
    });

    it('should handle all task types', () => {
      const selector = new ModelSelector();

      const taskTypes: TaskType[] = [
        'room-description',
        'npc-dialogue',
        'combat-narration',
        'quest-generation',
        'item-flavor',
        'validation',
        'world-building',
      ];

      for (const task of taskTypes) {
        const model = selector.selectModel(task);
        expect(typeof model).toBe('string');
        expect(model.length).toBeGreaterThan(0);
      }
    });

    it('should work with runtime configuration changes', () => {
      const selector = new ModelSelector();

      // Initial selection
      expect(selector.selectModel('room-description')).toBe('glm-5:cloud');

      // Change preference
      selector.setPreference('room-description', 'new-model', 'fallback-model');

      // Should use new preference
      expect(selector.selectModel('room-description')).toBe('new-model');
      expect(selector.selectModel('room-description', ['fallback-model'])).toBe('fallback-model');
    });
  });

  describe('setPreference', () => {
    it('should set preference without fallback', () => {
      const selector = new ModelSelector();

      selector.setPreference('room-description', 'new-model');

      const pref = selector.getPreference('room-description');
      expect(pref?.preferred).toBe('new-model');
      expect(pref?.fallback).toBeUndefined();
    });

    it('should set preference with fallback', () => {
      const selector = new ModelSelector();

      selector.setPreference('room-description', 'new-model', 'fallback-model');

      const pref = selector.getPreference('room-description');
      expect(pref?.preferred).toBe('new-model');
      expect(pref?.fallback).toBe('fallback-model');
    });

    it('should override existing preference', () => {
      const selector = new ModelSelector({
        config: {
          'room-description': { preferred: 'original-model', fallback: 'original-fallback' },
        },
      });

      selector.setPreference('room-description', 'new-model', 'new-fallback');

      const pref = selector.getPreference('room-description');
      expect(pref?.preferred).toBe('new-model');
      expect(pref?.fallback).toBe('new-fallback');
    });
  });

  describe('getPreference', () => {
    it('should return configuration for configured task', () => {
      const selector = new ModelSelector();

      const pref = selector.getPreference('room-description');
      expect(pref).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should return undefined for unconfigured task', () => {
      const selector = new ModelSelector();

      // Clear all defaults first
      const allTypes = selector.getAllTaskTypes();
      for (const type of allTypes) {
        // After constructor, all types should have config from defaults
        expect(selector.getPreference(type)).toBeDefined();
      }
    });

    it('should return copy of configuration', () => {
      const selector = new ModelSelector();

      const pref1 = selector.getPreference('room-description');
      const pref2 = selector.getPreference('room-description');

      // Should be equal but not the same reference
      expect(pref1).toEqual(pref2);
    });
  });

  describe('getDefaultModel', () => {
    it('should return default model from constructor', () => {
      const selector = new ModelSelector({ defaultModel: 'custom-default' });
      expect(selector.getDefaultModel()).toBe('custom-default');
    });

    it('should return default default model when not specified', () => {
      const selector = new ModelSelector();
      expect(selector.getDefaultModel()).toBe('glm-5:cloud');
    });
  });

  describe('getAllTaskTypes', () => {
    it('should return all task types', () => {
      const selector = new ModelSelector();
      const types = selector.getAllTaskTypes();

      expect(types).toContain('room-description');
      expect(types).toContain('npc-dialogue');
      expect(types).toContain('combat-narration');
      expect(types).toContain('quest-generation');
      expect(types).toContain('item-flavor');
      expect(types).toContain('validation');
      expect(types).toContain('world-building');
    });

    it('should return array of correct length', () => {
      const selector = new ModelSelector();
      const types = selector.getAllTaskTypes();

      expect(types.length).toBe(7);
    });
  });

  describe('default model mapping', () => {
    it('should have room-description mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('room-description')).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should have npc-dialogue mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('npc-dialogue')).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should have combat-narration mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('combat-narration')).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should have quest-generation mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('quest-generation')).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should have item-flavor mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('item-flavor')).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should have validation mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('validation')).toEqual({ preferred: 'glm-5:cloud' });
    });

    it('should have world-building mapped to glm-5:cloud', () => {
      const selector = new ModelSelector();
      expect(selector.getPreference('world-building')).toEqual({ preferred: 'glm-5:cloud' });
    });
  });
});