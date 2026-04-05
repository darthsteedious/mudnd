/**
 * ModelSelector - Task-based model selection system
 *
 * Maps task types to appropriate models based on configuration.
 * Provides fallback support and runtime configuration.
 */

/**
 * Task types that can be routed to different models
 */
export type TaskType =
  | 'room-description'
  | 'npc-dialogue'
  | 'combat-narration'
  | 'quest-generation'
  | 'item-flavor'
  | 'validation'
  | 'world-building';

/**
 * Model configuration for a task type
 */
export interface ModelConfig {
  /** Preferred model for this task type */
  preferred: string;
  /** Fallback model if preferred is unavailable */
  fallback?: string;
}

/**
 * Options for creating a ModelSelector
 */
export interface ModelSelectorOptions {
  /** Default model to use when no preference is configured */
  defaultModel?: string;
  /** Custom model configurations by task type */
  config?: Partial<Record<TaskType, ModelConfig>>;
}

/**
 * Default model mapping based on task requirements
 */
const DEFAULT_CONFIG: Record<TaskType, ModelConfig> = {
  'room-description': { preferred: 'glm-5:cloud' },
  'npc-dialogue': { preferred: 'glm-5:cloud' },
  'combat-narration': { preferred: 'glm-5:cloud' },
  'quest-generation': { preferred: 'glm-5:cloud' },
  'item-flavor': { preferred: 'glm-5:cloud' },
  validation: { preferred: 'glm-5:cloud' },
  'world-building': { preferred: 'glm-5:cloud' },
};

const DEFAULT_MODEL = 'glm-5:cloud';

/**
 * Manages model selection for different task types
 *
 * @example
 * ```typescript
 * // Create with defaults
 * const selector = new ModelSelector();
 * const model = selector.selectModel('room-description', availableModels);
 *
 * // Create with custom configuration
 * const selector = new ModelSelector({
 *   defaultModel: 'llama2:7b',
 *   config: {
 *     'npc-dialogue': { preferred: 'qwen3.5:27b', fallback: 'llama2:7b' }
 *   }
 * });
 * ```
 */
export class ModelSelector {
  private readonly config: Map<TaskType, ModelConfig>;
  private readonly defaultModel: string;

  constructor(options?: ModelSelectorOptions) {
    this.defaultModel = options?.defaultModel ?? DEFAULT_MODEL;
    this.config = new Map();

    // Initialize with default configuration
    for (const [task, modelConfig] of Object.entries(DEFAULT_CONFIG) as [TaskType, ModelConfig][]) {
      this.config.set(task, { ...modelConfig });
    }

    // Override with custom configuration
    if (options?.config) {
      for (const [task, modelConfig] of Object.entries(options.config) as [TaskType, ModelConfig][]) {
        if (modelConfig) {
          this.config.set(task, { ...modelConfig });
        }
      }
    }
  }

  /**
   * Select the best available model for a task type
   *
   * @param task - The task type to select a model for
   * @param availableModels - Optional list of available models to choose from
   * @returns The selected model name
   *
   * @example
   * ```typescript
   * // With no available models specified, returns preferred model
   * const model = selector.selectModel('room-description');
   *
   * // With available models, prefers available model or falls back
   * const model = selector.selectModel('npc-dialogue', ['qwen3.5:9b', 'llama2:7b']);
   * ```
   */
  selectModel(task: TaskType, availableModels?: string[]): string {
    const config = this.config.get(task);

    if (!config) {
      return this.defaultModel;
    }

    // If no available models specified (undefined), return preferred model
    // If empty array, it means no models are available - will fall through to default
    if (availableModels === undefined) {
      return config.preferred;
    }

    // Check if preferred model is available
    if (availableModels.includes(config.preferred)) {
      return config.preferred;
    }

    // Check if fallback is available
    if (config.fallback && availableModels.includes(config.fallback)) {
      return config.fallback;
    }

    // Return default model as last resort
    return this.defaultModel;
  }

  /**
   * Set model preference for a task type
   *
   * @param task - The task type to configure
   * @param model - The preferred model for this task
   * @param fallback - Optional fallback model
   */
  setPreference(task: TaskType, model: string, fallback?: string): void {
    this.config.set(task, {
      preferred: model,
      fallback,
    });
  }

  /**
   * Get the current model configuration for a task type
   *
   * @param task - The task type to query
   * @returns The model configuration or undefined if not configured
   */
  getPreference(task: TaskType): ModelConfig | undefined {
    return this.config.get(task);
  }

  /**
   * Get the default model used when no configuration matches
   *
   * @returns The default model name
   */
  getDefaultModel(): string {
    return this.defaultModel;
  }

  /**
   * Get all supported task types
   *
   * @returns Array of all valid task types
   */
  getAllTaskTypes(): TaskType[] {
    return [
      'room-description',
      'npc-dialogue',
      'combat-narration',
      'quest-generation',
      'item-flavor',
      'validation',
      'world-building',
    ];
  }
}

export default ModelSelector;