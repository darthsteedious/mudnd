/**
 * Observation Types for AI Player Agent
 *
 * Structures for representing game state observations
 * that the agent uses for decision-making.
 */

import type { Item, NPC, Exit } from '@mudnd/shared';
import type { AgentState } from '../action/ActionTypes';

// ============================================
// Room Observation
// ============================================

/**
 * Observed room state
 */
export interface RoomObservation {
  /** Room ID */
  id: string;
  /** Room name */
  name: string;
  /** Room description */
  description: string;
  /** Available exits */
  exits: ExitObservation[];
  /** Items visible in room */
  items: ItemObservation[];
  /** NPCs visible in room */
  npcs: NPCObservation[];
  /** Whether this room has been visited before */
  visited: boolean;
  /** Timestamp of first visit */
  firstVisitedAt?: number;
  /** Timestamp of last visit */
  lastVisitedAt?: number;
  /** Visit count */
  visitCount: number;
}

/**
 * Observed exit
 */
export interface ExitObservation {
  /** Direction (north, south, etc.) */
  direction: string;
  /** Destination room ID (if known) */
  destinationId?: string;
  /** Whether the exit has been used */
  used: boolean;
  /** Description of the exit */
  description?: string;
  /** Whether the exit is locked/blocked */
  blocked?: boolean;
}

/**
 * Observed item
 */
export interface ItemObservation {
  /** Item ID */
  id: string;
  /** Item name */
  name: string;
  /** Item description */
  description?: string;
  /** Item type */
  type?: string;
  /** Whether the item can be taken */
  takeable?: boolean;
  /** Whether the agent has examined this item */
  examined: boolean;
}

/**
 * Observed NPC
 */
export interface NPCObservation {
  /** NPC ID */
  id: string;
  /** NPC name */
  name: string;
  /** NPC description */
  description?: string;
  /** Whether the NPC is hostile */
  hostile?: boolean;
  /** Whether the agent has talked to this NPC */
  talked: boolean;
  /** Topics discussed */
  topicsDiscussed: string[];
  /** Quests given by this NPC */
  quests?: string[];
}

// ============================================
// Agent Observation
// ============================================

/**
 * Complete observation of game state from agent's perspective
 */
export interface AgentObservation {
  // Current game state
  /** Agent's current state */
  state: AgentState;

  /** Current room */
  currentRoom: RoomObservation;

  /** Player's location (room ID) */
  location: string;

  // Last action result
  /** Last command success */
  lastCommandSuccess: boolean;
  /** Last command message */
  lastCommandMessage: string;
  /** State changes from last command */
  stateChanges: StateChangeObservation[];

  // Available actions
  /** Available exits */
  availableExits: ExitObservation[];
  /** Available items to take */
  availableItems: ItemObservation[];
  /** Available NPCs to talk to */
  availableNPCs: NPCObservation[];

  // Player status
  /** Current HP */
  hp: number;
  /** Maximum HP */
  maxHp: number;
  /** Whether player is in combat */
  inCombat: boolean;
  /** Current combat round (if in combat) */
  combatRound?: number;
  /** Whose turn it is (if in combat) */
  combatTurn?: string;
  /** Enemies in combat */
  enemies?: CombatantObservation[];

  // Inventory
  /** Items in inventory */
  inventory: ItemObservation[];
  /** Inventory capacity */
  inventoryCapacity: number;
  /** Current inventory count */
  inventoryCount: number;

  // Quests
  /** Active quests */
  activeQuests: QuestObservation[];
  /** Completed quests */
  completedQuests: string[];

  // Knowledge
  /** World model summary */
  worldKnowledge: WorldKnowledgeSummary;

  // Flags for decision engine
  /** Agent appears stuck (repeating actions, no progress) */
  isStuck: boolean;
  /** Agent has unexplored exits in current room */
  hasUnexploredExits: boolean;
  /** Agent has unexplored exits anywhere in the world */
  hasGlobalUnexploredExits: boolean;
  /** List of rooms with unexplored exits */
  roomsWithUnexploredExits: string[];
  /** Agent has items to collect */
  hasItemsToCollect: boolean;
  /** Agent has NPCs to talk to */
  hasNPCsToTalk: boolean;
  /** Agent has active quest objectives */
  hasActiveObjectives: boolean;
  /** Quest needs guidance (unclear next step) */
  questNeedsGuidance: boolean;
}

/**
 * State change observation
 */
export interface StateChangeObservation {
  type: string;
  payload: unknown;
}

/**
 * Combatant observation
 */
export interface CombatantObservation {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  isPlayer: boolean;
  conditions: string[];
}

/**
 * Quest observation
 */
export interface QuestObservation {
  id: string;
  name: string;
  description: string;
  objectives: ObjectiveObservation[];
  completed: boolean;
}

/**
 * Objective observation
 */
export interface ObjectiveObservation {
  id: string;
  description: string;
  type: string;
  target?: string;
  completed: boolean;
}

/**
 * World knowledge summary
 */
export interface WorldKnowledgeSummary {
  /** Total rooms discovered */
  roomsDiscovered: number;
  /** Total rooms explored (all exits checked) */
  roomsExplored: number;
  /** Total NPCs met */
  npcsMet: number;
  /** Total items found */
  itemsFound: number;
  /** Map of known exits by room */
  knownExits: Map<string, string[]>;
  /** Unexplored areas */
  unexploredAreas: string[];
}