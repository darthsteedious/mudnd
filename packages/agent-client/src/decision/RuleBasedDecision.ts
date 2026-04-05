/**
 * Rule-Based Decision Engine
 *
 * Makes decisions using deterministic rules without LLM.
 * Fast, predictable, and testable.
 */

import type { IDecisionEngine, GoalTracker } from './DecisionEngine';
import type { AgentObservation } from '../perception/ObservationTypes';
import type { AgentDecision, AgentAction, AgentGoal, TrackedGoal } from '../action/ActionTypes';
import { GoalTracker as GoalTrackerClass } from './DecisionEngine';

/**
 * Decision rule
 */
interface DecisionRule {
  name: string;
  condition: (observation: AgentObservation, goals: TrackedGoal[]) => boolean;
  action: (observation: AgentObservation) => AgentAction;
  priority: number;
}

/**
 * Rule-Based Decision Engine
 *
 * @example
 * ```typescript
 * const engine = new RuleBasedDecisionEngine();
 * engine.addRule({
 *   name: 'explore-exits',
 *   condition: (obs) => obs.hasUnexploredExits,
 *   action: (obs) => ({ type: 'move', direction: obs.availableExits[0].direction }),
 *   priority: 10,
 * });
 *
 * const decision = await engine.decide(observation);
 * ```
 */
export class RuleBasedDecisionEngine implements IDecisionEngine {
  private goalTracker: GoalTrackerClass;
  private rules: DecisionRule[] = [];
  private actionHistory: AgentAction[] = [];
  private maxHistorySize: number = 50;

  constructor() {
    this.goalTracker = new GoalTrackerClass();
    this.initializeDefaultRules();
  }

  /**
   * Set agent goals
   */
  setGoals(goals: AgentGoal[]): void {
    this.goalTracker.setGoals(goals);
  }

  /**
   * Add a goal
   */
  addGoal(goal: AgentGoal): void {
    this.goalTracker.addGoal(goal);
  }

  /**
   * Remove a goal
   */
  removeGoal(goalId: string): void {
    this.goalTracker.removeGoal(goalId);
  }

  /**
   * Get current goals
   */
  getGoals(): TrackedGoal[] {
    return this.goalTracker.getGoals();
  }

  /**
   * Make a decision
   */
  async decide(observation: AgentObservation): Promise<AgentDecision> {
    const goals = this.goalTracker.getGoals();

    // Get matching rules sorted by priority
    const matchingRules = this.rules
      .filter((rule) => rule.condition(observation, goals))
      .sort((a, b) => b.priority - a.priority);

    if (matchingRules.length === 0) {
      // Default: look around
      return this.createDecision(
        { type: 'look' },
        'No matching rules, looking around',
        'rule-based',
        0.5
      );
    }

    // Use the highest priority rule
    const bestRule = matchingRules[0];
    const action = bestRule.action(observation);

    // Track action history
    this.actionHistory.push(action);
    if (this.actionHistory.length > this.maxHistorySize) {
      this.actionHistory.shift();
    }

    return this.createDecision(
      action,
      `Rule: ${bestRule.name}`,
      'rule-based',
      0.9
    );
  }

  /**
   * Update goal progress
   */
  updateGoalProgress(goalId: string, progress: number): void {
    this.goalTracker.updateProgress(goalId, progress);
  }

  /**
   * Get active goal
   */
  getActiveGoal(): TrackedGoal | null {
    return this.goalTracker.getActiveGoal();
  }

  /**
   * Add a custom rule
   */
  addRule(rule: DecisionRule): void {
    this.rules.push(rule);
  }

  /**
   * Remove a rule
   */
  removeRule(name: string): void {
    this.rules = this.rules.filter((r) => r.name !== name);
  }

  /**
   * Initialize default rules
   */
  private initializeDefaultRules(): void {
    // High priority: Survive
    this.addRule({
      name: 'survive-flee',
      priority: 100,
      condition: (obs) => obs.hp < obs.maxHp * 0.2 && obs.inCombat,
      action: () => ({ type: 'move', direction: 'north' }), // Would need to find escape route
    });

    // High priority: In combat
    this.addRule({
      name: 'combat-attack',
      priority: 90,
      condition: (obs) => obs.state === 'in-combat' && !!(obs.enemies && obs.enemies.length > 0),
      action: (obs) => ({ type: 'attack', target: obs.enemies![0].name }),
    });

    // Medium priority: Dialogue
    this.addRule({
      name: 'dialogue-respond',
      priority: 80,
      condition: (obs) => obs.state === 'in-dialogue' && obs.availableNPCs.length > 0,
      action: (obs) => ({ type: 'talk', npc: obs.availableNPCs[0].name }),
    });

    // Medium priority: Talk to untalked NPCs
    this.addRule({
      name: 'talk-to-npc',
      priority: 50,
      condition: (obs) => obs.hasNPCsToTalk && obs.state !== 'in-combat',
      action: (obs) => {
        // Find an NPC that hasn't been talked to yet
        const untalkedNPC = obs.availableNPCs.find((npc) => !npc.talked);
        if (untalkedNPC) {
          return { type: 'talk', npc: untalkedNPC.name };
        }
        // Fallback to first NPC if all have been talked
        return { type: 'talk', npc: obs.availableNPCs[0].name };
      },
    });

    // Lower priority: Collect items
    this.addRule({
      name: 'collect-items',
      priority: 40,
      condition: (obs) => obs.hasItemsToCollect && obs.state !== 'in-combat' && obs.inventoryCount < obs.inventoryCapacity,
      action: (obs) => ({ type: 'take', item: obs.availableItems[0].name }),
    });

    // Lower priority: Explore unexplored exits
    this.addRule({
      name: 'explore-exits',
      priority: 30,
      condition: (obs) => obs.hasUnexploredExits && obs.state !== 'in-combat',
      action: (obs) => {
        // Prefer exits that are neither used nor blocked
        const unexplored = obs.availableExits.filter((e) => !e.used && !e.blocked);
        const exit = unexplored[0];
        return { type: 'move', direction: exit.direction as any };
      },
    });

    // Navigate to rooms with unexplored exits
    this.addRule({
      name: 'navigate-to-unexplored',
      priority: 25,
      condition: (obs) =>
        !obs.hasUnexploredExits &&
        obs.hasGlobalUnexploredExits &&
        obs.state !== 'in-combat',
      action: (obs) => {
        // Find the room with unexplored exits and navigate toward it
        // For now, pick an exit that's not blocked
        const exits = obs.availableExits.filter((e) => !e.blocked);
        if (exits.length > 0) {
          // Prefer exits we've used less recently (alternating exploration)
          const exit = exits[Math.floor(Math.random() * exits.length)];
          return { type: 'move', direction: exit.direction as any };
        }
        return { type: 'look' };
      },
    });

    // Lowest priority: Look around
    this.addRule({
      name: 'look-around',
      priority: 10,
      condition: () => true,
      action: () => ({ type: 'look' }),
    });
  }

  /**
   * Create a decision object
   */
  private createDecision(
    action: AgentAction,
    reasoning: string,
    method: 'rule-based' | 'llm-powered',
    confidence: number,
    alternatives?: AgentAction[]
  ): AgentDecision {
    return {
      action,
      reasoning,
      method,
      confidence,
      alternatives,
    };
  }

  /**
   * Get action history
   */
  getActionHistory(): AgentAction[] {
    return [...this.actionHistory];
  }

  /**
   * Clear action history
   */
  clearActionHistory(): void {
    this.actionHistory = [];
  }
}

export default RuleBasedDecisionEngine;