import { describe, it, expect, beforeEach } from 'vitest';
import { PromptBuilder, type PromptTemplate, type FewShotExample, type BuildPromptOptions, type BuiltPrompt } from './PromptBuilder';

describe('PromptBuilder', () => {
  const roomTemplate: PromptTemplate = {
    id: 'room-description',
    system: 'You are a D&D dungeon master creating immersive room descriptions.',
    template: `Create a description for a {{type}} room called "{{name}}".

Atmosphere: {{atmosphere}}
Time of day: {{time}}

{{#if items}}
Items visible: {{items}}
{{/if}}

{{#if npcs}}
NPCs present: {{npcs}}
{{/if}}

Provide a vivid description suitable for a text adventure game.`,
    examples: [
      {
        input: { type: 'tavern', name: 'The Rusty Tankard', atmosphere: 'lively' },
        output: 'The Rusty Tankard hums with life...',
      },
      {
        input: { type: 'dungeon', name: 'Dark Chamber', atmosphere: 'ominous' },
        output: 'Shadows dance across the cold stone walls...',
      },
    ],
    maxExamples: 2,
  };

  const simpleTemplate: PromptTemplate = {
    id: 'simple',
    system: 'You are a helpful assistant.',
    template: 'Hello, {{name}}! Your status is: {{status}}.',
  };

  const nestedTemplate: PromptTemplate = {
    id: 'nested',
    system: 'You are a game master.',
    template: 'Player {{player.name}} (Level {{player.level}}) is in {{location}}.',
  };

  const arrayTemplate: PromptTemplate = {
    id: 'array',
    system: 'You are a quest giver.',
    template: 'Available quests: {{quests}}.',
  };

  describe('constructor', () => {
    it('creates empty builder when no templates provided', () => {
      const builder = new PromptBuilder();
      expect(builder.listTemplates()).toEqual([]);
    });

    it('creates builder with initial templates', () => {
      const builder = new PromptBuilder([roomTemplate]);
      expect(builder.listTemplates()).toEqual(['room-description']);
    });

    it('creates builder with multiple templates', () => {
      const builder = new PromptBuilder([roomTemplate, simpleTemplate]);
      expect(builder.listTemplates()).toContain('room-description');
      expect(builder.listTemplates()).toContain('simple');
      expect(builder.listTemplates().length).toBe(2);
    });
  });

  describe('build()', () => {
    it('interpolates simple variables', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      const result = builder.build({
        templateId: 'simple',
        variables: { name: 'Alice', status: 'active' },
      });

      expect(result.system).toBe('You are a helpful assistant.');
      expect(result.prompt).toBe('Hello, Alice! Your status is: active.');
    });

    it('interpolates nested object variables', () => {
      const builder = new PromptBuilder([nestedTemplate]);
      const result = builder.build({
        templateId: 'nested',
        variables: {
          player: { name: 'Bob', level: 42 },
          location: 'Castle',
        },
      });

      expect(result.prompt).toBe('Player Bob (Level 42) is in Castle.');
    });

    it('interpolates array variables with comma joining', () => {
      const builder = new PromptBuilder([arrayTemplate]);
      const result = builder.build({
        templateId: 'array',
        variables: { quests: ['Save the kingdom', 'Find the artifact', 'Defeat the dragon'] },
      });

      expect(result.prompt).toBe('Available quests: Save the kingdom, Find the artifact, Defeat the dragon.');
    });

    it('includes examples by default', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: { type: 'cave', name: 'Hidden Grotto', atmosphere: 'mysterious', time: 'midnight' },
      });

      expect(result.prompt).toContain('Input: {"type":"tavern"');
      expect(result.prompt).toContain('Output: The Rusty Tankard');
      expect(result.prompt).toContain('Create a description');
    });

    it('excludes examples when includeExamples is false', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: { type: 'cave', name: 'Hidden Grotto', atmosphere: 'mysterious', time: 'midnight' },
        includeExamples: false,
      });

      expect(result.prompt).not.toContain('Input:');
      expect(result.prompt).not.toContain('Output:');
      expect(result.prompt).toContain('Create a description');
    });

    it('respects maxExamples option', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: { type: 'cave', name: 'Hidden Grotto', atmosphere: 'mysterious', time: 'midnight' },
        maxExamples: 1,
      });

      // Should only include first example
      expect(result.prompt).toContain('The Rusty Tankard');
      expect(result.prompt).not.toContain('Dark Chamber');
    });

    it('handles conditionals when variable is truthy', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: {
          type: 'tavern',
          name: 'Test',
          atmosphere: 'cheerful',
          time: 'evening',
          items: ['sword', 'shield'],
          npcs: ['bartender'],
        },
      });

      expect(result.prompt).toContain('Items visible: sword, shield');
      expect(result.prompt).toContain('NPCs present: bartender');
    });

    it('handles conditionals when variable is falsy', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: {
          type: 'tavern',
          name: 'Test',
          atmosphere: 'cheerful',
          time: 'evening',
        },
      });

      // The conditional blocks should be removed entirely when falsy
      expect(result.prompt).not.toContain('Items visible:');
      expect(result.prompt).not.toContain('NPCs present:');
    });

    it('throws error for non-existent template', () => {
      const builder = new PromptBuilder();

      expect(() => {
        builder.build({
          templateId: 'non-existent',
          variables: {},
        });
      }).toThrow('Template not found: non-existent');
    });

    it('returns correct system prompt', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: { type: 'test', name: 'Test', atmosphere: 'test', time: 'noon' },
      });

      expect(result.system).toBe('You are a D&D dungeon master creating immersive room descriptions.');
    });
  });

  describe('addTemplate()', () => {
    it('adds a new template', () => {
      const builder = new PromptBuilder();
      builder.addTemplate(simpleTemplate);

      expect(builder.hasTemplate('simple')).toBe(true);
    });

    it('replaces existing template with same ID', () => {
      const builder = new PromptBuilder([simpleTemplate]);

      const updatedTemplate: PromptTemplate = {
        id: 'simple',
        system: 'You are an updated assistant.',
        template: 'New template for {{name}}.',
      };

      builder.addTemplate(updatedTemplate);

      const retrieved = builder.getTemplate('simple');
      expect(retrieved?.system).toBe('You are an updated assistant.');
      expect(retrieved?.template).toBe('New template for {{name}}.');
    });
  });

  describe('getTemplate()', () => {
    it('retrieves existing template', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const template = builder.getTemplate('room-description');

      expect(template).toBeDefined();
      expect(template?.id).toBe('room-description');
      expect(template?.system).toBe('You are a D&D dungeon master creating immersive room descriptions.');
    });

    it('returns undefined for non-existent template', () => {
      const builder = new PromptBuilder();
      const template = builder.getTemplate('non-existent');

      expect(template).toBeUndefined();
    });
  });

  describe('hasTemplate()', () => {
    it('returns true for existing template', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      expect(builder.hasTemplate('simple')).toBe(true);
    });

    it('returns false for non-existent template', () => {
      const builder = new PromptBuilder();
      expect(builder.hasTemplate('non-existent')).toBe(false);
    });
  });

  describe('removeTemplate()', () => {
    it('removes existing template and returns true', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      const result = builder.removeTemplate('simple');

      expect(result).toBe(true);
      expect(builder.hasTemplate('simple')).toBe(false);
    });

    it('returns false when removing non-existent template', () => {
      const builder = new PromptBuilder();
      const result = builder.removeTemplate('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('listTemplates()', () => {
    it('returns empty array for empty builder', () => {
      const builder = new PromptBuilder();
      expect(builder.listTemplates()).toEqual([]);
    });

    it('returns all template IDs', () => {
      const builder = new PromptBuilder([roomTemplate, simpleTemplate, nestedTemplate]);
      const ids = builder.listTemplates();

      expect(ids).toContain('room-description');
      expect(ids).toContain('simple');
      expect(ids).toContain('nested');
      expect(ids.length).toBe(3);
    });
  });

  describe('edge cases', () => {
    it('handles missing variables gracefully', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      const result = builder.build({
        templateId: 'simple',
        variables: { name: 'Alice' }, // missing 'status'
      });

      // Template is: Hello, {{name}}! Your status is: {{status}}.
      expect(result.prompt).toBe('Hello, Alice! Your status is: .');
    });

    it('handles null values', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      const result = builder.build({
        templateId: 'simple',
        variables: { name: null, status: 'active' },
      });

      expect(result.prompt).toBe('Hello, ! Your status is: active.');
    });

    it('handles undefined values', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      const result = builder.build({
        templateId: 'simple',
        variables: { name: 'Alice', status: undefined },
      });

      expect(result.prompt).toBe('Hello, Alice! Your status is: .');
    });

    it('handles empty string values', () => {
      const builder = new PromptBuilder([simpleTemplate]);
      const result = builder.build({
        templateId: 'simple',
        variables: { name: '', status: 'active' },
      });

      expect(result.prompt).toBe('Hello, ! Your status is: active.');
    });

    it('handles conditional with empty array (falsy)', () => {
      const template: PromptTemplate = {
        id: 'test',
        system: 'Test',
        template: '{{#if items}}Items: {{items}}{{/if}}Done.',
      };
      const builder = new PromptBuilder([template]);
      const result = builder.build({
        templateId: 'test',
        variables: { items: [] },
      });

      expect(result.prompt).toBe('Done.');
    });

    it('handles conditional with non-empty array (truthy)', () => {
      const template: PromptTemplate = {
        id: 'test',
        system: 'Test',
        template: '{{#if items}}Items: {{items}}{{/if}}Done.',
      };
      const builder = new PromptBuilder([template]);
      const result = builder.build({
        templateId: 'test',
        variables: { items: ['a', 'b'] },
      });

      expect(result.prompt).toBe('Items: a, bDone.');
    });

    it('handles conditional with boolean false (falsy)', () => {
      const template: PromptTemplate = {
        id: 'test',
        system: 'Test',
        template: '{{#if show}}Show this{{/if}}End.',
      };
      const builder = new PromptBuilder([template]);
      const result = builder.build({
        templateId: 'test',
        variables: { show: false },
      });

      expect(result.prompt).toBe('End.');
    });

    it('handles conditional with boolean true (truthy)', () => {
      const template: PromptTemplate = {
        id: 'test',
        system: 'Test',
        template: '{{#if show}}Show this{{/if}}End.',
      };
      const builder = new PromptBuilder([template]);
      const result = builder.build({
        templateId: 'test',
        variables: { show: true },
      });

      expect(result.prompt).toBe('Show thisEnd.');
    });

    it('handles examples with zero maxExamples', () => {
      const builder = new PromptBuilder([roomTemplate]);
      const result = builder.build({
        templateId: 'room-description',
        variables: { type: 'test', name: 'Test', atmosphere: 'test', time: 'noon' },
        maxExamples: 0,
      });

      expect(result.prompt).not.toContain('Input:');
    });

    it('handles deeply nested objects', () => {
      const template: PromptTemplate = {
        id: 'deep',
        system: 'Test',
        template: 'Value: {{a.b.c.d}}.',
      };
      const builder = new PromptBuilder([template]);
      const result = builder.build({
        templateId: 'deep',
        variables: { a: { b: { c: { d: 'deep value' } } } },
      });

      expect(result.prompt).toBe('Value: deep value.');
    });

    it('handles examples limit from template maxExamples', () => {
      const template: PromptTemplate = {
        id: 'limited',
        system: 'Test',
        template: 'Test',
        examples: [
          { input: { x: 1 }, output: 'one' },
          { input: { x: 2 }, output: 'two' },
          { input: { x: 3 }, output: 'three' },
        ],
        maxExamples: 2,
      };
      const builder = new PromptBuilder([template]);
      const result = builder.build({
        templateId: 'limited',
        variables: {},
      });

      expect(result.prompt).toContain('one');
      expect(result.prompt).toContain('two');
      expect(result.prompt).not.toContain('three');
    });
  });
});