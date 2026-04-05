/**
 * LLM-Powered Decision Engine
 *
 * Uses AI service for complex decision-making situations
 * like dialogue, puzzles, and strategic planning.
 */

import { AIService } from '@mudnd/ai-service';
import type { IDecisionEngine } from './DecisionEngine';
import type { AgentObservation } from '../perception/ObservationTypes';
import type { AgentDecision, AgentAction, AgentGoal, TrackedGoal } from '../action/ActionTypes';
import { GoalTracker } from './DecisionEngine';

/**
 * Options for LLM decision engine
 */
export interface LLMDecisionOptions {
  /** Model to use for decisions */
  model?: 'glm-5:cloud' | 'qwen3.5:9b' | 'qwen3.5:27b';
  /** Temperature for generation */
  temperature?: number;
  /** Maximum tokens for response */
  maxTokens?: number;
}

/**
 * LLM Decision Engine
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const engine = new LLMDecisionEngine(aiService);
 *
 * engine.setGoals([{ type: 'explore' }]);
 * const decision = await engine.decide(observation);
 * ```
 */
export class LLMDecisionEngine implements IDecisionEngine {
  private aiService: AIService;
  private goalTracker: GoalTracker;
  private options: LLMDecisionOptions;

  constructor(aiService: AIService, options?: LLMDecisionOptions) {
    this.aiService = aiService;
    this.goalTracker = new GoalTracker();
    this.options = {
      model: 'glm-5:cloud',
      temperature: 0.7,
      maxTokens: 500,
      ...options,
    };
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
   * Make a decision using LLM
   */
  async decide(observation: AgentObservation): Promise<AgentDecision> {
    const goals = this.goalTracker.getGoals();
    const activeGoal = this.goalTracker.getActiveGoal();

    // Build prompt for LLM
    const prompt = this.buildPrompt(observation, goals, activeGoal);

    try {
      const response = await this.aiService.generateText(prompt, {
        model: this.options.model,
        temperature: this.options.temperature,
      });

      // Parse response into decision
      return this.parseResponse(response, activeGoal);
    } catch (error) {
      // Fallback to a safe action
      return {
        action: { type: 'look' },
        reasoning: 'LLM call failed, falling back to look',
        method: 'rule-based',
        confidence: 0.3,
      };
    }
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
   * Build the prompt for LLM
   */
  private buildPrompt(
    observation: AgentObservation,
    goals: TrackedGoal[],
    activeGoal: TrackedGoal | null
  ): string {
    const parts: string[] = [];

    parts.push('You are an AI player in a text-based MUD game. Decide your next action.');
    parts.push('');
    parts.push('## Current Situation');
    parts.push(`Location: ${observation.currentRoom.name}`);
    parts.push(`State: ${observation.state}`);
    parts.push(`HP: ${observation.hp}/${observation.maxHp}`);
    parts.push('');

    if (observation.currentRoom.description) {
      parts.push('## Room Description');
      parts.push(observation.currentRoom.description);
      parts.push('');
    }

    // Available exits
    if (observation.availableExits.length > 0) {
      parts.push('## Available Exits');
      observation.availableExits.forEach((exit) => {
        parts.push(`- ${exit.direction}${exit.used ? ' (used)' : ''}`);
      });
      parts.push('');
    }

    // Available items
    if (observation.availableItems.length > 0) {
      parts.push('## Items Here');
      observation.availableItems.forEach((item) => {
        parts.push(`- ${item.name}`);
      });
      parts.push('');
    }

    // Available NPCs
    if (observation.availableNPCs.length > 0) {
      parts.push('## NPCs Here');
      observation.availableNPCs.forEach((npc) => {
        parts.push(`- ${npc.name}${npc.hostile ? ' (hostile)' : ''}`);
      });
      parts.push('');
    }

    // Goals
    if (activeGoal) {
      parts.push('## Current Goal');
      parts.push(`Type: ${activeGoal.type}`);
      parts.push(`Progress: ${activeGoal.progress}%`);
      parts.push('');
    }

    // Context flags
    parts.push('## Context');
    parts.push(`Stuck: ${observation.isStuck}`);
    parts.push(`Has unexplored exits: ${observation.hasUnexploredExits}`);
    parts.push(`Has items to collect: ${observation.hasItemsToCollect}`);
    parts.push(`Has NPCs to talk to: ${observation.hasNPCsToTalk}`);
    parts.push('');

    // Available actions
    parts.push('## Available Actions');
    parts.push('- move <direction>: Move in a direction');
    parts.push('- look: Examine your surroundings');
    parts.push('- take <item>: Pick up an item');
    parts.push('- talk <npc>: Talk to an NPC');
    parts.push('- attack <target>: Attack an enemy');
    parts.push('- inventory: Check your inventory');
    parts.push('');

    parts.push('## Response Format');
    parts.push('Respond with JSON:');
    parts.push('```json');
    parts.push('{');
    parts.push('  "action": { "type": "move|look|take|talk|attack|inventory", ... },');
    parts.push('  "reasoning": "Why you chose this action"');
    parts.push('}');
    parts.push('```');

    return parts.join('\n');
  }

  /**
   * Parse LLM response into decision
   */
  private parseResponse(response: string, activeGoal: TrackedGoal | null): AgentDecision {
    try {
      // Try to parse JSON from response
      const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : response;
      const parsed = JSON.parse(jsonStr);

      const action = this.validateAction(parsed.action);

      return {
        action,
        reasoning: parsed.reasoning || 'LLM decision',
        goalId: activeGoal?.id,
        method: 'llm-powered',
        confidence: 0.8,
      };
    } catch {
      // If parsing fails, extract action from text
      const action = this.extractActionFromText(response);
      return {
        action,
        reasoning: 'Extracted from LLM response',
        goalId: activeGoal?.id,
        method: 'llm-powered',
        confidence: 0.5,
      };
    }
  }

  /**
   * Validate and normalize action
   */
  private validateAction(action: any): AgentAction {
    if (!action || typeof action.type !== 'string') {
      return { type: 'look' };
    }

    switch (action.type) {
      case 'move':
        return {
          type: 'move',
          direction: action.direction || 'north',
        };
      case 'look':
        return { type: 'look', target: action.target };
      case 'take':
        return { type: 'take', item: action.item || '' };
      case 'talk':
        return { type: 'talk', npc: action.npc || '', topic: action.topic };
      case 'attack':
        return { type: 'attack', target: action.target || '' };
      case 'inventory':
        return { type: 'inventory' };
      default:
        return { type: 'look' };
    }
  }

  /**
   * Extract action from text response
   */
  private extractActionFromText(text: string): AgentAction {
    const lowerText = text.toLowerCase();

    // Look for action keywords
    if (lowerText.includes('move') || lowerText.includes('go')) {
      const directions = ['north', 'south', 'east', 'west', 'up', 'down'];
      for (const dir of directions) {
        if (lowerText.includes(dir)) {
          return { type: 'move', direction: dir as any };
        }
      }
    }

    if (lowerText.includes('take') || lowerText.includes('pick up')) {
      return { type: 'take', item: 'item' };
    }

    if (lowerText.includes('talk') || lowerText.includes('speak')) {
      return { type: 'talk', npc: 'npc' };
    }

    if (lowerText.includes('attack') || lowerText.includes('fight')) {
      return { type: 'attack', target: 'enemy' };
    }

    if (lowerText.includes('inventory') || lowerText.includes('items')) {
      return { type: 'inventory' };
    }

    return { type: 'look' };
  }
}

export default LLMDecisionEngine;