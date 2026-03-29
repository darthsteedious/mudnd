/**
 * PromptBuilder - Template-based prompt construction with variable interpolation,
 * system prompt management, and few-shot example injection.
 */

/**
 * A single few-shot example for training the AI
 */
export interface FewShotExample {
  input: Record<string, unknown>;
  output: string;
}

/**
 * Template for constructing prompts
 */
export interface PromptTemplate {
  /** Unique identifier for the template */
  id: string;
  /** System prompt for AI context */
  system: string;
  /** Template string with {{variable}} interpolation */
  template: string;
  /** Optional few-shot examples */
  examples?: FewShotExample[];
  /** Maximum number of examples to include */
  maxExamples?: number;
}

/**
 * Options for building a prompt
 */
export interface BuildPromptOptions {
  /** ID of the template to use */
  templateId: string;
  /** Variables to interpolate into the template */
  variables: Record<string, unknown>;
  /** Whether to include few-shot examples (default: true) */
  includeExamples?: boolean;
  /** Maximum number of examples to include */
  maxExamples?: number;
}

/**
 * Result of building a prompt
 */
export interface BuiltPrompt {
  /** System prompt for AI context */
  system: string;
  /** User prompt with interpolated variables */
  prompt: string;
}

/**
 * PromptBuilder - Builds prompts from templates with variable interpolation
 * and few-shot example injection.
 *
 * @example
 * ```typescript
 * const builder = new PromptBuilder([{
 *   id: 'room-description',
 *   system: 'You are a D&D dungeon master.',
 *   template: 'Describe a {{type}} room called "{{name}}".',
 *   examples: [{ input: { type: 'tavern' }, output: 'A lively tavern...' }]
 * }]);
 *
 * const { system, prompt } = builder.build({
 *   templateId: 'room-description',
 *   variables: { type: 'dungeon', name: 'The Dark Pit' }
 * });
 * ```
 */
export class PromptBuilder {
  private readonly templates: Map<string, PromptTemplate>;

  constructor(templates?: PromptTemplate[]) {
    this.templates = new Map<string, PromptTemplate>();
    if (templates) {
      for (const template of templates) {
        this.templates.set(template.id, template);
      }
    }
  }

  /**
   * Build a prompt from a template and variables
   */
  build(options: BuildPromptOptions): BuiltPrompt {
    const template = this.templates.get(options.templateId);
    if (!template) {
      throw new Error(`Template not found: ${options.templateId}`);
    }

    // Interpolate variables into the template
    let prompt = this.interpolate(template.template, options.variables);

    // Add few-shot examples if requested
    const includeExamples = options.includeExamples ?? true;
    if (includeExamples && template.examples && template.examples.length > 0) {
      const maxCount = options.maxExamples ?? template.maxExamples ?? template.examples.length;
      const examplesText = this.formatExamples(template.examples, maxCount);
      prompt = examplesText + '\n\n' + prompt;
    }

    return {
      system: template.system,
      prompt,
    };
  }

  /**
   * Add a new template
   */
  addTemplate(template: PromptTemplate): void {
    this.templates.set(template.id, template);
  }

  /**
   * Get a template by ID
   */
  getTemplate(id: string): PromptTemplate | undefined {
    return this.templates.get(id);
  }

  /**
   * Check if a template exists
   */
  hasTemplate(id: string): boolean {
    return this.templates.has(id);
  }

  /**
   * Remove a template by ID
   */
  removeTemplate(id: string): boolean {
    return this.templates.delete(id);
  }

  /**
   * List all template IDs
   */
  listTemplates(): string[] {
    return Array.from(this.templates.keys());
  }

  /**
   * Interpolate variables into a template string
   *
   * Supports:
   * - Simple variables: {{name}}
   * - Nested objects: {{user.name}}
   * - Arrays: {{items}} (joins with commas)
   * - Conditionals: {{#if condition}}...{{/if}}
   */
  private interpolate(template: string, variables: Record<string, unknown>): string {
    let result = template;

    // Process conditionals first: {{#if var}}content{{/if}}
    const conditionalRegex = /\{\{#if\s+(\w+(?:\.\w+)*)\}\}([\s\S]*?)\{\{\/if\}\}/g;
    result = result.replace(conditionalRegex, (_, varPath: string, content: string) => {
      const value = this.getNestedValue(variables, varPath);
      const isTruthy = this.isTruthy(value);
      return isTruthy ? content : '';
    });

    // Process simple variables and nested paths: {{var}} or {{obj.prop}}
    const variableRegex = /\{\{(\w+(?:\.\w+)*)\}\}/g;
    result = result.replace(variableRegex, (_, varPath: string) => {
      const value = this.getNestedValue(variables, varPath);
      return this.formatValue(value);
    });

    return result;
  }

  /**
   * Get a nested value from an object using dot notation
   */
  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    const parts = path.split('.');
    let current: unknown = obj;

    for (const part of parts) {
      if (current === null || current === undefined) {
        return undefined;
      }
      if (typeof current === 'object' && !Array.isArray(current)) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }

    return current;
  }

  /**
   * Check if a value is truthy for conditional rendering
   */
  private isTruthy(value: unknown): boolean {
    if (value === null || value === undefined) {
      return false;
    }
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'number') {
      return value !== 0;
    }
    if (typeof value === 'string') {
      return value.length > 0;
    }
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    if (typeof value === 'object') {
      return Object.keys(value as object).length > 0;
    }
    return true;
  }

  /**
   * Format a value for interpolation
   */
  private formatValue(value: unknown): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.formatValue(item)).join(', ');
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  }

  /**
   * Format few-shot examples
   *
   * Format: Input: {...}\nOutput: {...}
   */
  private formatExamples(examples: FewShotExample[], maxCount?: number): string {
    const count = maxCount !== undefined ? Math.min(maxCount, examples.length) : examples.length;
    const selectedExamples = examples.slice(0, count);

    return selectedExamples
      .map((example) => {
        const inputJson = JSON.stringify(example.input);
        return `Input: ${inputJson}\nOutput: ${example.output}`;
      })
      .join('\n\n');
  }
}

export default PromptBuilder;