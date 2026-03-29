/**
 * Tests for CharacterAgent
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import {
  CharacterAgent,
  CharacterProfile,
  CharacterAction,
  CharacterResult,
  CharacterIssue,
  CharacterIssueType,
  CharacterIssueSeverity,
} from './CharacterAgent';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('CharacterAgent', () => {
  let client: OllamaClient;
  let builder: PromptBuilder;
  let agent: CharacterAgent;

  const testCharacter: CharacterProfile = {
    name: 'Thorin Ironforge',
    race: 'Dwarf',
    class: 'Fighter',
    background: 'Soldier',
    traits: ['Brave', 'Loyal to friends', 'Suspicious of strangers'],
    motivations: ['Protect the innocent', 'Restore honor to family name'],
    bonds: ['My clan is my family'],
    flaws: ['Quick to anger', 'Dislikes elves'],
    alignment: 'Lawful Good',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
    builder = new PromptBuilder();
    agent = new CharacterAgent(client, builder);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create instance with default model', () => {
      const defaultAgent = new CharacterAgent(client, builder);
      expect(defaultAgent).toBeInstanceOf(CharacterAgent);
    });

    it('should create instance with custom model', () => {
      const customAgent = new CharacterAgent(client, builder, 'mistral');
      expect(customAgent).toBeInstanceOf(CharacterAgent);
    });
  });

  describe('validate', () => {
    it('should return CharacterResult with approved=true for in-character actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 85
ISSUES:
None found.

SUGGESTIONS:
None needed.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin stands his ground and prepares to defend the village.',
        context: 'A goblin raiding party approaches the village.',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('characterConsistency');
      expect(result).toHaveProperty('suggestions');
      expect(typeof result.approved).toBe('boolean');
      expect(typeof result.characterConsistency).toBe('number');
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.suggestions)).toBe(true);
    });

    it('should return CharacterResult with approved=false for out-of-character actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 40
ISSUES:
- alignment-violation error: Character has Lawful Good alignment but is considering a clearly evil act (alternative: Find a non-lethal way to resolve the situation)

SUGGESTIONS:
- Consider how a Lawful Good character would handle this morally
- The character could report the crime to authorities instead`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin decides to murder the innocent villager for their gold.',
        context: 'The villager has information Thorin needs.',
      });

      expect(result.approved).toBe(false);
      expect(result.characterConsistency).toBeLessThan(70);
      expect(result.issues.length).toBeGreaterThan(0);
    });

    it('should handle various character types', async () => {
      const characters: CharacterProfile[] = [
        testCharacter,
        {
          name: 'Lyria Shadowstep',
          race: 'Elf',
          class: 'Rogue',
          background: 'Criminal',
          traits: ['Cunning', 'Secretive', 'Resourceful'],
          motivations: ['Accumulate wealth', 'Survive'],
          bonds: ['My old thief guild'],
          flaws: ['Greedy', 'Untrusting'],
          alignment: 'Chaotic Neutral',
        },
        {
          name: 'Father Aldric',
          race: 'Human',
          class: 'Cleric',
          background: 'Acolyte',
          traits: ['Compassionate', 'Wise', 'Patient'],
          motivations: ['Spread the light', 'Heal the sick'],
          bonds: ['My temple is my home'],
          flaws: ['Too trusting'],
          alignment: 'Lawful Good',
        },
      ];

      for (const character of characters) {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama2',
              created_at: '2024-01-15T10:00:00Z',
              message: {
                role: 'assistant',
                content: 'CONSISTENCY: 75\nISSUES:\nNone.\n\nSUGGESTIONS:\nNone.',
              },
              done: true,
            }),
        });

        const result = await agent.validate({
          character,
          action: 'The character investigates the mysterious noise.',
        });

        expect(result).toHaveProperty('approved');
        expect(result).toHaveProperty('characterConsistency');
        expect(result).toHaveProperty('issues');
      }
    });

    it('should detect alignment violations', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 35
ISSUES:
- alignment-violation error: A Lawful Good character would not commit theft from an innocent shopkeeper (alternative: Find legitimate means to obtain supplies)

SUGGESTIONS:
- Consider if there are legal alternatives to achieve the same goal`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin steals from the shopkeeper.',
      });

      expect(result.issues.some((issue) => issue.type === 'alignment-violation')).toBe(true);
    });

    it('should detect trait contradictions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 45
ISSUES:
- trait-contradiction warning: Character trait "Brave" conflicts with fleeing from a minor threat (alternative: Stand ground and assess the situation)

SUGGESTIONS:
- Consider if the character's bravery would compel them to at least investigate`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin flees in terror from a small spider.',
      });

      expect(result.issues.some((issue) => issue.type === 'trait-contradiction')).toBe(true);
    });

    it('should detect motivation mismatches', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 50
ISSUES:
- motivation-mismatch warning: Character's motivation to "Protect the innocent" conflicts with ignoring a plea for help (alternative: At least hear the person out before deciding)

SUGGESTIONS:
- A character who protects the innocent would likely at least investigate`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin ignores the crying child and walks away.',
      });

      expect(result.issues.some((issue) => issue.type === 'motivation-mismatch')).toBe(true);
    });

    it('should include suggested alternatives', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 55
ISSUES:
- out-of-character warning: Action seems rushed for a careful character (alternative: Take time to investigate before acting)

SUGGESTIONS:
- Consider the character's typical approach to problems
- Think about what would motivate this action`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin makes a hasty decision.',
      });

      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should handle actions with targets', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'CONSISTENCY: 80\nISSUES:\nNone.\n\nSUGGESTIONS:\nNone.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin attacks',
        target: 'the goblin chieftain',
        context: 'The goblins are raiding the village.',
      });

      expect(result).toHaveProperty('approved');
    });

    it('should return fallback result on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin investigates the noise.',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('characterConsistency');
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
        character: testCharacter,
        action: 'Thorin checks his equipment.',
      });

      expect(result).toHaveProperty('approved');
      expect(result.characterConsistency).toBeGreaterThanOrEqual(0);
    });
  });

  describe('checkAlignment', () => {
    it('should return true for alignment-appropriate actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'APPROPRIATE: Helping others is consistent with Good alignments.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.checkAlignment('Lawful Good', 'The character helps the injured traveler.');

      expect(result).toBe(true);
    });

    it('should return false for alignment-inappropriate actions', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'INAPPROPRIATE: Murder is fundamentally opposed to Good alignments.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.checkAlignment('Lawful Good', 'The character murders the innocent villager.');

      expect(result).toBe(false);
    });

    it('should handle various alignments', async () => {
      const alignments = ['Lawful Good', 'Chaotic Evil', 'Neutral', 'Chaotic Good', 'Lawful Evil'];

      for (const alignment of alignments) {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama2',
              created_at: '2024-01-15T10:00:00Z',
              message: {
                role: 'assistant',
                content: 'APPROPRIATE: Action aligns with character alignment.',
              },
              done: true,
            }),
        });

        const result = await agent.checkAlignment(alignment, 'The character investigates the situation.');
        expect(typeof result).toBe('boolean');
      }
    });

    it('should return true on API error (default to appropriate)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const result = await agent.checkAlignment('Chaotic Neutral', 'The character acts randomly.');

      expect(result).toBe(true);
    });
  });

  describe('checkTraitConsistency', () => {
    it('should return consistent=true for consistent traits', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'NONE - There are no contradictions between the traits and the action.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.checkTraitConsistency(
        ['Brave', 'Loyal'],
        'The character stands up to protect their friends.'
      );

      expect(result.consistent).toBe(true);
      expect(result.conflicts).toHaveLength(0);
    });

    it('should return consistent=false with conflicting traits', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `- Brave: CONTRADICTS - A brave character would not flee from a minor threat`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.checkTraitConsistency(
        ['Brave', 'Honest'],
        'The character flees from a small spider.'
      );

      expect(result.consistent).toBe(false);
      expect(result.conflicts).toContain('Brave');
    });

    it('should handle empty traits array', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            model: 'llama2',
            created_at: '2024-01-15T10:00:00Z',
            message: {
              role: 'assistant',
              content: 'NONE - No traits to check.',
            },
            done: true,
          }),
      });

      const result = await agent.checkTraitConsistency([], 'The character acts.');

      expect(result.consistent).toBe(true);
      expect(result.conflicts).toHaveLength(0);
    });

    it('should return consistent=true on API error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await agent.checkTraitConsistency(['Brave'], 'The character flees.');

      expect(result.consistent).toBe(true);
      expect(result.conflicts).toHaveLength(0);
    });
  });

  describe('suggestInCharacterAction', () => {
    it('should return appropriate action suggestion', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content:
            'Thorin would approach the situation cautiously, his soldier background making him assess threats before acting. He would position himself between the villagers and potential danger, ready to defend but not quick to attack without cause.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.suggestInCharacterAction(testCharacter, 'A stranger approaches the village gate.');

      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should include character details in suggestion', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'The brave dwarf fighter would stand his ground, weapon ready but not threatening.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.suggestInCharacterAction(testCharacter, 'Goblins approach.');

      expect(result).toBeDefined();
    });

    it('should return fallback suggestion on API error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await agent.suggestInCharacterAction(testCharacter, 'A crisis occurs.');

      expect(result).toBe('The character considers their options carefully.');
    });
  });

  describe('generateCharacterVoice', () => {
    it('should return voice description for character', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `Thorin speaks with a deep, resonant voice marked by a dwarven accent. His words are few but chosen carefully, reflecting his soldier background.

His outlook is one of duty and protection - he sees himself as a shield for those who cannot protect themselves. This Lawful Good fighter approaches problems with military precision, preferring direct action over subtlety.

When interacting with others, Thorin is loyal to friends but suspicious of strangers, especially elves. His quick temper flares when his clan or honor are questioned, but he calms quickly once the initial anger passes.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.generateCharacterVoice(testCharacter);

      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(50);
    });

    it('should handle various character types', async () => {
      const characters = [
        testCharacter,
        {
          name: 'Zephyr',
          race: 'Tiefling',
          class: 'Warlock',
          background: 'Charlatan',
          traits: ['Charming', 'Secretive', 'Manipulative'],
          motivations: ['Uncover ancient secrets', 'Gain power'],
          bonds: ['My patron holds my soul'],
          flaws: ['Cannot resist a bargain'],
          alignment: 'Chaotic Neutral',
        },
      ];

      for (const character of characters) {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              model: 'llama2',
              created_at: '2024-01-15T10:00:00Z',
              message: {
                role: 'assistant',
                content: `${character.name} has a distinctive personality.`,
              },
              done: true,
            }),
        });

        const result = await agent.generateCharacterVoice(character);
        expect(result).toBeDefined();
      }
    });

    it('should return fallback voice on API error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await agent.generateCharacterVoice(testCharacter);

      expect(result).toBe(`${testCharacter.name} is a ${testCharacter.alignment} ${testCharacter.race} ${testCharacter.class}.`);
    });
  });

  describe('error handling', () => {
    it('should handle network errors gracefully in validate', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin investigates.',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('characterConsistency');
      expect(result).toHaveProperty('issues');
    });

    it('should handle malformed AI response in validate', async () => {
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
        character: testCharacter,
        action: 'Thorin acts.',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('characterConsistency');
      // Should default to 70 when score can't be parsed
      expect(result.characterConsistency).toBe(70);
    });

    it('should handle partial AI response', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'CONSISTENCY: 65\nNo issues to report.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin considers his options.',
      });

      expect(result).toHaveProperty('approved');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('suggestions');
    });
  });

  describe('consistency thresholds', () => {
    it('should approve actions with consistency >= 70', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'CONSISTENCY: 75\nISSUES:\nNone.\n\nSUGGESTIONS:\nNone.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin defends the village.',
      });

      expect(result.approved).toBe(true);
    });

    it('should reject actions with consistency < 70', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'CONSISTENCY: 45\nISSUES:\n- out-of-character warning: Action is inconsistent\n\nSUGGESTIONS:\nConsider alternatives.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin betrays his friends.',
      });

      expect(result.approved).toBe(false);
    });
  });

  describe('issue parsing', () => {
    it('should parse issues with different types', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 40
ISSUES:
- out-of-character warning: This action doesn't fit the character
- alignment-violation error: Violates Lawful Good alignment
- trait-contradiction warning: Conflicts with "Brave" trait
- motivation-mismatch warning: Goes against character's motivations

SUGGESTIONS:
- Reconsider the action`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin flees.',
      });

      const issueTypes = result.issues.map((i) => i.type);
      expect(issueTypes).toContain('out-of-character');
      expect(issueTypes).toContain('alignment-violation');
      expect(issueTypes).toContain('trait-contradiction');
      expect(issueTypes).toContain('motivation-mismatch');
    });

    it('should parse issues with different severities', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 55
ISSUES:
- alignment-violation error: Major alignment breach
- trait-contradiction warning: Minor trait conflict

SUGGESTIONS:
None.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin acts questionably.',
      });

      expect(result.issues.find((i) => i.severity === 'error')).toBeDefined();
      expect(result.issues.find((i) => i.severity === 'warning')).toBeDefined();
    });

    it('should parse suggested alternatives from issues', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: `CONSISTENCY: 50
ISSUES:
- trait-contradiction warning: Conflicts with "Brave" (alternative: Stand ground and face the threat)

SUGGESTIONS:
None.`,
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await agent.validate({
        character: testCharacter,
        action: 'Thorin runs away.',
      });

      expect(result.issues[0].suggestedAlternative).toBeDefined();
      expect(result.issues[0].suggestedAlternative).toContain('Stand ground');
    });
  });

  describe('fallback heuristics', () => {
    it('should detect obvious alignment violations in fallback', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const result = await agent.validate({
        character: {
          name: 'Good Character',
          race: 'Human',
          class: 'Paladin',
          background: 'Noble',
          traits: ['Kind'],
          motivations: ['Help others'],
          bonds: ['My order'],
          flaws: ['Too trusting'],
          alignment: 'Lawful Good',
        },
        action: 'The character murders an innocent villager.',
      });

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some((i) => i.type === 'alignment-violation')).toBe(true);
    });

    it('should detect trait contradictions in fallback', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      const result = await agent.validate({
        character: {
          name: 'Brave Hero',
          race: 'Human',
          class: 'Fighter',
          background: 'Soldier',
          traits: ['Brave', 'Honest'],
          motivations: ['Justice'],
          bonds: ['My comrades'],
          flaws: ['Proud'],
          alignment: 'Neutral Good',
        },
        action: 'The brave hero flees in terror.',
      });

      expect(result.issues.some((i) => i.type === 'trait-contradiction')).toBe(true);
    });
  });
});

describe('CharacterAgent types', () => {
  it('should accept valid CharacterIssueType values', () => {
    const types: CharacterIssueType[] = [
      'out-of-character',
      'alignment-violation',
      'trait-contradiction',
      'motivation-mismatch',
    ];
    expect(types.length).toBe(4);
  });

  it('should accept valid CharacterIssueSeverity values', () => {
    const severities: CharacterIssueSeverity[] = ['error', 'warning'];
    expect(severities.length).toBe(2);
  });

  it('should have required properties on CharacterProfile', () => {
    const profile: CharacterProfile = {
      name: 'Test',
      race: 'Human',
      class: 'Fighter',
      background: 'Soldier',
      traits: [],
      motivations: [],
      bonds: [],
      flaws: [],
      alignment: 'Neutral',
    };

    expect(profile.name).toBeDefined();
    expect(profile.race).toBeDefined();
    expect(profile.class).toBeDefined();
    expect(profile.background).toBeDefined();
    expect(Array.isArray(profile.traits)).toBe(true);
    expect(Array.isArray(profile.motivations)).toBe(true);
    expect(Array.isArray(profile.bonds)).toBe(true);
    expect(Array.isArray(profile.flaws)).toBe(true);
    expect(profile.alignment).toBeDefined();
  });

  it('should have required properties on CharacterAction', () => {
    const action: CharacterAction = {
      character: {
        name: 'Test',
        race: 'Human',
        class: 'Fighter',
        background: 'Soldier',
        traits: [],
        motivations: [],
        bonds: [],
        flaws: [],
        alignment: 'Neutral',
      },
      action: 'Test action',
    };

    expect(action.character).toBeDefined();
    expect(action.action).toBeDefined();
    // Optional properties
    expect(action.target).toBeUndefined();
    expect(action.context).toBeUndefined();
  });

  it('should have required properties on CharacterResult', () => {
    const result: CharacterResult = {
      approved: true,
      issues: [],
      characterConsistency: 85,
      suggestions: [],
    };

    expect(typeof result.approved).toBe('boolean');
    expect(Array.isArray(result.issues)).toBe(true);
    expect(typeof result.characterConsistency).toBe('number');
    expect(Array.isArray(result.suggestions)).toBe(true);
  });

  it('should have required properties on CharacterIssue', () => {
    const issue: CharacterIssue = {
      type: 'alignment-violation',
      description: 'Test description',
      severity: 'error',
      suggestedAlternative: 'Test alternative',
    };

    expect(issue.type).toBeDefined();
    expect(issue.description).toBeDefined();
    expect(issue.severity).toBeDefined();
    expect(issue.suggestedAlternative).toBeDefined();
  });
});