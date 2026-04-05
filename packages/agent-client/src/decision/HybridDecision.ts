/**
 * Hybrid Decision Engine
 *
 * Combines rule-based and LLM decision engines:
 * - Uses rules for simple situations (fast, deterministic)
 * - Uses LLM for complex situations (dialogue, puzzles, stuck)
 */

import { AIService } from '@mudnd/ai-service';
import type { IDecisionEngine } from './DecisionEngine';
import type { AgentObservation } from '../perception/ObservationTypes';
import type { AgentDecision, AgentAction, AgentGoal, TrackedGoal } from '../action/ActionTypes';
import { RuleBasedDecisionEngine } from './RuleBasedDecision';
import { LLMDecisionEngine } from './LLMDecision';

/**
 * Options for hybrid decision engine
 */
export interface HybridDecisionOptions {
  /** Model to use for LLM decisions */
  model?: 'glm-5:cloud' | 'qwen3.5:9b' | 'qwen3.5:27b';
  /** Use LLM when stuck for N consecutive failures */
  stuckThreshold?: number;
  /** Whether to log decisions */
  verbose?: boolean;
}

/**
 * Hybrid Decision Engine
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const engine = new HybridDecisionEngine(aiService);
 *
 * engine.setGoals([{ type: 'explore' }]);
 * const decision = await engine.decide(observation);
 * console.log(decision.method); // 'rule-based' or 'llm-powered'
 * ```
 */
export class HybridDecisionEngine implements IDecisionEngine {
  private ruleEngine: RuleBasedDecisionEngine;
  private llmEngine: LLMDecisionEngine;
  private options: HybridDecisionOptions;
  private consecutiveFailures: number = 0;
  private decisionLog: AgentDecision[] = [];

  constructor(aiService: AIService, options?: HybridDecisionOptions) {
    this.ruleEngine = new RuleBasedDecisionEngine();
    this.llmEngine = new LLMDecisionEngine(aiService, {
      model: options?.model,
    });
    this.options = {
      stuckThreshold: 3,
      verbose: false,
      ...options,
    };
  }

  /**
   * Set agent goals
   */
  setGoals(goals: AgentGoal[]): void {
    this.ruleEngine.setGoals(goals);
    this.llmEngine.setGoals(goals);
  }

  /**
   * Add a goal
   */
  addGoal(goal: AgentGoal): void {
    this.ruleEngine.addGoal(goal);
    this.llmEngine.addGoal(goal);
  }

  /**
   * Remove a goal
   */
  removeGoal(goalId: string): void {
    this.ruleEngine.removeGoal(goalId);
    this.llmEngine.removeGoal(goalId);
  }

  /**
   * Get current goals
   */
  getGoals(): TrackedGoal[] {
    return this.ruleEngine.getGoals();
  }

  /**
   * Make a decision (hybrid approach)
   */
  async decide(observation: AgentObservation): Promise<AgentDecision> {
    // Determine if we should use LLM
    const shouldUseLLM = this.needsLLM(observation);

    if (shouldUseLLM) {
      if (this.options.verbose) {
        console.log('[HybridDecision] Using LLM for complex situation');
      }
      const decision = await this.llmEngine.decide(observation);
      this.decisionLog.push(decision);
      return decision;
    }

    // Use rule-based for simple situations
    if (this.options.verbose) {
      console.log('[HybridDecision] Using rule-based decision');
    }
    const decision = await this.ruleEngine.decide(observation);
    this.decisionLog.push(decision);
    return decision;
  }

  /**
   * Determine if we need LLM reasoning
   */
  private needsLLM(observation: AgentObservation): boolean {
    // Always use LLM for dialogue
    if (observation.state === 'in-dialogue') {
      return true;
    }

    // Use LLM when stuck
    if (observation.isStuck) {
      return true;
    }

    // Use LLM when quest needs guidance
    if (observation.questNeedsGuidance) {
      return true;
    }

    // Use LLM after consecutive failures
    if (this.consecutiveFailures >= (this.options.stuckThreshold || 3)) {
      return true;
    }

    // Use LLM when no obvious action (no exits, no items, no NPCs, no global exploration)
    if (
      observation.availableExits.length === 0 &&
      observation.availableItems.length === 0 &&
      observation.availableNPCs.length === 0 &&
      !observation.hasGlobalUnexploredExits &&
      observation.state !== 'in-combat'
    ) {
      return true;
    }

    return false;
  }

  /**
   * Update goal progress
   */
  updateGoalProgress(goalId: string, progress: number): void {
    this.ruleEngine.updateGoalProgress(goalId, progress);
    this.llmEngine.updateGoalProgress(goalId, progress);

    // Reset failure counter on progress
    if (progress > 0) {
      this.consecutiveFailures = 0;
    }
  }

  /**
   * Get active goal
   */
  getActiveGoal(): TrackedGoal | null {
    return this.ruleEngine.getActiveGoal();
  }

  /**
   * Record a failed action
   */
  recordFailure(): void {
    this.consecutiveFailures++;
  }

  /**
   * Record a successful action
   */
  recordSuccess(): void {
    this.consecutiveFailures = 0;
  }

  /**
   * Get decision log
   */
  getDecisionLog(): AgentDecision[] {
    return [...this.decisionLog];
  }

  /**
   * Clear decision log
   */
  clearDecisionLog(): void {
    this.decisionLog = [];
    this.consecutiveFailures = 0;
  }

  /**
   * Add a custom rule to the rule engine
   */
  addRule(rule: {
    name: string;
    condition: (obs: AgentObservation, goals: TrackedGoal[]) => boolean;
    action: (obs: AgentObservation) => AgentAction;
    priority: number;
  }): void {
    this.ruleEngine.addRule(rule);
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalDecisions: number;
    ruleBased: number;
    llmPowered: number;
    averageConfidence: number;
  } {
    const ruleBased = this.decisionLog.filter((d) => d.method === 'rule-based').length;
    const llmPowered = this.decisionLog.filter((d) => d.method === 'llm-powered').length;
    const avgConfidence =
      this.decisionLog.length > 0
        ? this.decisionLog.reduce((sum, d) => sum + d.confidence, 0) / this.decisionLog.length
        : 0;

    return {
      totalDecisions: this.decisionLog.length,
      ruleBased,
      llmPowered,
      averageConfidence: avgConfidence,
    };
  }
}

export default HybridDecisionEngine;