/**
 * Action Types for AI Player Agent
 *
 * High-level actions that the agent can take, which get converted
 * to game commands.
 */

import type { Direction } from '@mudnd/shared';

// ============================================
// Agent Actions
// ============================================

/**
 * High-level actions the agent can take
 */
export type AgentAction =
  | { type: 'move'; direction: Direction }
  | { type: 'look'; target?: string }
  | { type: 'take'; item: string }
  | { type: 'drop'; item: string }
  | { type: 'talk'; npc: string; topic?: string }
  | { type: 'attack'; target: string }
  | { type: 'use'; item: string; target?: string }
  | { type: 'wait' }
  | { type: 'examine'; target: string }
  | { type: 'inventory' }
  | { type: 'help' }
  | { type: 'say'; message: string };

/**
 * Result of an agent action
 */
export interface AgentActionResult {
  /** Whether the action succeeded */
  success: boolean;
  /** Message from the game */
  message: string;
  /** Action that was executed */
  action: AgentAction;
  /** Command that was sent */
  command: string;
  /** State changes that occurred */
  stateChanges: StateChange[];
  /** Error if action failed */
  error?: string;
  /** Duration in milliseconds */
  duration: number;
}

/**
 * State change from an action
 */
export interface StateChange {
  type: string;
  payload: unknown;
}

// ============================================
// Agent Goals
// ============================================

/**
 * Goals that drive agent behavior
 */
export type AgentGoal =
  | { type: 'explore'; target?: string; priority?: number }
  | { type: 'complete-quest'; questId: string; priority?: number }
  | { type: 'interact'; npcId: string; topic?: string; priority?: number }
  | { type: 'combat'; targetId?: string; priority?: number }
  | { type: 'survive'; priority?: number }
  | { type: 'collect'; itemType: string; count?: number; priority?: number }
  | { type: 'reach-location'; locationId: string; priority?: number };

/**
 * Goal priority levels
 */
export type GoalPriority = 'critical' | 'high' | 'medium' | 'low';

/**
 * Goal status
 */
export type GoalStatus = 'pending' | 'active' | 'completed' | 'failed' | 'abandoned';

/**
 * Tracked goal with status
 */
export type TrackedGoal = AgentGoal & {
  id: string;
  status: GoalStatus;
  progress: number; // 0-100
  createdAt: number;
  updatedAt: number;
};

// ============================================
// Agent Decisions
// ============================================

/**
 * Decision made by the agent
 */
export interface AgentDecision {
  /** The action chosen */
  action: AgentAction;
  /** Reasoning for the decision */
  reasoning: string;
  /** Goal this decision supports */
  goalId?: string;
  /** Confidence level (0-1) */
  confidence: number;
  /** Whether this was LLM-powered or rule-based */
  method: 'rule-based' | 'llm-powered';
  /** Alternatives considered */
  alternatives?: AgentAction[];
}

// ============================================
// Agent State
// ============================================

/**
 * Current state of the agent
 */
export type AgentState =
  | 'idle'
  | 'exploring'
  | 'in-combat'
  | 'in-dialogue'
  | 'stuck'
  | 'dead'
  | 'completed';

/**
 * Agent personality/configuration
 */
export interface AgentPersonality {
  /** Risk tolerance (0 = cautious, 1 = reckless) */
  riskTolerance: number;
  /** Exploration priority (0 = focused, 1 = wandering) */
  explorationTendency: number;
  /** Combat style */
  combatStyle: 'aggressive' | 'defensive' | 'balanced';
  /** Talkativeness (0 = silent, 1 = chatty) */
  talkativeness: number;
  /** Persistence when stuck */
  persistence: number;
}

/**
 * Default personality
 */
export const DEFAULT_PERSONALITY: AgentPersonality = {
  riskTolerance: 0.5,
  explorationTendency: 0.5,
  combatStyle: 'balanced',
  talkativeness: 0.3,
  persistence: 0.7,
};

// ============================================
// Agent Statistics
// ============================================

/**
 * Statistics collected during agent run
 */
export interface AgentStats {
  /** Total commands executed */
  totalCommands: number;
  /** Successful commands */
  successfulCommands: number;
  /** Failed commands */
  failedCommands: number;
  /** Rooms visited */
  roomsVisited: Set<string>;
  /** NPCs encountered */
  npcsEncountered: Set<string>;
  /** Items collected */
  itemsCollected: number;
  /** Combat encounters */
  combatEncounters: number;
  /** Quests completed */
  questsCompleted: number;
  /** Total turns taken */
  totalTurns: number;
  /** Time spent (ms) */
  duration: number;
  /** Commands per minute */
  commandsPerMinute: number;
  /** LLM calls made */
  llmCalls: number;
  /** Rule-based decisions */
  ruleBasedDecisions: number;
}