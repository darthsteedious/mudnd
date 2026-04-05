/**
 * AIService - Unified API for AI-powered content generation
 *
 * Combines all AI components (generators, agents, validators) into a single,
 * cohesive API with dependency injection support for testing and configuration.
 */

import { OllamaClient, OllamaClientOptions } from './client/OllamaClient';
import { ModelSelector, ModelSelectorOptions, TaskType } from './client/ModelSelector';
import { PromptBuilder } from './client/PromptBuilder';
import { ALL_TEMPLATES } from './prompts/templates';
import { RoomGenerator, RoomContext } from './generators/RoomGenerator';
import { NPCGenerator, NPCContext, NPCDialogueOptions } from './generators/NPCGenerator';
import { QuestGenerator, QuestContext, QuestData } from './generators/QuestGenerator';
import { ItemGenerator, ItemContext, ItemFlavorResult } from './generators/ItemGenerator';
import { DMNarrator, CombatNarration, SkillCheckNarration, SavingThrowNarration } from './agents/DMNarrator';
import { NPCActor, NPCActorOptions, NPCResponse } from './agents/NPCActor';
import { WorldBuilder, WorldContext, RegionData, LocationData, EncounterData } from './agents/WorldBuilder';
import { CoherenceAgent, CoherenceCheck, ValidationResult } from './validators/CoherenceAgent';
import { QualityAgent, QualityCheck, QualityResult } from './validators/QualityAgent';
import { RulesAgent, RulesCheck, RulesResult } from './validators/RulesAgent';

/**
 * Options for creating an AIService instance
 */
export interface AIServiceOptions {
  /** Ollama host URL (default: http://localhost:11434) */
  ollamaHost?: string;
  /** Model configuration by task type */
  modelConfig?: Record<string, { preferred: string; fallback?: string }>;
  /** Enable validation pipeline (default: true) */
  enableValidation?: boolean;
  /** Inject a pre-configured OllamaClient (for testing) */
  client?: OllamaClient;
}

/**
 * Options for generation operations
 */
export interface GenerationOptions {
  /** Skip validation even if enabled globally */
  skipValidation?: boolean;
  /** Number of retry attempts on failure (default: 1) */
  retries?: number;
  /** Specific model to use for this generation */
  model?: string;
}

/**
 * AIService - Unified API for all AI-powered content generation
 *
 * Provides a single entry point for:
 * - Content generation (rooms, NPCs, quests, items)
 * - AI agents (DM narration, NPC actor, world building)
 * - Validation (coherence, quality, rules)
 *
 * @example
 * ```typescript
 * // Create with default options
 * const ai = new AIService();
 *
 * // Create with custom options
 * const ai = new AIService({
 *   ollamaHost: 'http://localhost:11434',
 *   modelConfig: {
 *     'room-description': { preferred: 'qwen3.5:9b' },
 *     'npc-dialogue': { preferred: 'qwen3.5:27b' }
 *   },
 *   enableValidation: true
 * });
 *
 * // Generate content
 * const description = await ai.generateRoom({
 *   name: 'The Rusty Tankard',
 *   type: 'tavern'
 * });
 *
 * // Use with dependency injection for testing
 * const mockClient = new MockOllamaClient();
 * const ai = new AIService({ client: mockClient });
 * ```
 */
export class AIService {
  private client: OllamaClient;
  private modelSelector: ModelSelector;
  private promptBuilder: PromptBuilder;
  private roomGenerator: RoomGenerator;
  private npcGenerator: NPCGenerator;
  private questGenerator: QuestGenerator;
  private itemGenerator: ItemGenerator;
  private dmNarrator: DMNarrator;
  private npcActor: NPCActor;
  private worldBuilder: WorldBuilder;
  private coherenceAgent: CoherenceAgent;
  private qualityAgent: QualityAgent;
  private rulesAgent: RulesAgent;
  private enableValidation: boolean;

  /**
   * Create a new AIService instance
   *
   * @param options - Configuration options
   */
  constructor(options?: AIServiceOptions) {
    // Initialize client (use injected client or create new one)
    this.client = options?.client ?? new OllamaClient({
      host: options?.ollamaHost,
    });

    // Initialize validation flag
    this.enableValidation = options?.enableValidation ?? true;

    // Initialize model selector with custom config
    const selectorOptions: ModelSelectorOptions = {};
    if (options?.modelConfig) {
      const configEntries = Object.entries(options.modelConfig);
      const taskConfig: Partial<Record<TaskType, { preferred: string; fallback?: string }>> = {};
      for (const [task, config] of configEntries) {
        if (this.isValidTaskType(task)) {
          taskConfig[task as TaskType] = config;
        }
      }
      selectorOptions.config = taskConfig;
    }
    this.modelSelector = new ModelSelector(selectorOptions);

    // Initialize prompt builder with all templates
    this.promptBuilder = new PromptBuilder(ALL_TEMPLATES);

    // Initialize generators
    this.roomGenerator = new RoomGenerator(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('room-description')
    );

    this.npcGenerator = new NPCGenerator(
      this.client,
      this.promptBuilder
    );

    this.questGenerator = new QuestGenerator(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('quest-generation')
    );

    this.itemGenerator = new ItemGenerator(
      this.client,
      this.promptBuilder,
      { model: this.modelSelector.selectModel('item-flavor') }
    );

    // Initialize agents
    this.dmNarrator = new DMNarrator(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('combat-narration')
    );

    this.npcActor = new NPCActor(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('npc-dialogue')
    );

    this.worldBuilder = new WorldBuilder(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('world-building')
    );

    // Initialize validators
    this.coherenceAgent = new CoherenceAgent(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('validation')
    );

    this.qualityAgent = new QualityAgent(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('validation')
    );

    this.rulesAgent = new RulesAgent(
      this.client,
      this.promptBuilder,
      this.modelSelector.selectModel('validation')
    );
  }

  // ============================================
  // Generators
  // ============================================

  /**
   * Generate a room description
   *
   * @param context - Room context including name, type, atmosphere, etc.
   * @param options - Generation options
   * @returns Promise resolving to generated room description
   */
  async generateRoom(context: RoomContext, options?: GenerationOptions): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('room-description');
    const generator = new RoomGenerator(this.client, this.promptBuilder, model);

    const result = await this.withRetries(
      () => generator.generate(context),
      options?.retries
    );

    return result;
  }

  /**
   * Generate NPC dialogue response
   *
   * @param dialogueOptions - NPC dialogue options including context and player input
   * @param options - Generation options
   * @returns Promise resolving to generated dialogue
   */
  async generateNPCDialogue(dialogueOptions: NPCDialogueOptions, options?: GenerationOptions): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('npc-dialogue');
    return this.withRetries(
      () => this.npcGenerator.generateDialogue(dialogueOptions, model),
      options?.retries
    );
  }

  /**
   * Generate a quest
   *
   * @param context - Quest context including type, level, location, etc.
   * @param options - Generation options
   * @returns Promise resolving to quest data
   */
  async generateQuest(context: QuestContext, options?: GenerationOptions): Promise<QuestData> {
    const model = options?.model ?? this.modelSelector.selectModel('quest-generation');
    const generator = new QuestGenerator(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => generator.generate(context),
      options?.retries
    );
  }

  /**
   * Generate item flavor text
   *
   * @param context - Item context including name, type, rarity, etc.
   * @param options - Generation options
   * @returns Promise resolving to flavor text
   */
  async generateItemFlavor(context: ItemContext, options?: GenerationOptions): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('item-flavor');
    const generator = new ItemGenerator(this.client, this.promptBuilder, { model });

    return this.withRetries(
      () => generator.generateFlavor(context),
      options?.retries
    );
  }

  /**
   * Generate full item data
   *
   * @param context - Item context
   * @param options - Generation options
   * @returns Promise resolving to complete item data
   */
  async generateItem(context: ItemContext, options?: GenerationOptions): Promise<ItemFlavorResult> {
    const model = options?.model ?? this.modelSelector.selectModel('item-flavor');
    const generator = new ItemGenerator(this.client, this.promptBuilder, { model });

    return this.withRetries(
      () => generator.generateFullItem(context),
      options?.retries
    );
  }

  // ============================================
  // Agents
  // ============================================

  /**
   * Narrate a combat action
   *
   * @param state - Combat narration state
   * @param options - Generation options
   * @returns Promise resolving to combat narration
   */
  async narrateCombat(state: CombatNarration, options?: GenerationOptions): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('combat-narration');
    const narrator = new DMNarrator(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => narrator.narrateCombat(state),
      options?.retries
    );
  }

  /**
   * Narrate a skill check
   *
   * @param state - Skill check narration state
   * @param options - Generation options
   * @returns Promise resolving to skill check narration
   */
  async narrateSkillCheck(state: SkillCheckNarration, options?: GenerationOptions): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('combat-narration');
    const narrator = new DMNarrator(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => narrator.narrateSkillCheck(state),
      options?.retries
    );
  }

  /**
   * Narrate a saving throw
   *
   * @param state - Saving throw narration state
   * @param options - Generation options
   * @returns Promise resolving to saving throw narration
   */
  async narrateSavingThrow(state: SavingThrowNarration, options?: GenerationOptions): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('combat-narration');
    const narrator = new DMNarrator(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => narrator.narrateSavingThrow(state),
      options?.retries
    );
  }

  /**
   * Get NPC response to player input
   *
   * @param playerInput - What the player said/did
   * @param options - NPC actor options
   * @param genOptions - Generation options
   * @returns Promise resolving to NPC response
   */
  async respondAsNPC(
    playerInput: string,
    options: NPCActorOptions,
    genOptions?: GenerationOptions
  ): Promise<NPCResponse> {
    const model = genOptions?.model ?? this.modelSelector.selectModel('npc-dialogue');
    const actor = new NPCActor(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => actor.respond(playerInput, options),
      genOptions?.retries
    );
  }

  /**
   * Generate a world region
   *
   * @param context - World context including theme, regions, etc.
   * @param options - Generation options
   * @returns Promise resolving to region data
   */
  async generateRegion(context: WorldContext, options?: GenerationOptions): Promise<RegionData> {
    const model = options?.model ?? this.modelSelector.selectModel('world-building');
    const builder = new WorldBuilder(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => builder.generateRegion(context),
      options?.retries
    );
  }

  /**
   * Generate a location within a region
   *
   * @param regionName - Name of the region
   * @param type - Location type
   * @param context - World context
   * @param options - Generation options
   * @returns Promise resolving to location data
   */
  async generateLocation(
    regionName: string,
    type: 'town' | 'dungeon' | 'wilderness' | 'landmark' = 'town',
    context?: WorldContext,
    options?: GenerationOptions
  ): Promise<LocationData> {
    const model = options?.model ?? this.modelSelector.selectModel('world-building');
    const builder = new WorldBuilder(this.client, this.promptBuilder, model);

    // Generate region first if needed
    if (!builder.hasRegion(regionName) && context) {
      await builder.generateRegion(context);
    }

    return this.withRetries(
      () => builder.generateLocation(regionName, type),
      options?.retries
    );
  }

  /**
   * Generate an encounter
   *
   * @param level - Character/party level
   * @param terrain - Terrain type
   * @param context - World context
   * @param options - Generation options
   * @returns Promise resolving to encounter data
   */
  async generateEncounter(
    level: number,
    terrain: string,
    context?: WorldContext,
    options?: GenerationOptions
  ): Promise<EncounterData> {
    const model = options?.model ?? this.modelSelector.selectModel('world-building');
    const builder = new WorldBuilder(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => builder.generateEncounter(level, terrain, context),
      options?.retries
    );
  }

  // ============================================
  // Validators
  // ============================================

  /**
   * Validate content for coherence
   *
   * @param check - Coherence check input
   * @param options - Generation options
   * @returns Promise resolving to validation result
   */
  async validateCoherence(check: CoherenceCheck, options?: GenerationOptions): Promise<ValidationResult> {
    const model = options?.model ?? this.modelSelector.selectModel('validation');
    const agent = new CoherenceAgent(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => agent.validate(check),
      options?.retries
    );
  }

  /**
   * Validate content quality
   *
   * @param check - Quality check input
   * @param options - Generation options
   * @returns Promise resolving to quality result
   */
  async validateQuality(check: QualityCheck, options?: GenerationOptions): Promise<QualityResult> {
    const model = options?.model ?? this.modelSelector.selectModel('validation');
    const agent = new QualityAgent(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => agent.validate(check),
      options?.retries
    );
  }

  /**
   * Validate content against D&D rules
   *
   * @param check - Rules check input
   * @param options - Generation options
   * @returns Promise resolving to rules result
   */
  async validateRules(check: RulesCheck, options?: GenerationOptions): Promise<RulesResult> {
    const model = options?.model ?? this.modelSelector.selectModel('validation');
    const agent = new RulesAgent(this.client, this.promptBuilder, model);

    return this.withRetries(
      () => agent.validate(check),
      options?.retries
    );
  }

  // ============================================
  // Generic Generation
  // ============================================

  /**
   * Generate text from a raw prompt
   *
   * This is a low-level method for custom prompt generation.
   * For structured content, prefer the specialized methods.
   *
   * @param prompt - The prompt to send to the model
   * @param options - Generation options including model selection
   * @returns Promise resolving to generated text
   */
  async generateText(
    prompt: string,
    options?: GenerationOptions & { temperature?: number }
  ): Promise<string> {
    const model = options?.model ?? this.modelSelector.selectModel('world-building');

    const response = await this.withRetries(
      () => this.client.generate({
        model,
        prompt,
        options: {
          temperature: options?.temperature ?? 0.7,
        },
      }),
      options?.retries
    );

    return response.response;
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Check if the Ollama server is available
   *
   * @returns Promise resolving to true if available
   */
  async isAvailable(): Promise<boolean> {
    return this.client.isAvailable();
  }

  /**
   * List available models on the Ollama server
   *
   * @returns Promise resolving to array of model names
   */
  async listModels(): Promise<string[]> {
    return this.client.listModels();
  }

  /**
   * Get the underlying OllamaClient (for advanced usage)
   *
   * @returns The OllamaClient instance
   */
  getClient(): OllamaClient {
    return this.client;
  }

  /**
   * Get the PromptBuilder (for advanced usage)
   *
   * @returns The PromptBuilder instance
   */
  getPromptBuilder(): PromptBuilder {
    return this.promptBuilder;
  }

  /**
   * Get the ModelSelector (for advanced usage)
   *
   * @returns The ModelSelector instance
   */
  getModelSelector(): ModelSelector {
    return this.modelSelector;
  }

  /**
   * Set model preference for a task type
   *
   * @param task - Task type
   * @param model - Preferred model
   * @param fallback - Optional fallback model
   */
  setModelPreference(task: TaskType, model: string, fallback?: string): void {
    this.modelSelector.setPreference(task, model, fallback);
  }

  /**
   * Enable or disable validation
   *
   * @param enabled - Whether validation should be enabled
   */
  setValidationEnabled(enabled: boolean): void {
    this.enableValidation = enabled;
  }

  /**
   * Check if validation is enabled
   *
   * @returns Whether validation is enabled
   */
  isValidationEnabled(): boolean {
    return this.enableValidation;
  }

  // ============================================
  // Private Helpers
  // ============================================

  /**
   * Execute a function with retry support
   *
   * @param fn - Function to execute
   * @param retries - Number of retries (default: 1)
   * @returns Promise resolving to the function result
   */
  private async withRetries<T>(fn: () => Promise<T>, retries?: number): Promise<T> {
    const maxRetries = retries ?? 1;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Don't retry on the last attempt
        if (attempt === maxRetries) {
          break;
        }

        // Wait before retrying with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
        await this.sleep(delay);
      }
    }

    throw lastError ?? new Error('Unknown error occurred');
  }

  /**
   * Sleep utility for retry backoff
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Check if a string is a valid task type
   */
  private isValidTaskType(task: string): task is TaskType {
    const validTypes: TaskType[] = [
      'room-description',
      'npc-dialogue',
      'combat-narration',
      'quest-generation',
      'item-flavor',
      'validation',
      'world-building',
    ];
    return validTypes.includes(task as TaskType);
  }
}

export default AIService;