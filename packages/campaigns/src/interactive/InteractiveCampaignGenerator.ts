/**
 * InteractiveCampaignGenerator - Hybrid campaign generation
 *
 * Generates campaigns with:
 * 1. Pre-generated structure (world, regions, quest framework) - upfront
 * 2. Extension hooks for runtime LLM fill-in based on story progression
 *
 * User preferences:
 * - Runtime Model: glm-5:cloud (best quality for story)
 * - Triggers: Quest Progress + Player Choices + Time Events
 * - Content Types: New Rooms, Extend Descriptions, Persistent NPCs, Dynamic Items
 * - Gap Filling: Full Pre-generation (fill everything upfront)
 */

import { AIService } from '@mudnd/ai-service';
import {
  Campaign,
  CampaignTone,
  CampaignTheme,
  WorldTemplate,
  QuestLine,
  CampaignNPC,
  CampaignLocation,
  createCampaign,
} from '../built-in/Campaign';
import { CampaignGenerator, CampaignGenerationOptions, CampaignGenerationResult } from '../generator/CampaignGenerator';
import {
  InteractiveGenerationOptions,
  DEFAULT_INTERACTIVE_OPTIONS,
  ExtensionHook,
  ExtensionCondition,
  ExtensibleRoom,
  ContentGap,
  GapAnalysis,
} from './types';
import { RuntimeFillGenerator } from './RuntimeFillGenerator';
import { StoryContextProvider } from './StoryContextProvider';

/**
 * Extended campaign with extension capabilities
 */
export interface InteractiveCampaign extends Campaign {
  /** Rooms that can be extended at runtime */
  extensibleRooms: Map<string, ExtensibleRoom>;

  /** Extension hooks for runtime generation */
  extensionHooks: ExtensionHook[];

  /** Gap analysis results */
  gapAnalysis?: GapAnalysis;

  /** Story context provider */
  storyContext: StoryContextProvider;

  /** Runtime fill generator */
  runtimeGenerator: RuntimeFillGenerator;
}

/**
 * Options for interactive campaign generation
 */
export interface InteractiveCampaignOptions extends CampaignGenerationOptions {
  /** Interactive generation options */
  interactive?: Partial<InteractiveGenerationOptions>;
}

/**
 * Result of interactive campaign generation
 */
export interface InteractiveGenerationResult extends CampaignGenerationResult {
  /** Gap analysis performed */
  gapAnalysis: GapAnalysis;

  /** Extension hooks created */
  extensionHooks: ExtensionHook[];

  /** Pre-generation duration */
  preGenerationDuration: number;

  /** Content gaps filled */
  gapsFilled: number;
}

/**
 * InteractiveCampaignGenerator - Hybrid campaign generation
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const generator = new InteractiveCampaignGenerator(aiService);
 *
 * // Generate campaign with extension hooks
 * const result = await generator.generate({
 *   description: 'A dark fantasy campaign',
 *   tone: 'dark',
 *   theme: 'fantasy',
 *   setting: 'A cursed kingdom',
 *   interactive: {
 *     preGenerateAll: true,
 *     enableRuntimeExtensions: true,
 *     model: 'glm-5:cloud',
 *   }
 * });
 *
 * // Use during gameplay
 * const campaign = result.campaign;
 * await campaign.runtimeGenerator.processTrigger(
 *   { type: 'objective-completed', targetId: 'quest-1-obj-1' },
 *   campaign.storyContext.getContext(),
 *   campaign.extensionHooks
 * );
 * ```
 */
export class InteractiveCampaignGenerator {
  private baseGenerator: CampaignGenerator;
  private aiService: AIService;
  private defaultInteractiveOptions: InteractiveGenerationOptions;

  constructor(aiService: AIService) {
    this.aiService = aiService;
    this.baseGenerator = new CampaignGenerator(aiService);
    this.defaultInteractiveOptions = { ...DEFAULT_INTERACTIVE_OPTIONS };
  }

  /**
   * Generate an interactive campaign with extension hooks
   */
  async generate(
    description: string,
    options: InteractiveCampaignOptions
  ): Promise<InteractiveGenerationResult> {
    const startTime = Date.now();
    const interactiveOpts: InteractiveGenerationOptions = {
      ...this.defaultInteractiveOptions,
      ...options.interactive,
    };

    // Step 1: Generate base campaign structure using existing generator
    const baseResult = await this.baseGenerator.generateFromPrompt(description, {
      name: options.name,
      tone: options.tone,
      theme: options.theme,
      setting: options.setting,
      minLevel: options.minLevel,
      maxLevel: options.maxLevel,
      estimatedPlayTime: options.estimatedPlayTime,
      customPrompts: options.customPrompts,
    });

    const preGenerationDuration = Date.now() - startTime;

    // Step 2: Analyze content gaps
    const gapAnalysis = await this.analyzeGaps(baseResult.campaign, interactiveOpts);

    // Step 3: Fill gaps if preGenerateAll is true
    let gapsFilled = 0;
    if (interactiveOpts.preGenerateAll) {
      gapsFilled = await this.fillGaps(baseResult.campaign, gapAnalysis, interactiveOpts);
    }

    // Step 4: Create extension hooks for runtime generation
    const extensionHooks = this.createExtensionHooks(baseResult.campaign, interactiveOpts);

    // Step 5: Convert locations to extensible rooms
    const extensibleRooms = this.createExtensibleRooms(baseResult.campaign, extensionHooks);

    // Step 6: Create story context provider and runtime generator
    const storyContext = new StoryContextProvider({
      initialPlayerLevel: options.minLevel ?? 1,
    });

    const runtimeGenerator = new RuntimeFillGenerator(this.aiService, {
      model: interactiveOpts.model,
      skipValidation: false,
      maxRetries: interactiveOpts.maxRetries,
    });

    // Step 7: Build interactive campaign
    const interactiveCampaign: InteractiveCampaign = {
      ...baseResult.campaign,
      extensibleRooms,
      extensionHooks,
      gapAnalysis,
      storyContext,
      runtimeGenerator,
    };

    const totalDuration = Date.now() - startTime;

    return {
      campaign: interactiveCampaign,
      generationLog: [
        ...baseResult.generationLog,
        {
          step: 'interactive-setup',
          input: `Analyzing gaps and creating ${extensionHooks.length} extension hooks`,
          output: `Created ${extensibleRooms.size} extensible rooms, ${gapsFilled} gaps filled`,
          duration: totalDuration - preGenerationDuration,
        },
      ],
      gapAnalysis,
      extensionHooks,
      preGenerationDuration,
      gapsFilled,
    };
  }

  /**
   * Analyze campaign for content gaps
   */
  private async analyzeGaps(
    campaign: Campaign,
    options: InteractiveGenerationOptions
  ): Promise<GapAnalysis> {
    const gaps: ContentGap[] = [];

    // Check for missing room descriptions
    for (const [id, location] of campaign.locations) {
      if (!location.description || location.description.length < 50) {
        gaps.push({
          type: 'room-description',
          location: id,
          priority: 'high',
          prompt: `Generate detailed description for ${location.name} (${location.type})`,
          context: `Setting: ${campaign.setting}, Theme: ${campaign.theme}`,
          filled: false,
        });
      }
    }

    // Check for NPCs without dialogue
    for (const [id, npc] of campaign.npcs) {
      if (!npc.dialogue.greeting || npc.dialogue.nodes.length === 0) {
        gaps.push({
          type: 'npc-dialogue',
          location: npc.location,
          priority: 'medium',
          prompt: `Generate dialogue tree for ${npc.name} (${npc.role})`,
          context: `Location: ${npc.location}, Race: ${npc.race}`,
          filled: false,
        });
      }
    }

    // Check for quests with incomplete objectives
    const allQuests = [campaign.mainQuest, ...campaign.sideQuests];
    for (const quest of allQuests) {
      for (const chapter of quest.chapters) {
        for (const objective of chapter.objectives) {
          if (!objective.description || objective.description.length < 10) {
            gaps.push({
              type: 'quest-objective',
              location: quest.id,
              priority: 'medium',
              prompt: `Generate objective description for ${objective.id}`,
              context: `Quest: ${quest.name}, Type: ${objective.type}`,
              filled: false,
            });
          }
        }
      }
    }

    return {
      totalGaps: gaps.length,
      criticalGaps: gaps.filter((g) => g.priority === 'critical').length,
      gapsByType: new Map(
        ['room-description', 'npc-dialogue', 'quest-objective', 'encounter'].map((type) => [
          type,
          gaps.filter((g) => g.type === type).length,
        ])
      ),
      gaps,
    };
  }

  /**
   * Fill content gaps using AI
   */
  private async fillGaps(
    campaign: Campaign,
    analysis: GapAnalysis,
    options: InteractiveGenerationOptions
  ): Promise<number> {
    let filled = 0;

    // Sort gaps by priority
    const sortedGaps = [...analysis.gaps].sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    for (const gap of sortedGaps) {
      try {
        const filledContent = await this.fillGap(campaign, gap, options);
        if (filledContent) {
          gap.filled = true;
          gap.filledContent = filledContent;
          filled++;
        }
      } catch (error) {
        console.error(`Failed to fill gap at ${gap.location}:`, error);
        // Continue with other gaps
      }
    }

    return filled;
  }

  /**
   * Fill a single content gap
   */
  private async fillGap(
    campaign: Campaign,
    gap: ContentGap,
    options: InteractiveGenerationOptions
  ): Promise<string | null> {
    // Use AIService to generate content
    try {
      const prompt = `${gap.prompt}\n\nContext: ${gap.context}\n\nCampaign Setting: ${campaign.setting}\nCampaign Theme: ${campaign.theme}`;

      // This would use the AIService to generate the content
      // For now, we'll return a placeholder
      const response = await this.aiService.generateText(prompt, {
        model: options.model,
        temperature: 0.7,
      });

      // Apply the filled content based on gap type
      if (gap.type === 'room-description' && gap.location) {
        const location = campaign.locations.get(gap.location);
        if (location) {
          location.description = response;
        }
      } else if (gap.type === 'npc-dialogue' && gap.location) {
        const npc = campaign.npcs.get(gap.location);
        if (npc) {
          npc.dialogue.greeting = response.substring(0, 200);
        }
      }

      return response;
    } catch {
      return null;
    }
  }

  /**
   * Create extension hooks for runtime generation
   */
  private createExtensionHooks(
    campaign: Campaign,
    options: InteractiveGenerationOptions
  ): ExtensionHook[] {
    const hooks: ExtensionHook[] = [];

    // Create hooks for quest objective completions
    const allQuests = [campaign.mainQuest, ...campaign.sideQuests];
    let hookIndex = 0;

    for (const quest of allQuests) {
      for (const chapter of quest.chapters) {
        for (const objective of chapter.objectives) {
          if (options.enabledTriggers.includes('objective-completed')) {
            hooks.push({
              id: `hook-obj-${objective.id}`,
              trigger: {
                type: 'objective-completed',
                targetId: objective.id,
              },
              enabled: true,
              priority: 10,
              onTriggered: {
                type: 'narrate',
                useAI: true,
                model: options.model,
                promptTemplate: `Objective "{{objectiveId}}" completed! Narrate the story progression.
{{narrativeFlags}}
Player is at {{currentLocation}}.`,
              },
            });
            hookIndex++;
          }
        }
      }
    }

    // Create hooks for key story events (main quest milestones)
    if (campaign.mainQuest.chapters.length > 0 && options.enabledTriggers.includes('story-event')) {
      const lastChapter = campaign.mainQuest.chapters[campaign.mainQuest.chapters.length - 1];
      if (lastChapter.objectives.length > 0) {
        hooks.push({
          id: 'hook-story-climax',
          trigger: {
            type: 'objective-completed',
            targetId: lastChapter.objectives[lastChapter.objectives.length - 1].id,
          },
          enabled: true,
          priority: 20,
          onTriggered: {
            type: 'create-room',
            useAI: true,
            model: options.model,
            promptTemplate: `The climax of the campaign approaches! Generate a new dramatic location.
Story so far: {{narrativeFlags}}
Completed objectives: {{completedObjectives}}`,
          },
        });
      }
    }

    // Create hooks for unexplored locations
    if (options.enabledTriggers.includes('location-entered')) {
      for (const [locationId, location] of campaign.locations) {
        hooks.push({
          id: `hook-location-${locationId}`,
          trigger: {
            type: 'location-entered',
            targetId: locationId,
          },
          enabled: true,
          priority: 5,
          onTriggered: {
            type: 'extend-room',
            useAI: true,
            model: options.model,
            roomId: locationId,
            promptTemplate: `First time entering {{currentLocation}}. Generate atmospheric details.
Location type: ${location.type}
Nearby NPCs: ${location.npcs.join(', ') || 'None'}`,
          },
        });
      }
    }

    // Create hooks for time events (day/night cycle)
    if (options.enabledTriggers.includes('time-event')) {
      // Morning hook
      hooks.push({
        id: 'hook-time-morning',
        trigger: {
          type: 'time-event',
          value: 'morning',
        },
        enabled: true,
        priority: 3,
        onTriggered: {
          type: 'narrate',
          useAI: true,
          model: options.model,
          promptTemplate: `A new day begins. Day {{gameDay}}.
Recent events: {{completedObjectives}}
Set the morning atmosphere.`,
        },
      });

      // Night hook
      hooks.push({
        id: 'hook-time-night',
        trigger: {
          type: 'time-event',
          value: 'night',
        },
        enabled: true,
        priority: 3,
        onTriggered: {
          type: 'narrate',
          useAI: true,
          model: options.model,
          promptTemplate: `Night falls on day {{gameDay}}.
Current location: {{currentLocation}}
Create an atmospheric night description.`,
        },
      });
    }

    // Create hooks for player choices (dynamic)
    if (options.enabledTriggers.includes('player-choice')) {
      // This is a template hook that gets customized when a choice is made
      hooks.push({
        id: 'hook-choice-template',
        trigger: {
          type: 'player-choice',
        },
        enabled: true,
        priority: 15,
        onTriggered: {
          type: 'narrate',
          useAI: true,
          model: options.model,
          promptTemplate: `The player made a significant choice.
Decision: {{lastDecision}}
Outcome: {{lastOutcome}}
Narrate the consequences and set up future story beats.`,
        },
      });
    }

    return hooks;
  }

  /**
   * Convert campaign locations to extensible rooms
   */
  private createExtensibleRooms(
    campaign: Campaign,
    hooks: ExtensionHook[]
  ): Map<string, ExtensibleRoom> {
    const rooms = new Map<string, ExtensibleRoom>();

    for (const [id, location] of campaign.locations) {
      // Find hooks specific to this location
      const locationHooks = hooks.filter(
        (h) => h.trigger.targetId === id || h.trigger.type === 'location-entered'
      );

      rooms.set(id, {
        id,
        name: location.name,
        type: location.type,
        description: location.description,
        exits: [], // Would be populated from world template
        npcs: location.npcs,
        items: location.items,
        extensible: true,
        extensionHooks: locationHooks,
        generatedAt: new Date().toISOString(),
        generatedBy: 'ai',
      });
    }

    return rooms;
  }

  /**
   * Load an interactive campaign from saved data
   */
  loadFromJSON(data: object, aiService: AIService): InteractiveCampaign {
    // Parse the campaign data
    const campaign = createCampaign(data as Partial<Campaign>);

    // Create story context and runtime generator
    const storyContext = new StoryContextProvider();
    const runtimeGenerator = new RuntimeFillGenerator(aiService);

    // Extract extension hooks and extensible rooms if present
    const extensibleRooms = new Map<string, ExtensibleRoom>();
    const extensionHooks: ExtensionHook[] = [];

    // Would parse from data if saved
    // This is a simplified version

    return {
      ...campaign,
      extensibleRooms,
      extensionHooks,
      storyContext,
      runtimeGenerator,
    };
  }

  /**
   * Save an interactive campaign to JSON
   */
  saveToJSON(campaign: InteractiveCampaign): object {
    return {
      ...campaign,
      // Don't include runtime objects in serialization
      storyContext: campaign.storyContext.toJSON(),
      // Extension hooks are serialized
      extensionHooks: campaign.extensionHooks,
      extensibleRooms: Object.fromEntries(campaign.extensibleRooms),
    };
  }
}

export default InteractiveCampaignGenerator;