/**
 * QuestGenerator - AI-powered quest generation for D&D adventures
 *
 * Generates quest hooks, objectives, and rewards using Ollama.
 * Supports multiple quest types including fetch, kill, escort, explore, rescue, defend, and deliver.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder, BuiltPrompt } from '../client/PromptBuilder';
import {
  QUEST_GENERATION_TEMPLATE,
  QUEST_OBJECTIVE_TEMPLATE,
  QUEST_REWARD_TEMPLATE,
  QUEST_HOOK_TEMPLATE,
} from '../prompts/templates/quest';

/**
 * Supported quest types
 */
export type QuestType = 'fetch' | 'kill' | 'escort' | 'explore' | 'rescue' | 'defend' | 'deliver';

/**
 * Quest theme options
 */
export type QuestTheme = 'heroic' | 'dark' | 'mysterious' | 'political';

/**
 * Context for quest generation
 */
export interface QuestContext {
  /** Type of quest to generate */
  type: QuestType;
  /** Character/party level for scaling */
  level: number;
  /** Location where quest takes place */
  location?: string;
  /** NPCs involved in the quest */
  npcs?: string[];
  /** Items involved in the quest */
  items?: string[];
  /** Thematic tone of the quest */
  theme?: QuestTheme;
}

/**
 * A single quest objective
 */
export interface QuestObjective {
  /** Description of the objective */
  description: string;
  /** Whether the objective is completed */
  completed: boolean;
  /** Whether this objective is optional */
  optional?: boolean;
}

/**
 * Reputation change with a faction
 */
export interface ReputationChange {
  /** Faction name */
  faction: string;
  /** Reputation change amount (positive or negative) */
  change: number;
}

/**
 * Quest reward structure
 */
export interface QuestReward {
  /** Experience points reward */
  xp: number;
  /** Gold reward */
  gold: number;
  /** Item rewards */
  items?: string[];
  /** Reputation changes */
  reputation?: ReputationChange;
}

/**
 * Complete quest data structure
 */
export interface QuestData {
  /** Unique quest identifier */
  id: string;
  /** Quest title */
  title: string;
  /** Quest description */
  description: string;
  /** List of objectives */
  objectives: QuestObjective[];
  /** Quest rewards */
  rewards: QuestReward;
  /** Quest giver NPC name */
  giver?: string;
  /** Quest deadline or time limit */
  deadline?: string;
}

/**
 * Difficulty rating for quests
 */
export type Difficulty = 'easy' | 'medium' | 'hard' | 'deadly';

/**
 * Quest hook generation options
 */
export interface QuestHookOptions {
  /** How the quest is introduced */
  hookMethod: 'desperate plea' | 'poster/bulletin' | 'mysterious contact' | 'overheard rumor' | 'direct request';
  /** Location where the hook occurs */
  location?: string;
  /** Urgency level of the hook */
  urgency?: 'low' | 'medium' | 'high';
}

/**
 * Internal response structure for parsed AI output
 */
interface ParsedQuestResponse {
  title: string;
  description: string;
  giver?: string;
  objectives: QuestObjective[];
  rewards: QuestReward;
  deadline?: string;
}

/**
 * QuestGenerator - Generates quests using AI
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([QUEST_GENERATION_TEMPLATE]);
 * const generator = new QuestGenerator(client, builder);
 *
 * const quest = await generator.generate({
 *   type: 'explore',
 *   level: 5,
 *   location: 'ancient forest',
 *   theme: 'mysterious'
 * });
 * ```
 */
export class QuestGenerator {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;

  /**
   * Create a new QuestGenerator
   *
   * @param client - OllamaClient instance for AI generation
   * @param builder - PromptBuilder instance for template construction
   * @param model - Model name to use for generation (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;

    // Ensure required templates are registered
    if (!builder.hasTemplate('quest-generation')) {
      builder.addTemplate(QUEST_GENERATION_TEMPLATE);
    }
    if (!builder.hasTemplate('quest-objective')) {
      builder.addTemplate(QUEST_OBJECTIVE_TEMPLATE);
    }
    if (!builder.hasTemplate('quest-reward')) {
      builder.addTemplate(QUEST_REWARD_TEMPLATE);
    }
    if (!builder.hasTemplate('quest-hook')) {
      builder.addTemplate(QUEST_HOOK_TEMPLATE);
    }
  }

  /**
   * Generate a complete quest with all components
   *
   * @param context - Quest generation context
   * @returns Complete quest data
   */
  async generate(context: QuestContext): Promise<QuestData> {
    const id = this.generateId(context);

    // Build the prompt for quest generation
    const { system, prompt } = this.builder.build({
      templateId: 'quest-generation',
      variables: {
        questType: context.type,
        levelRange: this.getLevelRange(context.level),
        setting: context.location || 'fantasy world',
        faction: context.npcs?.[0],
        themes: context.theme,
      },
    });

    // Generate quest content
    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.8,
        top_p: 0.9,
      },
    });

    // Parse the AI response into structured data
    const parsed = this.parseQuestResponse(response.response);

    // Generate objectives if not present
    const objectives = parsed.objectives.length > 0
      ? parsed.objectives
      : await this.generateObjectives(context);

    // Generate rewards
    const rewards = await this.generateRewards(context.level, context.type);

    return {
      id,
      title: parsed.title || `${context.type.charAt(0).toUpperCase() + context.type.slice(1)} Quest`,
      description: parsed.description || `A ${context.type} quest for level ${context.level} adventurers.`,
      objectives,
      rewards,
      giver: parsed.giver || context.npcs?.[0],
      deadline: parsed.deadline,
    };
  }

  /**
   * Generate a quest hook - the introduction moment for players
   *
   * @param context - Quest generation context
   * @param options - Hook generation options
   * @returns Quest hook string
   */
  async generateHook(context: QuestContext, options?: QuestHookOptions): Promise<string> {
    const hookOptions = options || {
      hookMethod: 'direct request' as const,
      location: context.location,
      urgency: 'medium' as const,
    };

    const questName = `${context.type.charAt(0).toUpperCase() + context.type.slice(1)} Quest`;

    const { system, prompt } = this.builder.build({
      templateId: 'quest-hook',
      variables: {
        questName,
        questType: context.type,
        hookMethod: hookOptions.hookMethod,
        location: hookOptions.location || context.location || 'tavern',
        urgency: hookOptions.urgency,
      },
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.9,
        top_p: 0.95,
      },
    });

    return response.response.trim();
  }

  /**
   * Generate quest objectives
   *
   * @param context - Quest generation context
   * @returns Array of quest objectives
   */
  async generateObjectives(context: QuestContext): Promise<QuestObjective[]> {
    const questName = `${context.type.charAt(0).toUpperCase() + context.type.slice(1)} Quest`;

    const { system, prompt } = this.builder.build({
      templateId: 'quest-objective',
      variables: {
        questName,
        questType: context.type,
        objectiveNumber: 1,
        previousCompleted: 'none',
        location: context.location,
        context: context.theme ? `Theme: ${context.theme}` : undefined,
      },
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.7,
        top_p: 0.9,
      },
    });

    return this.parseObjectives(response.response);
  }

  /**
   * Generate quest rewards based on level and type
   *
   * @param level - Character/party level
   * @param type - Quest type
   * @returns Quest reward structure
   */
  async generateRewards(level: number, type: string): Promise<QuestReward> {
    const difficulty = this.getDifficulty(level);

    const { system, prompt } = this.builder.build({
      templateId: 'quest-reward',
      variables: {
        questName: `${type.charAt(0).toUpperCase() + type.slice(1)} Quest`,
        questType: type,
        level,
        difficulty,
      },
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.6,
        top_p: 0.85,
      },
    });

    return this.parseRewards(response.response, level);
  }

  /**
   * Generate a unique quest ID
   */
  private generateId(context: QuestContext): string {
    const timestamp = Date.now().toString(36);
    const typePart = context.type.substring(0, 4);
    const randomPart = Math.random().toString(36).substring(2, 6);
    return `quest_${typePart}_${timestamp}_${randomPart}`;
  }

  /**
   * Get level range string for a given level
   */
  private getLevelRange(level: number): string {
    const min = Math.max(1, level - 2);
    const max = level + 2;
    return `${min}-${max}`;
  }

  /**
   * Determine difficulty based on level
   */
  private getDifficulty(level: number): Difficulty {
    if (level <= 4) return 'easy';
    if (level <= 10) return 'medium';
    if (level <= 16) return 'hard';
    return 'deadly';
  }

  /**
   * Parse AI response into structured quest data
   */
  private parseQuestResponse(response: string): ParsedQuestResponse {
    const lines = response.split('\n').filter((line) => line.trim());
    const result: ParsedQuestResponse = {
      title: '',
      description: '',
      objectives: [],
      rewards: { xp: 0, gold: 0 },
    };

    let currentSection = '';
    let descriptionLines: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();

      // Extract title
      if (trimmedLine.startsWith('**') && trimmedLine.includes('Quest:')) {
        const match = trimmedLine.match(/\*\*Quest:\s*(.+?)\*\*/);
        if (match) {
          result.title = match[1].trim();
        }
        continue;
      }

      // Extract title (alternate format)
      if (trimmedLine.startsWith('#') && !trimmedLine.startsWith('##')) {
        result.title = trimmedLine.replace(/^#+\s*/, '').trim();
        continue;
      }

      // Detect sections
      if (trimmedLine.startsWith('**Description:**')) {
        currentSection = 'description';
        const desc = trimmedLine.replace('**Description:**', '').trim();
        if (desc) descriptionLines.push(desc);
        continue;
      }

      if (trimmedLine.startsWith('**Quest Giver:**')) {
        currentSection = 'giver';
        result.giver = trimmedLine.replace('**Quest Giver:**', '').trim();
        continue;
      }

      if (trimmedLine.startsWith('**Objective')) {
        currentSection = 'objectives';
        const obj = trimmedLine.replace(/\*\*Objective \d+:\*\*/, '').trim();
        if (obj) {
          result.objectives.push({ description: obj, completed: false });
        }
        continue;
      }

      if (trimmedLine.startsWith('**Rewards:**') || trimmedLine.startsWith('**Reward:**')) {
        currentSection = 'rewards';
        continue;
      }

      if (trimmedLine.startsWith('**Deadline:**')) {
        currentSection = 'deadline';
        result.deadline = trimmedLine.replace('**Deadline:**', '').trim();
        continue;
      }

      // Collect content based on current section
      if (currentSection === 'description' && trimmedLine && !trimmedLine.startsWith('**')) {
        descriptionLines.push(trimmedLine);
      }

      if (currentSection === 'objectives' && trimmedLine.startsWith('-')) {
        result.objectives.push({
          description: trimmedLine.replace(/^-\s*/, ''),
          completed: false,
        });
      }
    }

    result.description = descriptionLines.join(' ');

    // If no objectives were found in the response, generate default ones based on type
    if (result.objectives.length === 0) {
      result.objectives = this.getDefaultObjectives(response);
    }

    return result;
  }

  /**
   * Extract objectives from AI response
   */
  private parseObjectives(response: string): QuestObjective[] {
    const objectives: QuestObjective[] = [];
    const lines = response.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();

      // Match "**Objective N:** Description" format
      const mainMatch = trimmed.match(/\*\*Objective\s+\d+:\*\*\s*(.+)/);
      if (mainMatch) {
        objectives.push({
          description: mainMatch[1].trim(),
          completed: false,
        });
        continue;
      }

      // Match "- Description" format for sub-objectives
      if (trimmed.startsWith('-') && objectives.length > 0) {
        const subObjective = trimmed.replace(/^-\s*/, '');
        // Mark as optional if it's a choice
        const optional = subObjective.toLowerCase().includes('choice:');
        objectives.push({
          description: subObjective,
          completed: false,
          optional,
        });
      }
    }

    // If no objectives found, return default ones
    if (objectives.length === 0) {
      return this.getDefaultObjectives(response);
    }

    return objectives;
  }

  /**
   * Parse rewards from AI response
   */
  private parseRewards(response: string, level: number): QuestReward {
    const reward: QuestReward = {
      xp: this.calculateDefaultXP(level),
      gold: this.calculateDefaultGold(level),
    };

    const lines = response.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();

      // Extract gold
      const goldMatch = trimmed.match(/\*\*Gold:\*\*\s*(\d+)/i);
      if (goldMatch) {
        reward.gold = parseInt(goldMatch[1], 10);
      }

      // Extract XP
      const xpMatch = trimmed.match(/\*\*XP:\*\*\s*(\d+)/i) || trimmed.match(/(\d+)\s*XP/i);
      if (xpMatch) {
        reward.xp = parseInt(xpMatch[1], 10);
      }

      // Extract items
      if (trimmed.includes('Magic Items:') || trimmed.includes('Items:')) {
        reward.items = [];
      }

      if (reward.items && trimmed.startsWith('-') && (trimmed.includes('Magic Items:') === false)) {
        const item = trimmed.replace(/^-\s*/, '').replace(/\*.*/g, '').trim();
        if (item) {
          reward.items.push(item);
        }
      }

      // Extract reputation
      const repMatch = trimmed.match(/\*\*Reputation:\*\*\s*(.+)/i);
      if (repMatch) {
        reward.reputation = {
          faction: repMatch[1].trim(),
          change: 10,
        };
      }
    }

    return reward;
  }

  /**
   * Get default objectives from response text
   */
  private getDefaultObjectives(response: string): QuestObjective[] {
    // Try to extract any numbered or bulleted items as objectives
    const objectives: QuestObjective[] = [];
    const lines = response.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();
      const match = trimmed.match(/^(\d+\.|\-)\s*(.+)/);
      if (match && match[2].length > 10) {
        objectives.push({
          description: match[2].trim(),
          completed: false,
        });
      }
    }

    return objectives;
  }

  /**
   * Calculate default XP based on level
   */
  private calculateDefaultXP(level: number): number {
    // D&D 5e inspired XP scaling
    const baseXP = [100, 200, 300, 400, 500, 600, 800, 1000, 1200, 1500];
    const tier = Math.min(Math.floor((level - 1) / 2), baseXP.length - 1);
    return baseXP[tier] * level;
  }

  /**
   * Calculate default gold based on level
   */
  private calculateDefaultGold(level: number): number {
    // Scale gold with level
    return Math.floor(50 * Math.pow(1.5, level - 1));
  }
}

export default QuestGenerator;