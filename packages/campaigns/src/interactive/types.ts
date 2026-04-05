/**
 * Types for Interactive Campaign Generation
 *
 * These types support hybrid campaign generation where:
 * 1. Base structure is generated upfront (world, regions, quest framework)
 * 2. Content gaps can be filled at runtime based on story progression
 */

import type { CampaignNPC, CampaignLocation, QuestObjective } from '../built-in/Campaign';

// ============================================
// Extension Trigger Types
// ============================================

/**
 * Types of triggers that can activate runtime content generation
 */
export type ExtensionTriggerType =
  | 'objective-completed'  // When a quest objective is completed
  | 'story-event'          // When a story event occurs (e.g., "dragon_defeated")
  | 'player-choice'        // When player makes a significant choice
  | 'time-event'           // When in-game time passes (hour/day markers)
  | 'location-entered';    // When player enters a location for the first time

/**
 * Condition for extension triggers
 */
export interface ExtensionCondition {
  type: ExtensionTriggerType;
  targetId?: string;          // Quest ID, location ID, NPC ID, etc.
  value?: string | number;     // Specific value to match
  negate?: boolean;           // If true, trigger when condition is NOT met
}

/**
 * Hook that triggers content generation at runtime
 */
export interface ExtensionHook {
  id: string;
  trigger: ExtensionCondition;
  enabled: boolean;
  priority: number;           // Higher priority hooks run first
  onTriggered: ExtensionAction;
}

// ============================================
// Extension Actions (What Gets Generated)
// ============================================

/**
 * What action to take when extension is triggered
 */
export interface ExtensionAction {
  type: 'create-room' | 'extend-room' | 'spawn-npc' | 'drop-item' | 'update-quest' | 'narrate';

  // For create-room: new room definition
  newRoom?: Partial<ExtensibleRoom>;

  // For extend-room: room ID and content to append
  roomId?: string;
  descriptionAppend?: string;
  newExits?: ExitDefinition[];

  // For spawn-npc: NPC to create
  newNPC?: Partial<CampaignNPC>;

  // For drop-item: item to create
  newItem?: RuntimeItem;

  // For update-quest: quest modifications
  questId?: string;
  newObjectives?: QuestObjective[];

  // For narrate: narration text
  narration?: string;

  // AI generation config
  useAI?: boolean;
  promptTemplate?: string;
  model?: 'glm-5:cloud' | 'qwen3.5:9b' | 'qwen3.5:27b';
}

/**
 * Exit definition for runtime room creation
 */
export interface ExitDefinition {
  direction: 'north' | 'south' | 'east' | 'west' | 'up' | 'down';
  targetRoomId: string;
  description?: string;
  locked?: boolean;
  key?: string;
}

/**
 * Item that can be dropped at runtime
 */
export interface RuntimeItem {
  id: string;
  name: string;
  description: string;
  type: 'weapon' | 'armor' | 'potion' | 'scroll' | 'quest' | 'misc';
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  quantity?: number;
}

// ============================================
// Extensible Content Types
// ============================================

/**
 * Room that can be extended at runtime
 */
export interface ExtensibleRoom {
  id: string;
  name: string;
  type: 'town' | 'dungeon' | 'wilderness' | 'building' | 'landmark';

  // Base description (static)
  description: string;

  // Extended description (runtime additions)
  extendedDescription?: string;

  // Exits (can be extended)
  exits: ExitDefinition[];

  // NPCs present in this room
  npcs: string[];

  // Items in this room
  items: string[];

  // Whether this room can be extended at runtime
  extensible: boolean;

  // Hooks for runtime generation
  extensionHooks: ExtensionHook[];

  // Generation metadata
  generatedAt?: string;
  generatedBy?: 'ai' | 'manual';
}

/**
 * NPC that can be spawned at runtime
 */
export interface ExtensibleNPC extends CampaignNPC {
  // Whether this NPC can be spawned dynamically
  spawnable: boolean;

  // Conditions for spawning
  spawnConditions?: ExtensionCondition[];

  // Location to spawn at (can be dynamic)
  spawnLocation?: string | 'dynamic';

  // Generation metadata
  generatedAt?: string;
  generatedBy?: 'ai' | 'manual';
}

// ============================================
// Story Context (for Runtime Generation)
// ============================================

/**
 * Record of a player decision
 */
export interface DecisionRecord {
  id: string;
  timestamp: number;
  decision: string;
  outcome: string;
  location: string;
  npcsPresent: string[];
}

/**
 * Narrative flag set during gameplay
 */
export interface NarrativeFlag {
  key: string;
  value: string | number | boolean;
  setAt: number;          // Game time when set
  location: string;       // Where it was set
  source: string;         // What set it (quest ID, NPC ID, etc.)
}

/**
 * Story context provided to AI for context-aware generation
 */
export interface StoryContext {
  // Completed objectives
  completedObjectives: string[];

  // Active quests
  activeQuests: string[];

  // Current location
  currentLocation: string;

  // Player decisions made
  decisions: DecisionRecord[];

  // Narrative state flags
  narrativeFlags: Map<string, NarrativeFlag>;

  // NPCs encountered
  npcsEncountered: string[];

  // Locations visited
  locationsVisited: string[];

  // In-game time
  gameTime: {
    day: number;
    hour: number;
  };

  // Player level for scaling
  playerLevel: number;

  // Party size for encounter scaling
  partySize: number;
}

/**
 * Result of runtime content generation
 */
export interface RuntimeGenerationResult {
  success: boolean;
  content?: ExtensionAction[];
  error?: string;

  // Generation metadata
  duration: number;
  model: string;
  tokensUsed?: number;
}

// ============================================
// Pre-generation Gap Analysis
// ============================================

/**
 * Gap in content that needs to be filled
 */
export interface ContentGap {
  type: 'room-description' | 'npc-dialogue' | 'quest-objective' | 'encounter';
  location: string;          // Where the gap is
  priority: 'critical' | 'high' | 'medium' | 'low';

  // For AI to fill
  prompt: string;
  context: string;

  // Whether already filled
  filled: boolean;
  filledContent?: string;
}

/**
 * Analysis of campaign content gaps
 */
export interface GapAnalysis {
  totalGaps: number;
  criticalGaps: number;
  gapsByType: Map<string, number>;
  gaps: ContentGap[];
}

// ============================================
// Interactive Campaign Generation Options
// ============================================

/**
 * Options for interactive campaign generation
 */
export interface InteractiveGenerationOptions {
  // Whether to fill all gaps upfront (true) or leave some for runtime
  preGenerateAll: boolean;

  // Model to use for generation
  model: 'glm-5:cloud' | 'qwen3.5:9b' | 'qwen3.5:27b';

  // Whether to add extension hooks for runtime generation
  enableRuntimeExtensions: boolean;

  // Types of content that can be generated at runtime
  runtimeContentTypes: ('rooms' | 'descriptions' | 'npcs' | 'items')[];

  // Triggers to enable for runtime generation
  enabledTriggers: ExtensionTriggerType[];

  // Minimum content quality before accepting (1-10)
  qualityThreshold: number;

  // Maximum generation attempts before fallback
  maxRetries: number;
}

/**
 * Default options for interactive generation
 */
export const DEFAULT_INTERACTIVE_OPTIONS: InteractiveGenerationOptions = {
  preGenerateAll: true,
  model: 'glm-5:cloud',
  enableRuntimeExtensions: true,
  runtimeContentTypes: ['rooms', 'descriptions', 'npcs', 'items'],
  enabledTriggers: ['objective-completed', 'player-choice', 'time-event'],
  qualityThreshold: 7,
  maxRetries: 3,
};