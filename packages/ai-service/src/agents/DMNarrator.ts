/**
 * DMNarrator - AI-powered Dungeon Master narration agent
 *
 * Provides dramatic narration for combat actions, skill checks, saving throws,
 * and scene descriptions. Maintains narrative tension and immersive storytelling.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import {
  COMBAT_ATTACK_TEMPLATE,
  COMBAT_DAMAGE_TEMPLATE,
  COMBAT_MISS_TEMPLATE,
  COMBAT_CRITICAL_TEMPLATE,
  SKILL_CHECK_TEMPLATE,
  SAVE_THROW_TEMPLATE,
} from '../prompts/templates/combat';
import {
  ROOM_DESCRIPTION_TEMPLATE,
  ROOM_ATMOSPHERE_TEMPLATE,
} from '../prompts/templates/room';

/**
 * Context for room/scene narration
 */
export interface RoomContext {
  /** Type of room/location */
  type: string;
  /** Name of the room */
  name: string;
  /** Atmosphere/mood description */
  atmosphere?: string;
  /** Time of day */
  time?: string;
  /** Visible items */
  items?: string[];
  /** Available exits */
  exits?: string[];
  /** NPCs present */
  npcs?: string[];
  /** Environmental hazards */
  hazards?: string[];
  /** Additional context */
  context?: string;
}

/**
 * Combat narration state
 */
export interface CombatNarration {
  /** Type of combat action */
  action: 'attack' | 'damage' | 'miss' | 'critical' | 'death' | 'spell';
  /** Name of the attacker */
  attacker: string;
  /** Name of the target */
  target: string;
  /** Weapon or ability used */
  weapon?: string;
  /** Damage amount */
  damage?: number;
  /** Type of damage (slashing, fire, etc.) */
  damageType?: string;
  /** Result of the action */
  result?: 'hit' | 'miss' | 'critical' | 'blocked';
  /** Type of attacker (e.g., "dwarf fighter") */
  attackerType?: string;
  /** Type of target (e.g., "orc warrior") */
  targetType?: string;
  /** Attack roll result */
  attackRoll?: number;
  /** Target's AC */
  targetAC?: number;
  /** Current HP of target */
  currentHP?: string;
  /** Max HP of target */
  maxHP?: string;
  /** Special effect description */
  specialEffect?: string;
}

/**
 * Skill check narration state
 */
export interface SkillCheckNarration {
  /** Skill being checked */
  skill: string;
  /** Character attempting the check */
  character: string;
  /** Roll result */
  roll: number;
  /** Difficulty class */
  dc: number;
  /** Whether the check succeeded */
  success: boolean;
  /** Additional context for the check */
  context?: string;
  /** Ability used (Strength, Dexterity, etc.) */
  ability?: string;
  /** Consequences for success/failure */
  consequences?: {
    success?: string;
    failure?: string;
  };
}

/**
 * Saving throw narration state
 */
export interface SavingThrowNarration {
  /** Type of saving throw */
  save: string;
  /** Character making the save */
  character: string;
  /** Roll result */
  roll: number;
  /** Difficulty class */
  dc: number;
  /** Whether the save succeeded */
  success: boolean;
  /** Effect being resisted */
  effect?: string;
  /** Outcome on success */
  successOutcome?: string;
  /** Outcome on failure */
  failureOutcome?: string;
}

/**
 * Default model to use for narration
 */
const DEFAULT_MODEL = 'llama2';

/**
 * DMNarrator - Generates immersive narration for D&D-style game events
 *
 * Uses AI to create dramatic, cinematic descriptions of combat actions,
 * skill checks, saving throws, and scene atmospheres.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder(ALL_TEMPLATES);
 * const narrator = new DMNarrator(client, builder);
 *
 * // Narrate combat
 * const narration = await narrator.narrateCombat({
 *   action: 'attack',
 *   attacker: 'Grimjaw',
 *   target: 'Orc Raider',
 *   weapon: 'warhammer',
 *   result: 'hit',
 *   damage: 8,
 *   damageType: 'bludgeoning'
 * });
 * ```
 */
export class DMNarrator {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;

  constructor(client: OllamaClient, builder: PromptBuilder, model?: string) {
    this.client = client;
    this.builder = builder;
    this.model = model ?? DEFAULT_MODEL;
  }

  /**
   * Narrate a combat action
   *
   * Generates a cinematic description of a combat action based on
   * the action type (attack, damage, miss, critical, death, spell).
   */
  async narrateCombat(state: CombatNarration): Promise<string> {
    const templateId = this.getCombatTemplate(state.action);

    try {
      const { system, prompt } = this.builder.build({
        templateId,
        variables: {
          attacker: state.attacker,
          target: state.target,
          weapon: state.weapon ?? 'unarmed strike',
          result: state.result ?? 'hit',
          damageDealt: state.damage,
          damageType: state.damageType,
          attackerType: state.attackerType,
          targetType: state.targetType,
          attackRoll: state.attackRoll,
          targetAC: state.targetAC,
          currentHP: state.currentHP,
          maxHP: state.maxHP,
          specialEffect: state.specialEffect,
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.8,
          num_predict: 200,
        },
      });

      return response.response.trim();
    } catch (error) {
      throw new Error(
        `Failed to narrate combat: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Narrate a skill check attempt
   *
   * Generates a description of a character attempting a skill check,
   * including the outcome based on success or failure.
   */
  async narrateSkillCheck(state: SkillCheckNarration): Promise<string> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: 'skill-check',
        variables: {
          character: state.character,
          skill: state.skill,
          ability: state.ability ?? this.getDefaultAbility(state.skill),
          dc: state.dc,
          roll: state.roll,
          result: state.success ? 'success' : 'failure',
          context: state.context,
          consequences: state.consequences,
          success: state.consequences?.success,
          failure: state.consequences?.failure,
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.7,
          num_predict: 150,
        },
      });

      return response.response.trim();
    } catch (error) {
      throw new Error(
        `Failed to narrate skill check: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Narrate a saving throw attempt
   *
   * Generates a tense description of a character resisting an effect
   * through a saving throw.
   */
  async narrateSavingThrow(state: SavingThrowNarration): Promise<string> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: 'saving-throw',
        variables: {
          character: state.character,
          saveType: state.save,
          dc: state.dc,
          roll: state.roll,
          result: state.success ? 'success' : 'failure',
          effect: state.effect,
          successOutcome: state.successOutcome,
          failureOutcome: state.failureOutcome,
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.7,
          num_predict: 150,
        },
      });

      return response.response.trim();
    } catch (error) {
      throw new Error(
        `Failed to narrate saving throw: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Narrate a scene/room description
   *
   * Generates an immersive description of a room or location,
   * including atmosphere, items, NPCs, and environmental details.
   */
  async narrateScene(context: RoomContext): Promise<string> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: 'room-description',
        variables: {
          type: context.type,
          name: context.name,
          atmosphere: context.atmosphere ?? 'neutral',
          time: context.time ?? 'unknown',
          items: context.items?.join(', '),
          exits: context.exits?.join(', '),
          npcs: context.npcs?.join(', '),
          hazards: context.hazards?.join(', '),
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.7,
          num_predict: 200,
        },
      });

      return response.response.trim();
    } catch (error) {
      throw new Error(
        `Failed to narrate scene: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Narrate a critical hit
   *
   * Generates a dramatic, memorable description of a critical hit -
   * the most exciting moment in combat.
   */
  async narrateCriticalHit(attacker: string, target: string): Promise<string> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: 'combat-critical',
        variables: {
          attacker,
          weapon: 'attack',
          target,
          criticalDamage: 'maximum damage',
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.9,
          num_predict: 200,
        },
      });

      return response.response.trim();
    } catch (error) {
      throw new Error(
        `Failed to narrate critical hit: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Narrate a critical miss (fumble)
   *
   * Generates a dramatic description of a critical miss -
   * when an attack goes terribly wrong.
   */
  async narrateCriticalMiss(attacker: string): Promise<string> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: 'combat-miss',
        variables: {
          attacker,
          attackType: 'attack',
          target: 'intended target',
          missReason: 'critical fumble',
          nearMiss: 'disastrous failure',
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.9,
          num_predict: 150,
        },
      });

      return response.response.trim();
    } catch (error) {
      throw new Error(
        `Failed to narrate critical miss: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get the appropriate combat template based on action type
   */
  private getCombatTemplate(action: CombatNarration['action']): string {
    switch (action) {
      case 'attack':
        return 'combat-attack';
      case 'damage':
        return 'combat-damage';
      case 'miss':
        return 'combat-miss';
      case 'critical':
        return 'combat-critical';
      case 'death':
        return 'combat-damage';
      case 'spell':
        return 'combat-attack';
      default:
        return 'combat-attack';
    }
  }

  /**
   * Get the default ability for a skill
   */
  private getDefaultAbility(skill: string): string {
    const skillAbilities: Record<string, string> = {
      Acrobatics: 'Dexterity',
      'Animal Handling': 'Wisdom',
      Arcana: 'Intelligence',
      Athletics: 'Strength',
      Deception: 'Charisma',
      History: 'Intelligence',
      Insight: 'Wisdom',
      Intimidation: 'Charisma',
      Investigation: 'Intelligence',
      Medicine: 'Wisdom',
      Nature: 'Intelligence',
      Perception: 'Wisdom',
      Performance: 'Charisma',
      Persuasion: 'Charisma',
      Religion: 'Intelligence',
      'Sleight of Hand': 'Dexterity',
      Stealth: 'Dexterity',
      Survival: 'Wisdom',
    };
    return skillAbilities[skill] ?? 'Unknown';
  }
}

export default DMNarrator;