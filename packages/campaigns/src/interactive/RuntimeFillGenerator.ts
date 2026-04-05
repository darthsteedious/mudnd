/**
 * RuntimeFillGenerator - Generates content dynamically during gameplay
 *
 * This class handles the "fill-in" aspect of hybrid campaign generation:
 * - Responds to story events, quest progress, player choices
 * - Generates new rooms, extends descriptions, spawns NPCs/items
 * - Uses the best quality model (glm-5:cloud) for story narration
 */

import { AIService } from '@mudnd/ai-service';
import type { CampaignNPC, CampaignLocation } from '../built-in/Campaign';
import type {
  StoryContext,
  ExtensionHook,
  ExtensionAction,
  ExtensionCondition,
  RuntimeGenerationResult,
  ExtensibleRoom,
  ExitDefinition,
  RuntimeItem,
} from './types';

/**
 * Options for runtime fill generation
 */
export interface RuntimeFillOptions {
  /** Model to use for generation (defaults to glm-5:cloud for quality) */
  model?: 'glm-5:cloud' | 'qwen3.5:9b' | 'qwen3.5:27b';

  /** Skip validation pipeline */
  skipValidation?: boolean;

  /** Maximum retries on failure */
  maxRetries?: number;

  /** Temperature for generation (0.0-1.0) */
  temperature?: number;
}

/**
 * Prompt templates for different content types
 */
const PROMPT_TEMPLATES = {
  'create-room': (context: StoryContext, hook: ExtensionHook) => `
You are generating a new room for a D&D campaign.

STORY CONTEXT:
- Current Location: ${context.currentLocation}
- Player Level: ${context.playerLevel}
- Party Size: ${context.partySize}
- Completed Objectives: ${context.completedObjectives.join(', ') || 'None'}
- Active Quests: ${context.activeQuests.join(', ') || 'None'}
- Narrative Flags: ${Array.from(context.narrativeFlags.entries()).map(([k, v]) => `${k}=${v.value}`).join(', ') || 'None'}

TRIGGER: ${hook.trigger.type} ${hook.trigger.targetId ? `(${hook.trigger.targetId})` : ''}

Generate a new room that fits naturally into the story.
Return JSON format:
{
  "name": "Room Name",
  "type": "dungeon|wilderness|town|building|landmark",
  "description": "Atmospheric description (2-3 sentences)",
  "exits": [{"direction": "north", "description": "Exit description"}],
  "atmosphere": "mood lighting sounds smells",
  "items": ["item1", "item2"],
  "npcs": ["npc1"],
  "encounter_potential": "description of possible encounters"
}
`,

  'extend-room': (context: StoryContext, hook: ExtensionHook, roomId?: string) => `
You are extending the description of an existing room.

STORY CONTEXT:
- Current Location: ${context.currentLocation}
- Player Level: ${context.playerLevel}
- Recent Events: ${context.decisions.slice(-3).map(d => d.decision).join('; ') || 'None'}

ROOM: ${roomId || 'Unknown'}

Add narrative elements that reflect the story progression.
Return JSON format:
{
  "description_append": "Additional description text (1-2 sentences)",
  "new_exits": [{"direction": "south", "targetRoomId": "room-id"}],
  "new_items": [{"name": "Item", "description": "Description", "type": "misc"}],
  "atmosphere_changes": "Changes to mood/lighting/sounds"
}
`,

  'spawn-npc': (context: StoryContext, hook: ExtensionHook) => `
You are generating an NPC for a D&D campaign.

STORY CONTEXT:
- Location: ${context.currentLocation}
- Player Level: ${context.playerLevel}
- Party Size: ${context.partySize}
- NPCs Already Encountered: ${context.npcsEncountered.join(', ') || 'None'}
- Recent Story Events: ${Array.from(context.narrativeFlags.values()).slice(-5).map(f => `${f.key}=${f.value}`).join('; ') || 'None'}

Generate an NPC that fits naturally into the current situation.
Return JSON format:
{
  "name": "NPC Name",
  "race": "human|elf|dwarf|halfling|etc",
  "role": "quest-giver|merchant|ally|enemy|neutral",
  "description": "Physical description",
  "dialogue_greeting": "First thing they say",
  "dialogue_tree": [
    {
      "text": "What the NPC says",
      "responses": [{"text": "Player response", "nextNode": "node-id"}]
    }
  ],
  "quests": ["quest-id-if-quest-giver"],
  "schedule": {"morning": "Location", "afternoon": "Location"}
}
`,

  'drop-item': (context: StoryContext, hook: ExtensionHook) => `
You are generating an item for a D&D campaign.

STORY CONTEXT:
- Location: ${context.currentLocation}
- Player Level: ${context.playerLevel}
- Recent Events: ${context.decisions.slice(-2).map(d => d.outcome).join('; ') || 'None'}

Generate an appropriate item drop.
Return JSON format:
{
  "name": "Item Name",
  "description": "Item description",
  "type": "weapon|armor|potion|scroll|quest|misc",
  "rarity": "common|uncommon|rare|legendary",
  "quantity": 1,
  "properties": ["property1", "property2"],
  "flavor_text": "Lore or backstory"
}
`,

  'update-quest': (context: StoryContext, hook: ExtensionHook, questId?: string) => `
You are generating new objectives for an existing quest.

STORY CONTEXT:
- Active Quests: ${context.activeQuests.join(', ')}
- Completed Objectives: ${context.completedObjectives.join(', ')}
- Narrative State: ${Array.from(context.narrativeFlags.values()).map(f => f.key).join(', ') || 'None'}

QUEST: ${questId || 'Unknown'}

Generate objectives that continue the story naturally.
Return JSON format:
{
  "objectives": [
    {
      "id": "obj-new-1",
      "description": "Objective description",
      "type": "kill|fetch|explore|talk|defend|escort",
      "target": "Target name or location",
      "quantity": 1,
      "optional": false
    }
  ],
  "narrative_update": "How the quest story has progressed"
}
`,

  'narrate': (context: StoryContext, hook: ExtensionHook) => `
You are the Dungeon Master narrating a story event.

STORY CONTEXT:
- Location: ${context.currentLocation}
- Time: Day ${context.gameTime.day}, Hour ${context.gameTime.hour}
- Recent Decisions: ${context.decisions.slice(-3).map(d => `${d.decision} → ${d.outcome}`).join('; ') || 'None'}
- Flags: ${Array.from(context.narrativeFlags.entries()).map(([k, v]) => `${k}=${v.value}`).join(', ') || 'None'}

TRIGGER: ${hook.trigger.type}

Provide dramatic narration that:
1. Acknowledges the story event
2. Sets atmosphere
3. Hints at future possibilities

Keep it to 2-4 sentences, evocative but concise.
`,
};

/**
 * RuntimeFillGenerator - Handles live content generation during gameplay
 *
 * @example
 * ```typescript
 * const generator = new RuntimeFillGenerator(aiService);
 *
 * // Check for triggered hooks
 * const result = await generator.processTrigger(
 *   { type: 'objective-completed', targetId: 'quest-main-obj-1' },
 *   storyContext,
 *   hooks
 * );
 *
 * if (result.success) {
 *   // Apply generated content to game
 *   for (const action of result.content) {
 *     await applyAction(action);
 *   }
 * }
 * ```
 */
export class RuntimeFillGenerator {
  private aiService: AIService;
  private defaultOptions: RuntimeFillOptions;

  constructor(aiService: AIService, options?: RuntimeFillOptions) {
    this.aiService = aiService;
    this.defaultOptions = {
      model: 'glm-5:cloud',
      skipValidation: false,
      maxRetries: 3,
      temperature: 0.7,
      ...options,
    };
  }

  /**
   * Process a trigger event and generate content if hooks match
   *
   * @param condition - The trigger condition that occurred
   * @param context - Current story context
   * @param hooks - Available extension hooks
   * @param options - Generation options
   * @returns Generation result with content actions
   */
  async processTrigger(
    condition: ExtensionCondition,
    context: StoryContext,
    hooks: ExtensionHook[],
    options?: RuntimeFillOptions
  ): Promise<RuntimeGenerationResult> {
    const startTime = Date.now();
    const opts = { ...this.defaultOptions, ...options };

    // Find matching hooks
    const matchingHooks = this.findMatchingHooks(condition, hooks);

    if (matchingHooks.length === 0) {
      return {
        success: false,
        error: 'No matching hooks for this trigger',
        duration: Date.now() - startTime,
        model: opts.model || 'glm-5:cloud',
      };
    }

    // Sort by priority (highest first)
    matchingHooks.sort((a, b) => b.priority - a.priority);

    const generatedActions: ExtensionAction[] = [];
    let totalTokens = 0;

    // Process each matching hook
    for (const hook of matchingHooks) {
      if (!hook.enabled) continue;

      try {
        const action = await this.generateAction(hook, context, opts);
        if (action) {
          generatedActions.push(action);
          totalTokens += action.tokensUsed || 0;
        }
      } catch (error) {
        console.error(`Failed to generate action for hook ${hook.id}:`, error);
        // Continue with other hooks
      }
    }

    return {
      success: generatedActions.length > 0,
      content: generatedActions,
      duration: Date.now() - startTime,
      model: opts.model || 'glm-5:cloud',
      tokensUsed: totalTokens,
    };
  }

  /**
   * Generate content for a single extension hook
   */
  private async generateAction(
    hook: ExtensionHook,
    context: StoryContext,
    options: RuntimeFillOptions
  ): Promise<ExtensionAction | null> {
    const { type, useAI, promptTemplate, model } = hook.onTriggered;

    if (!useAI) {
      // Return static action if AI is not needed
      return hook.onTriggered;
    }

    // Get prompt template
    const templateFn = PROMPT_TEMPLATES[type];
    if (!templateFn) {
      console.error(`Unknown action type: ${type}`);
      return null;
    }

    // Build prompt
    const prompt = promptTemplate
      ? this.applyCustomTemplate(promptTemplate, context, hook)
      : templateFn(context, hook);

    // Call AI service
    try {
      const response = await this.aiService.generateText(prompt, {
        model: model || options.model || 'glm-5:cloud',
        temperature: options.temperature,
        skipValidation: options.skipValidation,
      });

      // Parse response into action
      const parsedAction = this.parseGeneratedContent(response, type);

      return {
        ...parsedAction,
        tokensUsed: response.length, // Approximate
      };
    } catch (error) {
      console.error('AI generation failed:', error);
      return null;
    }
  }

  /**
   * Find hooks that match a trigger condition
   */
  private findMatchingHooks(
    condition: ExtensionCondition,
    hooks: ExtensionHook[]
  ): ExtensionHook[] {
    return hooks.filter((hook) => {
      const trigger = hook.trigger;

      // Check type match
      if (trigger.type !== condition.type) return false;

      // Check target ID if specified
      if (trigger.targetId && trigger.targetId !== condition.targetId) return false;

      // Check value if specified
      if (trigger.value !== undefined) {
        if (condition.value !== trigger.value) return false;
      }

      return true;
    });
  }

  /**
   * Apply custom prompt template with variable substitution
   */
  private applyCustomTemplate(
    template: string,
    context: StoryContext,
    hook: ExtensionHook
  ): string {
    // Replace context variables
    let result = template
      .replace(/\{\{currentLocation\}\}/g, context.currentLocation)
      .replace(/\{\{playerLevel\}\}/g, String(context.playerLevel))
      .replace(/\{\{partySize\}\}/g, String(context.partySize))
      .replace(/\{\{gameDay\}\}/g, String(context.gameTime.day))
      .replace(/\{\{gameHour\}\}/g, String(context.gameTime.hour))
      .replace(/\{\{triggerType\}\}/g, hook.trigger.type)
      .replace(/\{\{triggerTarget\}\}/g, hook.trigger.targetId || '');

    // Replace narrative flags
    for (const [key, flag] of context.narrativeFlags) {
      result = result.replace(new RegExp(`\\{\\{flag:${key}\\}\\}`, 'g'), String(flag.value));
    }

    // Replace completed objectives
    result = result.replace(
      /\{\{completedObjectives\}\}/g,
      context.completedObjectives.join(', ') || 'None'
    );

    // Replace active quests
    result = result.replace(
      /\{\{activeQuests\}\}/g,
      context.activeQuests.join(', ') || 'None'
    );

    return result;
  }

  /**
   * Parse AI-generated content into an action
   */
  private parseGeneratedContent(response: string, type: ExtensionAction['type']): ExtensionAction {
    // Try to parse as JSON first
    try {
      const parsed = JSON.parse(response);

      switch (type) {
        case 'create-room':
          return {
            type: 'create-room',
            newRoom: {
              name: parsed.name,
              type: parsed.type,
              description: parsed.description,
              exits: parsed.exits || [],
              items: parsed.items || [],
              npcs: parsed.npcs || [],
            },
          };

        case 'extend-room':
          return {
            type: 'extend-room',
            descriptionAppend: parsed.description_append,
            newExits: parsed.new_exits,
          };

        case 'spawn-npc':
          return {
            type: 'spawn-npc',
            newNPC: {
              name: parsed.name,
              race: parsed.race,
              role: parsed.role,
              dialogue: {
                greeting: parsed.dialogue_greeting,
                nodes: parsed.dialogue_tree || [],
              },
              quests: parsed.quests || [],
            },
          };

        case 'drop-item':
          return {
            type: 'drop-item',
            newItem: {
              id: `item_${Date.now()}`,
              name: parsed.name,
              description: parsed.description,
              type: parsed.type,
              rarity: parsed.rarity,
              quantity: parsed.quantity || 1,
            },
          };

        case 'update-quest':
          return {
            type: 'update-quest',
            newObjectives: parsed.objectives,
          };

        case 'narrate':
          return {
            type: 'narrate',
            narration: response, // Use raw text for narration
          };

        default:
          return { type, narration: response };
      }
    } catch {
      // If JSON parsing fails, use as narration
      return {
        type: 'narrate',
        narration: response,
      };
    }
  }

  /**
   * Generate a new room dynamically
   */
  async generateRoom(
    context: StoryContext,
    options?: RuntimeFillOptions
  ): Promise<ExtensibleRoom | null> {
    const hook: ExtensionHook = {
      id: 'manual-room-gen',
      trigger: { type: 'location-entered' },
      enabled: true,
      priority: 1,
      onTriggered: {
        type: 'create-room',
        useAI: true,
      },
    };

    const result = await this.processTrigger(
      { type: 'location-entered' },
      context,
      [hook],
      options
    );

    if (result.success && result.content?.[0]?.newRoom) {
      return {
        ...result.content[0].newRoom,
        id: `room_${Date.now()}`,
        exits: result.content[0].newRoom.exits || [],
        extensible: true,
        extensionHooks: [],
        generatedAt: new Date().toISOString(),
        generatedBy: 'ai',
      } as ExtensibleRoom;
    }

    return null;
  }

  /**
   * Extend a room description at runtime
   */
  async extendRoomDescription(
    roomId: string,
    currentDescription: string,
    context: StoryContext,
    options?: RuntimeFillOptions
  ): Promise<string | null> {
    const hook: ExtensionHook = {
      id: 'manual-desc-ext',
      trigger: { type: 'story-event' },
      enabled: true,
      priority: 1,
      onTriggered: {
        type: 'extend-room',
        useAI: true,
      },
    };

    const result = await this.processTrigger(
      { type: 'story-event' },
      context,
      [hook],
      options
    );

    if (result.success && result.content?.[0]?.descriptionAppend) {
      return `${currentDescription}\n\n${result.content[0].descriptionAppend}`;
    }

    return null;
  }

  /**
   * Spawn an NPC dynamically
   */
  async spawnNPC(
    location: string,
    context: StoryContext,
    options?: RuntimeFillOptions
  ): Promise<CampaignNPC | null> {
    const hook: ExtensionHook = {
      id: 'manual-npc-spawn',
      trigger: { type: 'story-event' },
      enabled: true,
      priority: 1,
      onTriggered: {
        type: 'spawn-npc',
        useAI: true,
      },
    };

    const result = await this.processTrigger(
      { type: 'story-event' },
      { ...context, currentLocation: location },
      [hook],
      options
    );

    if (result.success && result.content?.[0]?.newNPC) {
      return {
        ...result.content[0].newNPC,
        id: `npc_${Date.now()}`,
        location,
        generatedAt: new Date().toISOString(),
        generatedBy: 'ai',
      } as CampaignNPC;
    }

    return null;
  }

  /**
   * Generate a narration for a story event
   */
  async narrateEvent(
    eventType: string,
    context: StoryContext,
    options?: RuntimeFillOptions
  ): Promise<string> {
    const hook: ExtensionHook = {
      id: 'manual-narrate',
      trigger: { type: 'story-event', value: eventType },
      enabled: true,
      priority: 1,
      onTriggered: {
        type: 'narrate',
        useAI: true,
      },
    };

    const result = await this.processTrigger(
      { type: 'story-event', value: eventType },
      context,
      [hook],
      options
    );

    return result.content?.[0]?.narration || '';
  }
}

export default RuntimeFillGenerator;