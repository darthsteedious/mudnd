/**
 * RoomGenerator - AI-powered room description generation
 *
 * Generates immersive room descriptions from context using the OllamaClient
 * and PromptBuilder with ROOM_DESCRIPTION_TEMPLATE.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { ROOM_DESCRIPTION_TEMPLATE } from '../prompts/templates/room';

/**
 * Room type enumeration for different room categories
 */
export type RoomType = 'tavern' | 'dungeon' | 'forest' | 'castle' | 'cave' | 'shop' | 'temple' | 'house';

/**
 * Atmosphere/mood options for room descriptions
 */
export type Atmosphere = 'peaceful' | 'tense' | 'dangerous' | 'mysterious' | 'haunted';

/**
 * Time of day options
 */
export type TimeOfDay = 'day' | 'night' | 'dawn' | 'dusk';

/**
 * Lighting conditions
 */
export type Lighting = 'bright' | 'dim' | 'dark';

/**
 * Context for generating room descriptions
 */
export interface RoomContext {
  /** Name of the room */
  name: string;
  /** Type of room (affects description style) */
  type: RoomType;
  /** Atmosphere/mood of the room */
  atmosphere?: Atmosphere;
  /** Time of day */
  time?: TimeOfDay;
  /** Items visible in the room */
  items?: string[];
  /** NPCs present in the room */
  npcs?: string[];
  /** Exits from the room */
  exits?: string[];
  /** Lighting conditions */
  lighting?: Lighting;
  /** Additional hazards or dangers */
  hazards?: string[];
}

/**
 * Result of room generation with context
 */
export interface RoomGenerationResult {
  /** Generated description */
  description: string;
  /** The context used for generation */
  context: RoomContext;
}

/**
 * Default fallback description when AI generation fails
 */
const DEFAULT_DESCRIPTION = 'You are in a dimly lit room. The air is still and quiet.';

/**
 * Fallback descriptions for different room types
 */
const FALLBACK_DESCRIPTIONS: Record<RoomType, string> = {
  tavern: 'You enter a rustic tavern. The smell of ale and wood smoke fills the air.',
  dungeon: 'Cold stone walls surround you. The flicker of torchlight casts long shadows.',
  forest: 'You stand in a forest clearing. Birds sing in the trees above.',
  castle: 'You are in a grand hall. Tapestries line the walls and echoes fill the space.',
  cave: 'The cave is dark and damp. Water drips from stalactites above.',
  shop: 'Shelves line the walls of this shop, filled with various goods and wares.',
  temple: 'You enter a sacred space. Candles flicker on an ancient altar.',
  house: 'You step into a modest dwelling. Simple furnishings fill the room.',
};

/**
 * RoomGenerator - Generates room descriptions from context
 *
 * Uses AI to create immersive, context-aware room descriptions with
 * sensory details, atmosphere, and light/dark variations.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([ROOM_DESCRIPTION_TEMPLATE]);
 * const generator = new RoomGenerator(client, builder);
 *
 * const description = await generator.generate({
 *   name: 'The Rusty Tankard',
 *   type: 'tavern',
 *   atmosphere: 'peaceful',
 *   time: 'evening',
 *   items: ['wooden tables', 'fireplace'],
 *   npcs: ['bartender', 'patrons'],
 *   exits: ['north to street', 'east to kitchen'],
 *   lighting: 'dim'
 * });
 * ```
 */
export class RoomGenerator {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;

  /**
   * Create a new RoomGenerator
   *
   * @param client - OllamaClient instance for AI calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;

    // Ensure the room template is registered
    if (!this.builder.hasTemplate(ROOM_DESCRIPTION_TEMPLATE.id)) {
      this.builder.addTemplate(ROOM_DESCRIPTION_TEMPLATE);
    }
  }

  /**
   * Generate a room description from context
   *
   * @param context - Room context including name, type, atmosphere, etc.
   * @returns Promise resolving to the generated description string
   */
  async generate(context: RoomContext): Promise<string> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: ROOM_DESCRIPTION_TEMPLATE.id,
        variables: {
          name: context.name,
          type: context.type,
          atmosphere: context.atmosphere ?? this.getDefaultAtmosphere(context.type),
          time: context.time ?? 'day',
          items: context.items,
          npcs: context.npcs,
          exits: context.exits,
          hazards: context.hazards,
          lighting: context.lighting,
        },
        includeExamples: true,
      });

      // Add lighting-specific instructions if specified
      const lightingInstruction = this.getLightingInstruction(context.lighting);
      const enhancedPrompt = lightingInstruction ? `${prompt}\n\n${lightingInstruction}` : prompt;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: enhancedPrompt },
        ],
        options: {
          temperature: 0.7, // Creative but not too random
        },
      });

      const description = response.message?.content?.trim();
      if (!description) {
        return this.getFallbackDescription(context);
      }

      return description;
    } catch (error) {
      // Handle errors gracefully with fallback description
      console.error('Room generation failed:', error instanceof Error ? error.message : 'Unknown error');
      return this.getFallbackDescription(context);
    }
  }

  /**
   * Generate a room description with full context returned
   *
   * @param context - Room context including name, type, atmosphere, etc.
   * @returns Promise resolving to description and context
   */
  async generateWithContext(context: RoomContext): Promise<RoomGenerationResult> {
    const description = await this.generate(context);
    return {
      description,
      context,
    };
  }

  /**
   * Generate multiple room descriptions in batch
   *
   * @param contexts - Array of room contexts
   * @returns Promise resolving to array of descriptions
   */
  async generateBatch(contexts: RoomContext[]): Promise<string[]> {
    return Promise.all(contexts.map((ctx) => this.generate(ctx)));
  }

  /**
   * Get default atmosphere based on room type
   */
  private getDefaultAtmosphere(type: RoomType): Atmosphere {
    const defaults: Record<RoomType, Atmosphere> = {
      tavern: 'peaceful',
      dungeon: 'dangerous',
      forest: 'peaceful',
      castle: 'mysterious',
      cave: 'mysterious',
      shop: 'peaceful',
      temple: 'peaceful',
      house: 'peaceful',
    };
    return defaults[type] ?? 'peaceful';
  }

  /**
   * Get lighting-specific instructions for the prompt
   */
  private getLightingInstruction(lighting?: Lighting): string | null {
    if (!lighting) return null;

    const instructions: Record<Lighting, string> = {
      bright: 'Describe the room in bright, well-lit conditions. Emphasize visibility and vibrant colors.',
      dim: 'Describe the room in dim lighting. Focus on shadows, partial visibility, and mysterious atmosphere.',
      dark: 'Describe the room in darkness. Focus on sounds, smells, touch, and what little can be seen in shadows.',
    };

    return instructions[lighting] ?? null;
  }

  /**
   * Get a fallback description when AI generation fails
   */
  private getFallbackDescription(context: RoomContext): string {
    // Use type-specific fallback if available
    const baseDescription = FALLBACK_DESCRIPTIONS[context.type] ?? DEFAULT_DESCRIPTION;

    // Enhance fallback with context details
    const parts: string[] = [baseDescription];

    if (context.items && context.items.length > 0) {
      parts.push(`You can see ${context.items.join(', ')}.`);
    }

    if (context.npcs && context.npcs.length > 0) {
      parts.push(`${context.npcs.join(' and ')} ${context.npcs.length === 1 ? 'is' : 'are'} present.`);
    }

    if (context.exits && context.exits.length > 0) {
      parts.push(`Exits lead ${context.exits.join(', ')}.`);
    }

    return parts.join(' ');
  }
}

export default RoomGenerator;