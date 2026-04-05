/**
 * Decision Engine Interface
 *
 * Defines the contract for decision-making components
 */

import type { AgentObservation } from '../perception/ObservationTypes';
import type { AgentDecision, AgentGoal, TrackedGoal, GoalStatus } from '../action/ActionTypes';

/**
 * Decision Engine Interface
 */
export interface IDecisionEngine {
  /**
   * Set agent goals
   */
  setGoals(goals: AgentGoal[]): void;

  /**
   * Add a goal
   */
  addGoal(goal: AgentGoal): void;

  /**
   * Remove a goal
   */
  removeGoal(goalId: string): void;

  /**
   * Get current goals
   */
  getGoals(): TrackedGoal[];

  /**
   * Make a decision based on observation
   */
  decide(observation: AgentObservation): Promise<AgentDecision>;

  /**
   * Update goal progress
   */
  updateGoalProgress(goalId: string, progress: number): void;

  /**
   * Get active goal
   */
  getActiveGoal(): TrackedGoal | null;
}

/**
 * Goal Tracker - Manages goal state and priorities
 */
export class GoalTracker {
  private goals: Map<string, TrackedGoal> = new Map();
  private activeGoalId: string | null = null;

  /**
   * Add a goal
   */
  addGoal(goal: AgentGoal): TrackedGoal {
    const id = `goal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const trackedGoal: TrackedGoal = {
      ...goal,
      id,
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.goals.set(id, trackedGoal);
    this.reprioritizeGoals();

    return trackedGoal;
  }

  /**
   * Set multiple goals
   */
  setGoals(goals: AgentGoal[]): void {
    this.goals.clear();
    goals.forEach((g) => this.addGoal(g));
  }

  /**
   * Remove a goal
   */
  removeGoal(goalId: string): void {
    this.goals.delete(goalId);
    if (this.activeGoalId === goalId) {
      this.activeGoalId = null;
    }
  }

  /**
   * Get all goals
   */
  getGoals(): TrackedGoal[] {
    return Array.from(this.goals.values());
  }

  /**
   * Get goal by ID
   */
  getGoal(goalId: string): TrackedGoal | undefined {
    return this.goals.get(goalId);
  }

  /**
   * Update goal progress
   */
  updateProgress(goalId: string, progress: number): void {
    const goal = this.goals.get(goalId);
    if (goal) {
      goal.progress = Math.min(100, Math.max(0, progress));
      goal.updatedAt = Date.now();

      if (goal.progress >= 100) {
        goal.status = 'completed';
      }
    }
  }

  /**
   * Mark goal as failed
   */
  markFailed(goalId: string): void {
    const goal = this.goals.get(goalId);
    if (goal) {
      goal.status = 'failed';
      goal.updatedAt = Date.now();
    }
  }

  /**
   * Get the highest priority active goal
   */
  getActiveGoal(): TrackedGoal | null {
    // If we have an active goal that's not completed, return it
    if (this.activeGoalId) {
      const active = this.goals.get(this.activeGoalId);
      if (active && active.status !== 'completed' && active.status !== 'failed') {
        return active;
      }
    }

    // Find the highest priority pending/in-progress goal
    const pendingGoals = Array.from(this.goals.values())
      .filter((g) => g.status === 'pending' || g.status === 'active')
      .sort((a, b) => this.getPriority(b) - this.getPriority(a));

    if (pendingGoals.length > 0) {
      this.activeGoalId = pendingGoals[0].id;
      pendingGoals[0].status = 'active';
      return pendingGoals[0];
    }

    return null;
  }

  /**
   * Get goal priority
   */
  private getPriority(goal: TrackedGoal): number {
    const explicitPriority = goal.priority;
    if (explicitPriority !== undefined) return explicitPriority;

    // Default priorities by type
    const typePriorities: Record<string, number> = {
      survive: 100,
      combat: 80,
      'complete-quest': 60,
      interact: 40,
      explore: 20,
      collect: 15,
      'reach-location': 10,
    };

    return typePriorities[goal.type] ?? 50;
  }

  /**
   * Reprioritize goals
   */
  private reprioritizeGoals(): void {
    // Goals are sorted by priority when retrieved
    // This method could implement more complex prioritization logic
  }

  /**
   * Clear all goals
   */
  clear(): void {
    this.goals.clear();
    this.activeGoalId = null;
  }
}

export default IDecisionEngine;