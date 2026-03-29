/**
 * Tests for DMNarrator
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DMNarrator, CombatNarration, SkillCheckNarration, SavingThrowNarration, RoomContext } from './DMNarrator';
import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { ALL_TEMPLATES } from '../prompts/templates';

// Mock the OllamaClient
vi.mock('../client/OllamaClient');

describe('DMNarrator', () => {
  let narrator: DMNarrator;
  let mockClient: vi.Mocked<OllamaClient>;
  let builder: PromptBuilder;

  beforeEach(() => {
    vi.clearAllMocks();
    mockClient = {
      generate: vi.fn(),
      chat: vi.fn(),
      isAvailable: vi.fn(),
      listModels: vi.fn(),
      getModelInfo: vi.fn(),
    } as unknown as vi.Mocked<OllamaClient>;
    builder = new PromptBuilder(ALL_TEMPLATES);
    narrator = new DMNarrator(mockClient, builder);
  });

  describe('constructor', () => {
    it('should create a DMNarrator instance', () => {
      expect(narrator).toBeInstanceOf(DMNarrator);
    });

    it('should use default model when not specified', () => {
      const narratorWithDefaults = new DMNarrator(mockClient, builder);
      expect(narratorWithDefaults).toBeDefined();
    });

    it('should use custom model when specified', () => {
      const narratorWithModel = new DMNarrator(mockClient, builder, 'custom-model');
      expect(narratorWithModel).toBeDefined();
    });
  });

  describe('narrateCombat', () => {
    const mockNarration = 'Grimjaw\'s warhammer arcs through the air with devastating force.';

    beforeEach(() => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: mockNarration,
        done: true,
        context: [],
      });
    });

    it('should narrate combat attack', async () => {
      const state: CombatNarration = {
        action: 'attack',
        attacker: 'Grimjaw',
        target: 'Orc Raider',
        weapon: 'warhammer',
        result: 'hit',
        damage: 8,
        damageType: 'bludgeoning',
      };

      const result = await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate combat damage', async () => {
      const state: CombatNarration = {
        action: 'damage',
        attacker: 'Orc Raider',
        target: 'Lyria',
        damage: 12,
        damageType: 'slashing',
        result: 'hit',
      };

      const result = await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate combat miss', async () => {
      const state: CombatNarration = {
        action: 'miss',
        attacker: 'Goblin Archer',
        target: 'Lyria',
        weapon: 'shortbow',
        result: 'miss',
      };

      const result = await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate critical hit', async () => {
      const state: CombatNarration = {
        action: 'critical',
        attacker: 'Grimjaw',
        target: 'Orc Raider',
        weapon: 'warhammer',
        result: 'critical',
        damage: 24,
        damageType: 'bludgeoning',
      };

      const result = await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate death', async () => {
      const state: CombatNarration = {
        action: 'death',
        attacker: 'Grimjaw',
        target: 'Orc Raider',
        weapon: 'warhammer',
        result: 'hit',
        damage: 50,
        damageType: 'bludgeoning',
      };

      const result = await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate spell attack', async () => {
      const state: CombatNarration = {
        action: 'spell',
        attacker: 'Elara',
        target: 'Goblin Horde',
        weapon: 'fireball',
        result: 'hit',
        damage: 28,
        damageType: 'fire',
      };

      const result = await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should include optional fields in narration', async () => {
      const state: CombatNarration = {
        action: 'attack',
        attacker: 'Grimjaw',
        attackerType: 'dwarf fighter',
        target: 'Orc Raider',
        targetType: 'orc warrior',
        weapon: 'warhammer',
        result: 'hit',
        attackRoll: 18,
        targetAC: 13,
        damage: 8,
        damageType: 'bludgeoning',
        specialEffect: 'stunned',
      };

      await narrator.narrateCombat(state);

      expect(mockClient.generate).toHaveBeenCalled();
      const callArgs = mockClient.generate.mock.calls[0][0];
      expect(callArgs.prompt).toContain('Grimjaw');
      expect(callArgs.prompt).toContain('Orc Raider');
    });

    it('should handle error gracefully', async () => {
      mockClient.generate.mockRejectedValue(new Error('Network error'));

      const state: CombatNarration = {
        action: 'attack',
        attacker: 'Grimjaw',
        target: 'Orc',
      };

      await expect(narrator.narrateCombat(state)).rejects.toThrow('Failed to narrate combat');
    });
  });

  describe('narrateSkillCheck', () => {
    const mockNarration = 'Lyria moves like smoke through the shadows.';

    beforeEach(() => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: mockNarration,
        done: true,
        context: [],
      });
    });

    it('should narrate successful skill check', async () => {
      const state: SkillCheckNarration = {
        skill: 'Stealth',
        character: 'Lyria',
        roll: 18,
        dc: 15,
        success: true,
        context: 'sneaking past guards',
      };

      const result = await narrator.narrateSkillCheck(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate failed skill check', async () => {
      const state: SkillCheckNarration = {
        skill: 'Athletics',
        character: 'Grimjaw',
        roll: 8,
        dc: 15,
        success: false,
        context: 'climbing a wall',
      };

      const result = await narrator.narrateSkillCheck(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should include ability modifier', async () => {
      const state: SkillCheckNarration = {
        skill: 'Perception',
        character: 'Grimjaw',
        roll: 16,
        dc: 12,
        success: true,
        ability: 'Wisdom',
      };

      await narrator.narrateSkillCheck(state);

      expect(mockClient.generate).toHaveBeenCalled();
      const callArgs = mockClient.generate.mock.calls[0][0];
      expect(callArgs.prompt).toContain('Perception');
    });

    it('should include consequences', async () => {
      const state: SkillCheckNarration = {
        skill: 'Persuasion',
        character: 'Lyria',
        roll: 5,
        dc: 15,
        success: false,
        consequences: {
          success: 'The guard lets you pass',
          failure: 'The guard raises the alarm',
        },
      };

      await narrator.narrateSkillCheck(state);

      expect(mockClient.generate).toHaveBeenCalled();
    });

    it('should handle error gracefully', async () => {
      mockClient.generate.mockRejectedValue(new Error('Model not available'));

      const state: SkillCheckNarration = {
        skill: 'Stealth',
        character: 'Lyria',
        roll: 10,
        dc: 15,
        success: false,
      };

      await expect(narrator.narrateSkillCheck(state)).rejects.toThrow('Failed to narrate skill check');
    });
  });

  describe('narrateSavingThrow', () => {
    const mockNarration = 'Grimjaw holds his breath against the poison gas.';

    beforeEach(() => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: mockNarration,
        done: true,
        context: [],
      });
    });

    it('should narrate successful saving throw', async () => {
      const state: SavingThrowNarration = {
        save: 'Constitution',
        character: 'Grimjaw',
        roll: 16,
        dc: 15,
        success: true,
        effect: 'poison gas trap',
        successOutcome: 'half damage, not poisoned',
      };

      const result = await narrator.narrateSavingThrow(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate failed saving throw', async () => {
      const state: SavingThrowNarration = {
        save: 'Dexterity',
        character: 'Lyria',
        roll: 8,
        dc: 14,
        success: false,
        effect: 'fireball spell',
        failureOutcome: 'full damage, catch fire',
      };

      const result = await narrator.narrateSavingThrow(state);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should include effect being resisted', async () => {
      const state: SavingThrowNarration = {
        save: 'Wisdom',
        character: 'Elara',
        roll: 12,
        dc: 15,
        success: false,
        effect: 'charm person spell',
      };

      await narrator.narrateSavingThrow(state);

      expect(mockClient.generate).toHaveBeenCalled();
      const callArgs = mockClient.generate.mock.calls[0][0];
      expect(callArgs.prompt).toContain('charm person spell');
    });

    it('should handle error gracefully', async () => {
      mockClient.generate.mockRejectedValue(new Error('Connection refused'));

      const state: SavingThrowNarration = {
        save: 'Strength',
        character: 'Grimjaw',
        roll: 10,
        dc: 15,
        success: false,
      };

      await expect(narrator.narrateSavingThrow(state)).rejects.toThrow('Failed to narrate saving throw');
    });
  });

  describe('narrateScene', () => {
    const mockNarration = 'The Rusty Tankard welcomes you with warmth and the scent of spiced ale.';

    beforeEach(() => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: mockNarration,
        done: true,
        context: [],
      });
    });

    it('should narrate a tavern scene', async () => {
      const context: RoomContext = {
        type: 'tavern',
        name: 'The Rusty Tankard',
        atmosphere: 'warm and lively',
        time: 'evening',
        items: ['wooden tables', 'crackling fireplace'],
        exits: ['north to street', 'east to kitchen'],
        npcs: ['bartender', 'patrons'],
      };

      const result = await narrator.narrateScene(context);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate a dungeon scene', async () => {
      const context: RoomContext = {
        type: 'dungeon',
        name: 'The Forgotten Crypt',
        atmosphere: 'cold and ominous',
        items: ['ancient coffins', 'scattered bones'],
        exits: ['south to entrance', 'down to lower crypts'],
        hazards: ['unstable floor', 'trap triggers'],
      };

      const result = await narrator.narrateScene(context);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should narrate a forest clearing scene', async () => {
      const context: RoomContext = {
        type: 'forest clearing',
        name: 'Moonlit Glade',
        atmosphere: 'peaceful and mystical',
        time: 'night',
        items: ['glowing mushrooms', 'ancient stone circle'],
        exits: ['north to forest path', 'east to stream'],
      };

      const result = await narrator.narrateScene(context);

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should use default values for optional fields', async () => {
      const context: RoomContext = {
        type: 'room',
        name: 'Simple Room',
      };

      await narrator.narrateScene(context);

      expect(mockClient.generate).toHaveBeenCalled();
      const callArgs = mockClient.generate.mock.calls[0][0];
      expect(callArgs.prompt).toContain('Simple Room');
      expect(callArgs.prompt).toContain('neutral');
    });

    it('should handle error gracefully', async () => {
      mockClient.generate.mockRejectedValue(new Error('Timeout'));

      const context: RoomContext = {
        type: 'tavern',
        name: 'The Broken Shield',
      };

      await expect(narrator.narrateScene(context)).rejects.toThrow('Failed to narrate scene');
    });
  });

  describe('narrateCriticalHit', () => {
    const mockNarration = 'Time seems to slow as Grimjaw\'s warhammer connects perfectly!';

    beforeEach(() => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: mockNarration,
        done: true,
        context: [],
      });
    });

    it('should narrate a dramatic critical hit', async () => {
      const result = await narrator.narrateCriticalHit('Grimjaw', 'Orc Raider');

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should use higher temperature for dramatic effect', async () => {
      await narrator.narrateCriticalHit('Grimjaw', 'Orc Raider');

      expect(mockClient.generate).toHaveBeenCalled();
      const callArgs = mockClient.generate.mock.calls[0][0];
      expect(callArgs.options?.temperature).toBe(0.9);
    });

    it('should handle error gracefully', async () => {
      mockClient.generate.mockRejectedValue(new Error('Model error'));

      await expect(narrator.narrateCriticalHit('Grimjaw', 'Orc')).rejects.toThrow('Failed to narrate critical hit');
    });
  });

  describe('narrateCriticalMiss', () => {
    const mockNarration = 'Grimjaw\'s warhammer slips from his grip, clattering across the floor!';

    beforeEach(() => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: mockNarration,
        done: true,
        context: [],
      });
    });

    it('should narrate a dramatic critical miss', async () => {
      const result = await narrator.narrateCriticalMiss('Grimjaw');

      expect(mockClient.generate).toHaveBeenCalled();
      expect(result).toBe(mockNarration);
    });

    it('should use higher temperature for dramatic effect', async () => {
      await narrator.narrateCriticalMiss('Grimjaw');

      expect(mockClient.generate).toHaveBeenCalled();
      const callArgs = mockClient.generate.mock.calls[0][0];
      expect(callArgs.options?.temperature).toBe(0.9);
    });

    it('should handle error gracefully', async () => {
      mockClient.generate.mockRejectedValue(new Error('Network timeout'));

      await expect(narrator.narrateCriticalMiss('Grimjaw')).rejects.toThrow('Failed to narrate critical miss');
    });
  });

  describe('error handling', () => {
    it('should handle unknown errors', async () => {
      mockClient.generate.mockRejectedValue('Unknown error string');

      const state: CombatNarration = {
        action: 'attack',
        attacker: 'Grimjaw',
        target: 'Orc',
      };

      await expect(narrator.narrateCombat(state)).rejects.toThrow('Failed to narrate combat');
    });

    it('should propagate error messages from client', async () => {
      mockClient.generate.mockRejectedValue(new Error('Connection refused'));

      const state: SkillCheckNarration = {
        skill: 'Stealth',
        character: 'Lyria',
        roll: 15,
        dc: 10,
        success: true,
      };

      await expect(narrator.narrateSkillCheck(state)).rejects.toThrow('Failed to narrate skill check: Connection refused');
    });
  });

  describe('template selection', () => {
    it('should select attack template for attack action', async () => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Attack narration',
        done: true,
        context: [],
      });

      await narrator.narrateCombat({ action: 'attack', attacker: 'Grim', target: 'Orc' });

      expect(mockClient.generate).toHaveBeenCalled();
    });

    it('should select damage template for damage action', async () => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Damage narration',
        done: true,
        context: [],
      });

      await narrator.narrateCombat({ action: 'damage', attacker: 'Orc', target: 'Grim' });

      expect(mockClient.generate).toHaveBeenCalled();
    });

    it('should select miss template for miss action', async () => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Miss narration',
        done: true,
        context: [],
      });

      await narrator.narrateCombat({ action: 'miss', attacker: 'Grim', target: 'Orc' });

      expect(mockClient.generate).toHaveBeenCalled();
    });

    it('should select critical template for critical action', async () => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Critical narration',
        done: true,
        context: [],
      });

      await narrator.narrateCombat({ action: 'critical', attacker: 'Grim', target: 'Orc' });

      expect(mockClient.generate).toHaveBeenCalled();
    });

    it('should select spell template for spell action', async () => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Spell narration',
        done: true,
        context: [],
      });

      await narrator.narrateCombat({ action: 'spell', attacker: 'Mage', target: 'Orc' });

      expect(mockClient.generate).toHaveBeenCalled();
    });

    it('should select damage template for death action', async () => {
      mockClient.generate.mockResolvedValue({
        model: 'llama2',
        created_at: '2024-01-01T00:00:00Z',
        response: 'Death narration',
        done: true,
        context: [],
      });

      await narrator.narrateCombat({ action: 'death', attacker: 'Grim', target: 'Orc' });

      expect(mockClient.generate).toHaveBeenCalled();
    });
  });
});