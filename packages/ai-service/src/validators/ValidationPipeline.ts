/**
 * ValidationPipeline - Orchestrates all validators in a configurable sequence
 *
 * Runs multiple validation stages in sequence or parallel, aggregates results,
 * and provides comprehensive validation feedback.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { CoherenceAgent, CoherenceCheck, ValidationResult, ValidationIssue } from './CoherenceAgent';
import { QualityAgent, QualityCheck, QualityResult, ContentType } from './QualityAgent';
import { RulesAgent, RulesCheck, RulesResult, RulesType } from './RulesAgent';
import { StoryArcAgent, StoryArcCheck, StoryArcResult, StoryArc } from './StoryArcAgent';
import { ToneAgent, ToneCheck, ToneResult, CampaignTone } from './ToneAgent';
import { CharacterAgent, CharacterAction, CharacterResult, CharacterProfile } from './CharacterAgent';
import { WorldStateAgent, WorldStateCheck, WorldStateResult, WorldState } from './WorldStateAgent';

/**
 * Available validation stages
 */
export type ValidationStage =
  | 'coherence'
  | 'quality'
  | 'rules'
  | 'story-arc'
  | 'tone'
  | 'character'
  | 'world-state';

/**
 * Pipeline configuration options
 */
export interface PipelineConfig {
  /** Stages to run (in order) */
  stages: ValidationStage[];
  /** Stop on first failure */
  stopOnFailure: boolean;
  /** Run stages in parallel */
  parallelExecution: boolean;
  /** Timeout per stage in milliseconds */
  timeout: number;
}

/**
 * Context for pipeline validation
 */
export interface PipelineContext {
  /** Content to validate */
  content: string;
  /** World state for context validation */
  worldState?: WorldState;
  /** Story arc context (full StoryArc object required) */
  storyArc?: StoryArc;
  /** Proposed action for story arc validation */
  proposedAction?: string;
  /** Character profile for character validation */
  character?: CharacterProfile;
  /** Expected campaign tone */
  expectedTone?: CampaignTone;
  /** Content type for quality validation */
  contentType?: ContentType;
  /** Rules type for rules validation */
  rulesType?: RulesType;
  /** Rules context */
  rulesContext?: RulesCheck['context'];
  /** Recent events for coherence checking */
  recentEvents?: string[];
}

/**
 * Result of a single validation stage
 */
export interface StageResult {
  /** Stage that was run */
  stage: ValidationStage;
  /** Whether the stage passed */
  approved: boolean;
  /** Full result from the stage */
  result: ValidationResult | QualityResult | RulesResult | StoryArcResult | ToneResult | CharacterResult | WorldStateResult;
  /** Duration in milliseconds */
  duration: number;
  /** Error if stage failed */
  error?: Error;
}

/**
 * Complete pipeline result
 */
export interface PipelineResult {
  /** Overall approval status */
  approved: boolean;
  /** Results from each stage */
  stageResults: Map<ValidationStage, StageResult>;
  /** All issues aggregated from all stages */
  allIssues: ValidationIssue[];
  /** All suggestions aggregated from all stages */
  suggestions: string[];
  /** Total execution time in milliseconds */
  executionTime: number;
}

/**
 * Log entry for validation history
 */
export interface ValidationLogEntry {
  /** Timestamp of the validation */
  timestamp: Date;
  /** Stage that was run */
  stage: ValidationStage;
  /** Input content (truncated) */
  input: string;
  /** Result of validation */
  result: ValidationResult;
  /** Duration in milliseconds */
  duration: number;
}

/**
 * Default pipeline configuration
 */
const DEFAULT_CONFIG: PipelineConfig = {
  stages: ['coherence', 'quality', 'rules', 'story-arc', 'tone', 'character', 'world-state'],
  stopOnFailure: true,
  parallelExecution: false,
  timeout: 30000,
};

/**
 * ValidationPipeline - Orchestrates validation stages
 *
 * Runs multiple validators in sequence or parallel, aggregates results,
 * and provides comprehensive feedback for AI-generated content.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder();
 * const pipeline = new ValidationPipeline(client, builder);
 *
 * const result = await pipeline.validate({
 *   content: 'The dragon breathes fire...',
 *   worldState: { location: 'Mountain cave' },
 *   expectedTone: 'heroic'
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues:', result.allIssues);
 *   console.log('Suggestions:', result.suggestions);
 * }
 * ```
 */
export class ValidationPipeline {
  private readonly client: OllamaClient;
  private readonly builder: PromptBuilder;
  private readonly config: PipelineConfig;

  private readonly coherenceAgent: CoherenceAgent;
  private readonly qualityAgent: QualityAgent;
  private readonly rulesAgent: RulesAgent;
  private readonly storyArcAgent: StoryArcAgent;
  private readonly toneAgent: ToneAgent;
  private readonly characterAgent: CharacterAgent;
  private readonly worldStateAgent: WorldStateAgent;

  private validationLog: ValidationLogEntry[] = [];
  private enabledStages: Set<ValidationStage>;

  constructor(client: OllamaClient, builder: PromptBuilder, config?: Partial<PipelineConfig>) {
    this.client = client;
    this.builder = builder;

    // Merge provided config with defaults
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
    };

    // Initialize agents
    this.coherenceAgent = new CoherenceAgent(client, builder);
    this.qualityAgent = new QualityAgent(client, builder);
    this.rulesAgent = new RulesAgent(client, builder);
    this.storyArcAgent = new StoryArcAgent(client, builder);
    this.toneAgent = new ToneAgent(client, builder);
    this.characterAgent = new CharacterAgent(client, builder);
    this.worldStateAgent = new WorldStateAgent(client, builder);

    // Initialize enabled stages
    this.enabledStages = new Set(this.config.stages);
  }

  /**
   * Run the full validation pipeline
   *
   * @param context - Validation context with content and optional parameters
   * @returns Promise resolving to complete pipeline result
   */
  async validate(context: PipelineContext): Promise<PipelineResult> {
    const startTime = Date.now();
    const stageResults = new Map<ValidationStage, StageResult>();
    const allIssues: ValidationIssue[] = [];
    const suggestions: string[] = [];

    const stagesToRun = this.config.stages.filter((stage) => this.enabledStages.has(stage));

    if (this.config.parallelExecution) {
      // Run all stages in parallel
      const results = await this.runStagesParallel(stagesToRun, context);

      for (const { stage, result } of results) {
        stageResults.set(stage, result);

        // Aggregate issues
        if ('issues' in result.result) {
          allIssues.push(...result.result.issues);
        }

        // Aggregate suggestions
        if ('suggestions' in result.result && result.result.suggestions) {
          suggestions.push(...result.result.suggestions);
        }
      }
    } else {
      // Run stages sequentially
      for (const stage of stagesToRun) {
        const stageResult = await this.runStageWithTimeout(stage, context);
        stageResults.set(stage, stageResult);

        // Aggregate issues
        if ('issues' in stageResult.result) {
          allIssues.push(...stageResult.result.issues);
        }

        // Aggregate suggestions
        if ('suggestions' in stageResult.result && stageResult.result.suggestions) {
          suggestions.push(...stageResult.result.suggestions);
        }

        // Stop on failure if configured
        if (this.config.stopOnFailure && !stageResult.approved) {
          break;
        }
      }
    }

    const executionTime = Date.now() - startTime;

    // Determine overall approval
    const approved = this.config.stopOnFailure
      ? Array.from(stageResults.values()).every((r) => r.approved)
      : Array.from(stageResults.values()).filter((r) => this.enabledStages.has(r.stage)).every((r) => r.approved);

    return {
      approved,
      stageResults,
      allIssues,
      suggestions: [...new Set(suggestions)], // Deduplicate
      executionTime,
    };
  }

  /**
   * Run coherence validation
   *
   * @param content - Content to validate
   * @param worldState - World state for context
   * @param recentEvents - Recent events for timeline validation
   * @returns Promise resolving to validation result
   */
  async validateCoherence(
    content: string,
    worldState: Record<string, unknown> = {},
    recentEvents?: string[]
  ): Promise<ValidationResult> {
    const check: CoherenceCheck = {
      content,
      worldState,
      recentEvents,
    };

    const result = await this.coherenceAgent.validate(check);

    // Log the validation
    this.logValidation('coherence', content, result);

    return result;
  }

  /**
   * Run quality validation
   *
   * @param content - Content to validate
   * @param type - Content type
   * @returns Promise resolving to quality result
   */
  async validateQuality(content: string, type: ContentType = 'narration'): Promise<QualityResult> {
    const check: QualityCheck = {
      content,
      type,
      checkGrammar: true,
      checkTone: true,
    };

    const result = await this.qualityAgent.validate(check);

    // Log the validation
    this.logValidation('quality', content, result);

    return result;
  }

  /**
   * Run rules validation
   *
   * @param content - Content to validate
   * @param type - Rules type
   * @param context - Rules context
   * @returns Promise resolving to rules result
   */
  async validateRules(
    content: string,
    type: RulesType = 'combat',
    context?: RulesCheck['context']
  ): Promise<RulesResult> {
    const check: RulesCheck = {
      content,
      type,
      context,
    };

    const result = await this.rulesAgent.validate(check);

    // Log the validation
    this.logValidation('rules', content, result);

    return result;
  }

  /**
   * Run story arc validation
   *
   * @param check - Story arc check input
   * @returns Promise resolving to story arc result
   */
  async validateStoryArc(check: StoryArcCheck): Promise<StoryArcResult> {
    const result = await this.storyArcAgent.validate(check);

    // Log the validation
    this.logValidation('story-arc', check.content, result);

    return result;
  }

  /**
   * Run tone validation
   *
   * @param content - Content to validate
   * @param tone - Expected tone
   * @returns Promise resolving to tone result
   */
  async validateTone(content: string, tone: CampaignTone): Promise<ToneResult> {
    const check: ToneCheck = {
      content,
      expectedTone: tone,
    };

    const result = await this.toneAgent.validate(check);

    // Log the validation
    this.logValidation('tone', content, result);

    return result;
  }

  /**
   * Run character validation
   *
   * @param action - Character action to validate
   * @returns Promise resolving to character result
   */
  async validateCharacter(action: CharacterAction): Promise<CharacterResult> {
    const result = await this.characterAgent.validate(action);

    // Log the validation
    this.logValidation('character', action.action, result);

    return result;
  }

  /**
   * Run world state validation
   *
   * @param check - World state check input
   * @returns Promise resolving to world state result
   */
  async validateWorldState(check: WorldStateCheck): Promise<WorldStateResult> {
    const result = await this.worldStateAgent.validate(check);

    // Log the validation
    this.logValidation('world-state', check.content, result);

    return result;
  }

  /**
   * Set the stages to run
   *
   * @param stages - Array of stages to enable
   */
  setStages(stages: ValidationStage[]): void {
    this.enabledStages = new Set(stages);
  }

  /**
   * Enable a specific stage
   *
   * @param stage - Stage to enable
   */
  enableStage(stage: ValidationStage): void {
    this.enabledStages.add(stage);
  }

  /**
   * Disable a specific stage
   *
   * @param stage - Stage to disable
   */
  disableStage(stage: ValidationStage): void {
    this.enabledStages.delete(stage);
  }

  /**
   * Get the validation log
   *
   * @returns Array of validation log entries
   */
  getValidationLog(): ValidationLogEntry[] {
    return [...this.validationLog];
  }

  /**
   * Clear the validation log
   */
  clearValidationLog(): void {
    this.validationLog = [];
  }

  /**
   * Run stages in parallel
   */
  private async runStagesParallel(
    stages: ValidationStage[],
    context: PipelineContext
  ): Promise<Array<{ stage: ValidationStage; result: StageResult }>> {
    const stagePromises = stages.map(async (stage) => {
      const result = await this.runStageWithTimeout(stage, context);
      return { stage, result };
    });

    const results = await Promise.all(stagePromises);

    // Log all validations
    for (const { stage, result } of results) {
      this.logValidation(stage, context.content, result.result);
    }

    return results;
  }

  /**
   * Run a single stage with timeout
   */
  private async runStageWithTimeout(stage: ValidationStage, context: PipelineContext): Promise<StageResult> {
    const startTime = Date.now();

    try {
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Stage ${stage} timed out after ${this.config.timeout}ms`));
        }, this.config.timeout);
      });

      // Run stage with timeout
      const result = await Promise.race([
        this.runStage(stage, context),
        timeoutPromise,
      ]);

      const duration = Date.now() - startTime;

      return {
        stage,
        approved: this.isApproved(result),
        result,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      // Return error result
      return {
        stage,
        approved: false,
        result: {
          approved: false,
          issues: [
            {
              type: 'missing-context',
              description: `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
              severity: 'error',
            },
          ],
          suggestions: [],
        },
        duration,
        error: error instanceof Error ? error : new Error('Unknown error'),
      };
    }
  }

  /**
   * Run a specific validation stage
   */
  private async runStage(
    stage: ValidationStage,
    context: PipelineContext
  ): Promise<ValidationResult | QualityResult | RulesResult | StoryArcResult | ToneResult | CharacterResult | WorldStateResult> {
    switch (stage) {
      case 'coherence':
        return this.validateCoherence(context.content, context.worldState || {}, context.recentEvents);

      case 'quality':
        return this.validateQuality(context.content, context.contentType || 'narration');

      case 'rules':
        return this.validateRules(context.content, context.rulesType || 'combat', context.rulesContext);

      case 'story-arc':
        if (context.storyArc) {
          return this.validateStoryArc({
            content: context.content,
            arc: context.storyArc,
            proposedAction: context.proposedAction || context.content,
          });
        }
        // Return default approved result if no story arc context
        return {
          approved: true,
          issues: [],
          suggestions: [],
          updatedArc: context.storyArc || {
            id: 'default',
            name: 'default',
            events: [],
            npcs: new Map(),
            quests: new Map(),
            locations: new Map(),
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        };

      case 'tone':
        return this.validateTone(context.content, context.expectedTone || 'serious');

      case 'character':
        if (context.character) {
          return this.validateCharacter({
            character: context.character,
            action: context.content,
          });
        }
        // Return default approved result if no character context
        return {
          approved: true,
          issues: [],
          suggestions: [],
          characterConsistency: 100,
        };

      case 'world-state':
        return this.validateWorldState({
          content: context.content,
          worldState: context.worldState || {},
          recentEvents: context.recentEvents,
        });

      default:
        throw new Error(`Unknown validation stage: ${stage}`);
    }
  }

  /**
   * Check if a result is approved
   */
  private isApproved(
    result: ValidationResult | QualityResult | RulesResult | StoryArcResult | ToneResult | CharacterResult | WorldStateResult
  ): boolean {
    if ('approved' in result) {
      return result.approved;
    }
    return false;
  }

  /**
   * Log a validation
   */
  private logValidation(
    stage: ValidationStage,
    input: string,
    result: ValidationResult | QualityResult | RulesResult | StoryArcResult | ToneResult | CharacterResult | WorldStateResult
  ): void {
    // Truncate input for logging
    const truncatedInput = input.length > 200 ? input.substring(0, 200) + '...' : input;

    // Convert result to common format for logging
    const logResult: ValidationResult = {
      approved: this.isApproved(result),
      issues: 'issues' in result ? result.issues : [],
      suggestions: 'suggestions' in result ? result.suggestions : [],
    };

    const entry: ValidationLogEntry = {
      timestamp: new Date(),
      stage,
      input: truncatedInput,
      result: logResult,
      duration: 0, // Duration is tracked separately in StageResult
    };

    this.validationLog.push(entry);

    // Keep log size manageable
    if (this.validationLog.length > 1000) {
      this.validationLog = this.validationLog.slice(-500);
    }
  }
}

export default ValidationPipeline;