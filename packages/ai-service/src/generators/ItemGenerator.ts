/**
 * ItemGenerator - AI-powered item content generation
 *
 * Generates flavor text, descriptions, and magical properties for items
 * using LLM-based generation with template prompts.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder, BuiltPrompt } from '../client/PromptBuilder';
import {
  ITEM_FLAVOR_TEMPLATE,
  ITEM_DESCRIPTION_TEMPLATE,
  ITEM_MAGICAL_TEMPLATE,
} from '../prompts/templates/item';

/**
 * Item type classification
 */
export type ItemType = 'weapon' | 'armor' | 'potion' | 'scroll' | 'misc' | 'quest';

/**
 * Item rarity levels
 */
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'very-rare' | 'legendary';

/**
 * Context for generating item content
 */
export interface ItemContext {
  /** Item name */
  name: string;
  /** Type of item */
  type: ItemType;
  /** Rarity level */
  rarity: ItemRarity;
  /** Whether the item is magical */
  magical?: boolean;
  /** Item level (for scaling properties) */
  level?: number;
  /** Additional properties or features */
  properties?: string[];
  /** Origin or history of the item */
  origin?: string;
  /** Materials the item is made from */
  materials?: string[];
  /** Previous owner of the item */
  previousOwner?: string;
  /** Quality/condition of the item */
  quality?: string;
  /** Known magical properties (if identified) */
  knownProperties?: string[];
  /** Damage or wear on the item */
  damage?: string;
  /** Enchantment indicators */
  enchantments?: string[];
  /** Power level for magical items */
  powerLevel?: 'minor' | 'moderate' | 'major';
  /** Magical theme (element, school, etc.) */
  theme?: string;
  /** Creator of the item */
  creator?: string;
  /** Whether the item has a curse */
  curse?: boolean;
  /** Known base value */
  knownValue?: string;
  /** Market context */
  market?: string;
  /** Condition assessment */
  condition?: string;
}

/**
 * Result of generating full item data
 */
export interface ItemFlavorResult {
  /** Item name */
  name: string;
  /** Flavor text (short, evocative description) */
  flavor: string;
  /** Full description (detailed examination) */
  description: string;
  /** Magical properties (if applicable) */
  magicalProperties?: string[];
  /** Estimated value in gold pieces */
  value?: { gold: number };
}

/**
 * Configuration options for ItemGenerator
 */
export interface ItemGeneratorOptions {
  /** Model to use for generation */
  model?: string;
  /** Temperature for generation (0.0 - 2.0) */
  temperature?: number;
  /** Include examples in prompts (default: true) */
  includeExamples?: boolean;
}

/**
 * ItemGenerator - Generates item content using LLM
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const generator = new ItemGenerator(client);
 *
 * const flavor = await generator.generateFlavor({
 *   name: 'Blade of the Fallen King',
 *   type: 'weapon',
 *   rarity: 'rare',
 *   magical: true
 * });
 * ```
 */
export class ItemGenerator {
  private readonly client: OllamaClient;
  private readonly builder: PromptBuilder;
  private readonly model: string;
  private readonly temperature: number;
  private readonly includeExamples: boolean;

  constructor(client: OllamaClient, builder: PromptBuilder, options?: ItemGeneratorOptions) {
    this.client = client;
    this.builder = builder;
    this.model = options?.model ?? 'llama3.2';
    this.temperature = options?.temperature ?? 0.7;
    this.includeExamples = options?.includeExamples ?? true;

    // Register templates with the builder
    this.builder.addTemplate(ITEM_FLAVOR_TEMPLATE);
    this.builder.addTemplate(ITEM_DESCRIPTION_TEMPLATE);
    this.builder.addTemplate(ITEM_MAGICAL_TEMPLATE);
  }

  /**
   * Generate flavor text for an item
   *
   * Creates a short, evocative description that brings the item to life
   * through sensory details and historical context.
   */
  async generateFlavor(context: ItemContext): Promise<string> {
    const { system, prompt } = this.builder.build({
      templateId: 'item-flavor',
      variables: {
        name: context.name,
        type: context.type,
        rarity: context.rarity,
        origin: context.origin,
        materials: context.materials?.join(', '),
        previousOwner: context.previousOwner,
      },
      includeExamples: this.includeExamples,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: this.temperature,
      },
    });

    return response.response.trim();
  }

  /**
   * Generate a detailed description for an item
   *
   * Creates a comprehensive examination description that reveals
   * what thorough inspection would uncover.
   */
  async generateDescription(context: ItemContext): Promise<string> {
    const { system, prompt } = this.builder.build({
      templateId: 'item-description',
      variables: {
        name: context.name,
        type: context.type,
        quality: context.quality ?? 'good',
        identified: context.magical && context.knownProperties,
        knownProperties: context.knownProperties?.join(', '),
        damage: context.damage,
        enchantments: context.enchantments?.join(', '),
      },
      includeExamples: this.includeExamples,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: this.temperature,
      },
    });

    return response.response.trim();
  }

  /**
   * Generate magical properties for an item
   *
   * Creates detailed magical properties including activation,
   * effects, manifestations, and limitations.
   */
  async generateMagicalProperties(context: ItemContext): Promise<string[]> {
    if (!context.magical) {
      return [];
    }

    const { system, prompt } = this.builder.build({
      templateId: 'item-magical',
      variables: {
        name: context.name,
        type: context.type,
        rarity: context.rarity,
        powerLevel: context.powerLevel ?? this.getDefaultPowerLevel(context.rarity),
        theme: context.theme,
        creator: context.creator,
        curse: context.curse,
      },
      includeExamples: this.includeExamples,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: this.temperature,
      },
    });

    // Parse the response into structured properties
    const properties = this.parseMagicalProperties(response.response);
    return properties;
  }

  /**
   * Generate complete item data including all aspects
   *
   * Creates flavor text, description, magical properties (if applicable),
   * and estimated value for a complete item representation.
   */
  async generateFullItem(context: ItemContext): Promise<ItemFlavorResult> {
    // Generate all components in parallel for efficiency
    const [flavor, description, magicalProperties] = await Promise.all([
      this.generateFlavor(context),
      this.generateDescription(context),
      context.magical ? this.generateMagicalProperties(context) : Promise.resolve([]),
    ]);

    // Estimate value based on rarity and type
    const value = this.estimateValue(context);

    return {
      name: context.name,
      flavor,
      description,
      magicalProperties: magicalProperties.length > 0 ? magicalProperties : undefined,
      value,
    };
  }

  /**
   * Get default power level based on rarity
   */
  private getDefaultPowerLevel(rarity: ItemRarity): 'minor' | 'moderate' | 'major' {
    switch (rarity) {
      case 'common':
      case 'uncommon':
        return 'minor';
      case 'rare':
        return 'moderate';
      case 'very-rare':
      case 'legendary':
        return 'major';
      default:
        return 'minor';
    }
  }

  /**
   * Parse magical properties from LLM response into structured array
   */
  private parseMagicalProperties(response: string): string[] {
    const properties: string[] = [];
    const lines = response.split('\n');
    let currentProperty = '';

    for (const line of lines) {
      const trimmedLine = line.trim();

      // Skip empty lines
      if (!trimmedLine) {
        if (currentProperty) {
          properties.push(currentProperty.trim());
          currentProperty = '';
        }
        continue;
      }

      // Check for property headers (bold text: **Property:**)
      const headerMatch = trimmedLine.match(/^\*\*([^*]+):\*\*(.*)/);
      if (headerMatch) {
        if (currentProperty) {
          properties.push(currentProperty.trim());
        }
        currentProperty = `${headerMatch[1]}: ${headerMatch[2].trim()}`;
        continue;
      }

      // Check for list items
      if (trimmedLine.startsWith('- ')) {
        if (currentProperty) {
          properties.push(currentProperty.trim());
        }
        currentProperty = trimmedLine.substring(2);
        continue;
      }

      // Append to current property
      if (currentProperty) {
        currentProperty += ' ' + trimmedLine;
      } else {
        currentProperty = trimmedLine;
      }
    }

    // Add the last property
    if (currentProperty) {
      properties.push(currentProperty.trim());
    }

    return properties.filter((p) => p.length > 0);
  }

  /**
   * Estimate item value based on rarity and type
   */
  private estimateValue(context: ItemContext): { gold: number } {
    // Base values by type
    const typeMultipliers: Record<ItemType, number> = {
      weapon: 1.5,
      armor: 1.3,
      potion: 0.5,
      scroll: 0.8,
      misc: 1.0,
      quest: 2.0,
    };

    // Base values by rarity
    const rarityBase: Record<ItemRarity, number> = {
      common: 10,
      uncommon: 100,
      rare: 1000,
      'very-rare': 10000,
      legendary: 100000,
    };

    const baseValue = rarityBase[context.rarity] ?? 10;
    const multiplier = typeMultipliers[context.type] ?? 1.0;
    const levelBonus = context.level ? Math.pow(1.1, context.level) : 1;

    // Add variance for magical items
    const magicalBonus = context.magical ? 2 : 1;

    const finalValue = Math.round(baseValue * multiplier * levelBonus * magicalBonus);

    return { gold: finalValue };
  }
}

export default ItemGenerator;