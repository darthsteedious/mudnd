/**
 * WorldStateAgent - World state tracker and contradiction preventer
 *
 * Tracks world changes, validates actions against established state,
 * and prevents contradictions in the game world.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';

/**
 * Represents the state of a location in the game world
 */
export interface LocationState {
  /** Unique identifier for the location */
  id: string;
  /** Display name of the location */
  name: string;
  /** Type of location */
  type: 'town' | 'dungeon' | 'wilderness' | 'building';
  /** Current status of the location */
  status: 'intact' | 'damaged' | 'destroyed' | 'altered';
  /** Whether the location has been visited */
  visited: boolean;
  /** Last time the location was visited */
  lastVisited?: Date;
  /** History of changes to this location */
  changes: LocationChange[];
}

/**
 * Records a change to a location
 */
export interface LocationChange {
  /** When the change occurred */
  timestamp: Date;
  /** Description of the change */
  change: string;
  /** Reason for the change */
  reason: string;
}

/**
 * Represents the state of an NPC in the game world
 */
export interface NPCState {
  /** Unique identifier for the NPC */
  id: string;
  /** Display name of the NPC */
  name: string;
  /** Current status of the NPC */
  status: 'alive' | 'dead' | 'missing' | 'transformed';
  /** Current location of the NPC (location ID) */
  location?: string;
  /** Last time the NPC was seen */
  lastSeen?: Date;
  /** Relationships with other entities (entity ID -> relationship description) */
  relationships: Map<string, string>;
}

/**
 * Represents the state of an item in the game world
 */
export interface ItemState {
  /** Unique identifier for the item */
  id: string;
  /** Display name of the item */
  name: string;
  /** Location where the item can be found (location ID or 'inventory') */
  location: string;
  /** Who is holding the item (character ID or NPC ID) */
  holder?: string;
  /** Current status of the item */
  status: 'available' | 'held' | 'destroyed' | 'hidden';
}

/**
 * Represents the state of a quest in the game
 */
export interface QuestState {
  /** Unique identifier for the quest */
  id: string;
  /** Current status of the quest */
  status: 'available' | 'in-progress' | 'completed' | 'failed';
  /** When the quest was started */
  started?: Date;
  /** When the quest was completed */
  completed?: Date;
}

/**
 * Represents game time tracking
 */
export interface GameTime {
  /** Current day in game */
  day: number;
  /** Current hour (0-23) */
  hour: number;
  /** Current minute (0-59) */
  minute: number;
}

/**
 * Represents the complete world state
 */
export interface WorldState {
  /** All locations in the world */
  locations: Map<string, LocationState>;
  /** All NPCs in the world */
  npcs: Map<string, NPCState>;
  /** All items in the world */
  items: Map<string, ItemState>;
  /** All quests in the world */
  quests: Map<string, QuestState>;
  /** Current game time */
  time: GameTime;
}

/**
 * Input for world state validation
 */
export interface WorldStateCheck {
  /** The content being validated */
  content: string;
  /** The proposed action to validate */
  proposedAction: string;
  /** Current world state */
  worldState: WorldState;
}

/**
 * A validation issue found during world state checking
 */
export interface ValidationIssue {
  /** Type of the issue */
  type: 'contradiction' | 'impossible' | 'missing-entity' | 'timeline-violation';
  /** Human-readable description */
  description: string;
  /** Severity of the issue */
  severity: 'error' | 'warning' | 'info';
  /** Entity ID involved in the issue (if applicable) */
  entityId?: string;
}

/**
 * Result of a world state validation
 */
export interface WorldStateResult {
  /** Whether the action is approved (no error-level issues) */
  approved: boolean;
  /** List of detected issues */
  issues: ValidationIssue[];
  /** Updated world state after applying changes */
  updatedState: WorldState;
  /** List of contradictions found */
  contradictions: string[];
}

/**
 * Represents a change to the world state
 */
export interface WorldChange {
  /** Type of change */
  type: 'location-change' | 'npc-change' | 'item-change' | 'time-change' | 'quest-change';
  /** Target entity ID */
  target: string;
  /** Description of the change */
  change: string;
  /** When the change occurred */
  timestamp: Date;
}

/**
 * Represents a game event in the timeline
 */
export interface GameEvent {
  /** Unique identifier for the event */
  id: string;
  /** When the event occurred */
  timestamp: Date;
  /** Game time when event occurred */
  gameTime: GameTime;
  /** Description of the event */
  description: string;
  /** Entities involved in the event */
  entities: string[];
  /** Type of event */
  type: 'location' | 'npc' | 'item' | 'quest' | 'time';
}

/**
 * Parse result from LLM response
 */
interface ParsedValidation {
  approved: boolean;
  issues: ValidationIssue[];
  contradictions: string[];
  changes: WorldChange[];
}

/**
 * WorldStateAgent - Tracks world changes and prevents contradictions
 *
 * Uses LLM to validate proposed actions against world state for:
 * - Location consistency (destroyed buildings can't be visited)
 * - NPC state consistency (dead NPCs can't act)
 * - Item tracking (destroyed/claimed items can't be found)
 * - Quest progression
 * - Timeline coherence
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([WORLD_STATE_CHECK_TEMPLATE]);
 * const agent = new WorldStateAgent(client, builder);
 *
 * const result = await agent.validate({
 *   content: 'The guard says the castle was destroyed yesterday.',
 *   proposedAction: 'Enter the castle',
 *   worldState: initialState,
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues found:', result.issues);
 * }
 * ```
 */
export class WorldStateAgent {
  private readonly client: OllamaClient;
  private readonly builder: PromptBuilder;
  private readonly model: string;
  private readonly eventLog: GameEvent[] = [];
  private eventIdCounter: number = 0;

  /**
   * Create a new WorldStateAgent
   *
   * @param client - OllamaClient instance for LLM calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use for validation (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;
  }

  /**
   * Validate a proposed action against the world state
   *
   * @param check - The validation input
   * @returns WorldStateResult with approval status and updated state
   */
  async validate(check: WorldStateCheck): Promise<WorldStateResult> {
    try {
      // First, perform synchronous checks
      const syncIssues = this.performSyncChecks(check);

      // Build the prompt for LLM validation
      const worldStateSummary = this.summarizeWorldState(check.worldState);
      const { system, prompt } = this.builder.build({
        templateId: 'world-state-check',
        variables: {
          content: check.content,
          proposedAction: check.proposedAction,
          worldStateSummary: JSON.stringify(worldStateSummary, null, 2),
          locations: this.formatLocations(check.worldState),
          npcs: this.formatNPCs(check.worldState),
          items: this.formatItems(check.worldState),
          quests: this.formatQuests(check.worldState),
          time: this.formatTime(check.worldState.time),
        },
      });

      // Call the LLM
      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.3, // Lower temperature for more consistent validation
        },
      });

      // Parse the response
      const parsed = this.parseValidationResponse(response.response);

      // Combine sync issues with LLM-detected issues
      const allIssues = [...syncIssues, ...parsed.issues];

      // Determine approval (no error-level issues)
      const approved = !allIssues.some((issue) => issue.severity === 'error');

      // Apply changes if approved
      let updatedState = check.worldState;
      if (approved && parsed.changes.length > 0) {
        for (const change of parsed.changes) {
          updatedState = this.applyChange(updatedState, change);
        }
      }

      return {
        approved,
        issues: allIssues,
        updatedState,
        contradictions: parsed.contradictions,
      };
    } catch (error) {
      // Return a safe fallback result on error
      return {
        approved: false,
        issues: [
          {
            type: 'contradiction',
            description: `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            severity: 'warning',
          },
        ],
        updatedState: check.worldState,
        contradictions: ['Unable to validate action - please try again'],
      };
    }
  }

  /**
   * Perform synchronous checks that don't require LLM
   */
  private performSyncChecks(check: WorldStateCheck): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    // Check for referenced locations
    const locationRefs = this.extractLocationReferences(check.content);
    for (const locId of locationRefs) {
      if (!this.checkLocationExists(check.worldState, locId)) {
        issues.push({
          type: 'missing-entity',
          description: `Referenced location "${locId}" does not exist in world state`,
          severity: 'warning',
          entityId: locId,
        });
      }
    }

    // Check for referenced NPCs
    const npcRefs = this.extractNPCReferences(check.content);
    for (const npcId of npcRefs) {
      if (!this.checkNPCAlive(check.worldState, npcId)) {
        const npc = check.worldState.npcs.get(npcId);
        issues.push({
          type: 'impossible',
          description: `Referenced NPC "${npcId}" is not alive (status: ${npc?.status || 'unknown'})`,
          severity: 'error',
          entityId: npcId,
        });
      }
    }

    // Check for referenced items
    const itemRefs = this.extractItemReferences(check.content);
    for (const itemId of itemRefs) {
      if (!this.checkItemAvailable(check.worldState, itemId)) {
        const item = check.worldState.items.get(itemId);
        issues.push({
          type: 'impossible',
          description: `Referenced item "${itemId}" is not available (status: ${item?.status || 'unknown'})`,
          severity: 'warning',
          entityId: itemId,
        });
      }
    }

    return issues;
  }

  /**
   * Check if a location exists in the world state
   *
   * @param state - Current world state
   * @param locationId - Location ID to check
   * @returns True if location exists and is accessible
   */
  checkLocationExists(state: WorldState, locationId: string): boolean {
    const location = state.locations.get(locationId);
    if (!location) {
      return false;
    }
    // Destroyed locations may or may not be accessible depending on context
    return location.status !== 'destroyed';
  }

  /**
   * Check if an NPC is alive in the world state
   *
   * @param state - Current world state
   * @param npcId - NPC ID to check
   * @returns True if NPC exists and is alive
   */
  checkNPCAlive(state: WorldState, npcId: string): boolean {
    const npc = state.npcs.get(npcId);
    if (!npc) {
      return false;
    }
    return npc.status === 'alive';
  }

  /**
   * Check if an item is available in the world state
   *
   * @param state - Current world state
   * @param itemId - Item ID to check
   * @returns True if item exists and is available
   */
  checkItemAvailable(state: WorldState, itemId: string): boolean {
    const item = state.items.get(itemId);
    if (!item) {
      return false;
    }
    return item.status === 'available';
  }

  /**
   * Apply a change to the world state
   *
   * @param state - Current world state
   * @param change - Change to apply
   * @returns Updated world state
   */
  applyChange(state: WorldState, change: WorldChange): WorldState {
    // Create deep copies to avoid mutation
    const newState: WorldState = {
      locations: new Map(state.locations),
      npcs: new Map(state.npcs),
      items: new Map(state.items),
      quests: new Map(state.quests),
      time: { ...state.time },
    };

    switch (change.type) {
      case 'location-change':
        this.applyLocationChange(newState, change);
        break;
      case 'npc-change':
        this.applyNPCChange(newState, change);
        break;
      case 'item-change':
        this.applyItemChange(newState, change);
        break;
      case 'quest-change':
        this.applyQuestChange(newState, change);
        break;
      case 'time-change':
        this.applyTimeChange(newState, change);
        break;
    }

    // Record the event
    this.recordEvent(newState, change);

    return newState;
  }

  /**
   * Get the timeline of events from the world state
   *
   * @param state - World state (used for reference)
   * @returns Array of game events in chronological order
   */
  getTimeline(state: WorldState): GameEvent[] {
    // Return events sorted by game time, then timestamp
    return [...this.eventLog].sort((a, b) => {
      // First compare by game day
      if (a.gameTime.day !== b.gameTime.day) {
        return a.gameTime.day - b.gameTime.day;
      }
      // Then by game hour
      if (a.gameTime.hour !== b.gameTime.hour) {
        return a.gameTime.hour - b.gameTime.hour;
      }
      // Then by game minute
      if (a.gameTime.minute !== b.gameTime.minute) {
        return a.gameTime.minute - b.gameTime.minute;
      }
      // Finally by real timestamp
      return a.timestamp.getTime() - b.timestamp.getTime();
    });
  }

  /**
   * Create an empty world state
   */
  static createEmptyState(): WorldState {
    return {
      locations: new Map(),
      npcs: new Map(),
      items: new Map(),
      quests: new Map(),
      time: { day: 1, hour: 8, minute: 0 },
    };
  }

  /**
   * Add a location to world state
   */
  static addLocation(
    state: WorldState,
    location: LocationState
  ): WorldState {
    const newState = {
      ...state,
      locations: new Map(state.locations),
    };
    newState.locations.set(location.id, location);
    return newState;
  }

  /**
   * Add an NPC to world state
   */
  static addNPC(state: WorldState, npc: NPCState): WorldState {
    const newState = {
      ...state,
      npcs: new Map(state.npcs),
    };
    newState.npcs.set(npc.id, npc);
    return newState;
  }

  /**
   * Add an item to world state
   */
  static addItem(state: WorldState, item: ItemState): WorldState {
    const newState = {
      ...state,
      items: new Map(state.items),
    };
    newState.items.set(item.id, item);
    return newState;
  }

  /**
   * Add a quest to world state
   */
  static addQuest(state: WorldState, quest: QuestState): WorldState {
    const newState = {
      ...state,
      quests: new Map(state.quests),
    };
    newState.quests.set(quest.id, quest);
    return newState;
  }

  // Private helper methods

  /**
   * Apply a location change to the world state
   */
  private applyLocationChange(state: WorldState, change: WorldChange): void {
    const location = state.locations.get(change.target);
    if (location) {
      const updatedLocation: LocationState = {
        ...location,
        changes: [
          ...location.changes,
          {
            timestamp: change.timestamp,
            change: change.change,
            reason: change.change,
          },
        ],
      };

      // Parse status changes
      if (change.change.includes('destroyed')) {
        updatedLocation.status = 'destroyed';
      } else if (change.change.includes('damaged')) {
        updatedLocation.status = 'damaged';
      } else if (change.change.includes('altered') || change.change.includes('changed')) {
        updatedLocation.status = 'altered';
      }

      if (change.change.includes('visited') || change.change.includes('entered')) {
        updatedLocation.visited = true;
        updatedLocation.lastVisited = change.timestamp;
      }

      state.locations.set(change.target, updatedLocation);
    }
  }

  /**
   * Apply an NPC change to the world state
   */
  private applyNPCChange(state: WorldState, change: WorldChange): void {
    const npc = state.npcs.get(change.target);
    if (npc) {
      const updatedNPC: NPCState = {
        ...npc,
        relationships: new Map(npc.relationships),
      };

      // Parse status changes
      if (change.change.includes('died') || change.change.includes('killed')) {
        updatedNPC.status = 'dead';
      } else if (change.change.includes('missing') || change.change.includes('disappeared')) {
        updatedNPC.status = 'missing';
      } else if (change.change.includes('transformed')) {
        updatedNPC.status = 'transformed';
      }

      // Parse location changes
      const locationMatch = change.change.match(/moved to (.+)|relocated to (.+)/i);
      if (locationMatch) {
        updatedNPC.location = locationMatch[1] || locationMatch[2];
        updatedNPC.lastSeen = change.timestamp;
      }

      state.npcs.set(change.target, updatedNPC);
    }
  }

  /**
   * Apply an item change to the world state
   */
  private applyItemChange(state: WorldState, change: WorldChange): void {
    const item = state.items.get(change.target);
    if (item) {
      const updatedItem: ItemState = { ...item };

      // Parse status changes
      if (change.change.includes('destroyed') || change.change.includes('broken')) {
        updatedItem.status = 'destroyed';
      } else if (change.change.includes('picked up') || change.change.includes('taken')) {
        updatedItem.status = 'held';
        const holderMatch = change.change.match(/by (.+)|by\s+(\w+)/i);
        if (holderMatch) {
          updatedItem.holder = holderMatch[1] || holderMatch[2];
        }
      } else if (change.change.includes('hidden')) {
        updatedItem.status = 'hidden';
      } else if (change.change.includes('dropped') || change.change.includes('placed')) {
        updatedItem.status = 'available';
        updatedItem.holder = undefined;
      }

      // Parse location changes
      const locationMatch = change.change.match(/moved to (.+)|relocated to (.+)/i);
      if (locationMatch) {
        updatedItem.location = locationMatch[1] || locationMatch[2];
      }

      state.items.set(change.target, updatedItem);
    }
  }

  /**
   * Apply a quest change to the world state
   */
  private applyQuestChange(state: WorldState, change: WorldChange): void {
    const quest = state.quests.get(change.target);
    if (quest) {
      const updatedQuest: QuestState = { ...quest };

      if (change.change.includes('started') || change.change.includes('accepted')) {
        updatedQuest.status = 'in-progress';
        updatedQuest.started = change.timestamp;
      } else if (change.change.includes('completed')) {
        updatedQuest.status = 'completed';
        updatedQuest.completed = change.timestamp;
      } else if (change.change.includes('failed')) {
        updatedQuest.status = 'failed';
        updatedQuest.completed = change.timestamp;
      }

      state.quests.set(change.target, updatedQuest);
    }
  }

  /**
   * Apply a time change to the world state
   */
  private applyTimeChange(state: WorldState, change: WorldChange): void {
    // Parse time changes like "advanced 1 day" or "time is now 14:30"
    const dayMatch = change.change.match(/(\d+) day(s)?/i);
    const hourMatch = change.change.match(/(\d+) hour(s)?/i);
    const minuteMatch = change.change.match(/(\d+) minute(s)?/i);
    const timeMatch = change.change.match(/time (is )?now (\d+):(\d+)/i);

    if (timeMatch) {
      state.time.hour = parseInt(timeMatch[2], 10);
      state.time.minute = parseInt(timeMatch[3], 10);
    } else {
      if (dayMatch) {
        state.time.day += parseInt(dayMatch[1], 10);
      }
      if (hourMatch) {
        state.time.hour += parseInt(hourMatch[1], 10);
        // Handle hour overflow
        while (state.time.hour >= 24) {
          state.time.hour -= 24;
          state.time.day++;
        }
      }
      if (minuteMatch) {
        state.time.minute += parseInt(minuteMatch[1], 10);
        // Handle minute overflow
        while (state.time.minute >= 60) {
          state.time.minute -= 60;
          state.time.hour++;
          if (state.time.hour >= 24) {
            state.time.hour = 0;
            state.time.day++;
          }
        }
      }
    }
  }

  /**
   * Record an event in the event log
   */
  private recordEvent(state: WorldState, change: WorldChange): void {
    const event: GameEvent = {
      id: `event-${++this.eventIdCounter}`,
      timestamp: change.timestamp,
      gameTime: { ...state.time },
      description: change.change,
      entities: [change.target],
      type: change.type.replace('-change', '') as GameEvent['type'],
    };
    this.eventLog.push(event);
  }

  /**
   * Summarize world state for LLM context
   */
  private summarizeWorldState(state: WorldState): Record<string, unknown> {
    return {
      locationCount: state.locations.size,
      npcCount: state.npcs.size,
      itemCount: state.items.size,
      questCount: state.quests.size,
      currentTime: this.formatTime(state.time),
      visitedLocations: Array.from(state.locations.values())
        .filter((l) => l.visited)
        .map((l) => l.name),
      aliveNPCs: Array.from(state.npcs.values())
        .filter((n) => n.status === 'alive')
        .map((n) => n.name),
      availableItems: Array.from(state.items.values())
        .filter((i) => i.status === 'available')
        .map((i) => i.name),
      activeQuests: Array.from(state.quests.values())
        .filter((q) => q.status === 'in-progress')
        .map((q) => q.id),
    };
  }

  /**
   * Format locations for prompt
   */
  private formatLocations(state: WorldState): string {
    const locations = Array.from(state.locations.values());
    if (locations.length === 0) {
      return 'No locations established.';
    }
    return locations
      .map(
        (l) =>
          `- ${l.name} (${l.id}): ${l.type}, ${l.status}${l.visited ? ', visited' : ''}`
      )
      .join('\n');
  }

  /**
   * Format NPCs for prompt
   */
  private formatNPCs(state: WorldState): string {
    const npcs = Array.from(state.npcs.values());
    if (npcs.length === 0) {
      return 'No NPCs established.';
    }
    return npcs
      .map(
        (n) =>
          `- ${n.name} (${n.id}): ${n.status}${n.location ? `, at ${n.location}` : ''}`
      )
      .join('\n');
  }

  /**
   * Format items for prompt
   */
  private formatItems(state: WorldState): string {
    const items = Array.from(state.items.values());
    if (items.length === 0) {
      return 'No items established.';
    }
    return items
      .map(
        (i) =>
          `- ${i.name} (${i.id}): ${i.status}, located at ${i.location}${i.holder ? `, held by ${i.holder}` : ''}`
      )
      .join('\n');
  }

  /**
   * Format quests for prompt
   */
  private formatQuests(state: WorldState): string {
    const quests = Array.from(state.quests.values());
    if (quests.length === 0) {
      return 'No quests established.';
    }
    return quests.map((q) => `- ${q.id}: ${q.status}`).join('\n');
  }

  /**
   * Format game time for display
   */
  private formatTime(time: GameTime): string {
    const hour = time.hour.toString().padStart(2, '0');
    const minute = time.minute.toString().padStart(2, '0');
    return `Day ${time.day}, ${hour}:${minute}`;
  }

  /**
   * Extract location references from content
   */
  private extractLocationReferences(content: string): string[] {
    // Simple implementation - look for location IDs or names
    const references: string[] = [];
    // This could be enhanced with more sophisticated NLP
    const patterns = [
      /location[:\s]+([\w-]+)/gi,
      /place[:\s]+([\w-]+)/gi,
      /at\s+the\s+([\w-]+)/gi,
      /in\s+the\s+([\w-]+)/gi,
    ];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        references.push(match[1].toLowerCase());
      }
    }
    return [...new Set(references)];
  }

  /**
   * Extract NPC references from content
   */
  private extractNPCReferences(content: string): string[] {
    const references: string[] = [];
    const patterns = [
      /npc[:\s]+([\w-]+)/gi,
      /character[:\s]+([\w-]+)/gi,
      /\b([\w-]+)\s+says/gi,
      /\b([\w-]+)\s+does/gi,
    ];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        references.push(match[1].toLowerCase());
      }
    }
    return [...new Set(references)];
  }

  /**
   * Extract item references from content
   */
  private extractItemReferences(content: string): string[] {
    const references: string[] = [];
    const patterns = [
      /item[:\s]+([\w-]+)/gi,
      /object[:\s]+([\w-]+)/gi,
      /\bpick up\s+([\w-]+)/gi,
      /\btake\s+the\s+([\w-]+)/gi,
    ];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        references.push(match[1].toLowerCase());
      }
    }
    return [...new Set(references)];
  }

  /**
   * Parse the LLM validation response
   */
  private parseValidationResponse(response: string): ParsedValidation {
    const issues: ValidationIssue[] = [];
    const contradictions: string[] = [];
    const changes: WorldChange[] = [];

    // Look for contradiction markers
    const contradictionPatterns = [
      /\*\*CONTRADICTION[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /CONTRADICTION[:\s]+([^\n]+)/gi,
      /\*\*IMPOSSIBLE[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /IMPOSSIBLE[:\s]+([^\n]+)/gi,
    ];

    for (const pattern of contradictionPatterns) {
      let match;
      while ((match = pattern.exec(response)) !== null) {
        const description = match[1].trim();
        if (description) {
          contradictions.push(description);
          issues.push({
            type: 'contradiction',
            description,
            severity: 'error',
          });
        }
      }
    }

    // Look for timeline violations
    const timelinePatterns = [
      /\*\*TIMELINE\s*VIOLATION[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /TIMELINE\s*VIOLATION[:\s]+([^\n]+)/gi,
      /\*\*TIMELINE\s*ERROR[:\s]*\*\*[:\s]*([^\n]+)/gi,
    ];

    for (const pattern of timelinePatterns) {
      let match;
      while ((match = pattern.exec(response)) !== null) {
        const description = match[1].trim();
        if (description) {
          issues.push({
            type: 'timeline-violation',
            description,
            severity: 'error',
          });
        }
      }
    }

    // Look for missing entities
    const missingPatterns = [
      /\*\*MISSING[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /MISSING[:\s]+([^\n]+)/gi,
      /\*\*NOT FOUND[:\s]*\*\*[:\s]*([^\n]+)/gi,
    ];

    for (const pattern of missingPatterns) {
      let match;
      while ((match = pattern.exec(response)) !== null) {
        const description = match[1].trim();
        if (description) {
          issues.push({
            type: 'missing-entity',
            description,
            severity: 'warning',
          });
        }
      }
    }

    // Look for changes
    const changePatterns = [
      /\*\*CHANGE[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /CHANGE[:\s]+([^\n]+)/gi,
      /\*\*UPDATE[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /UPDATE[:\s]+([^\n]+)/gi,
    ];

    for (const pattern of changePatterns) {
      let match;
      while ((match = pattern.exec(response)) !== null) {
        const description = match[1].trim();
        if (description) {
          // Determine change type
          let changeType: WorldChange['type'] = 'npc-change';
          if (description.toLowerCase().includes('location')) {
            changeType = 'location-change';
          } else if (description.toLowerCase().includes('item')) {
            changeType = 'item-change';
          } else if (description.toLowerCase().includes('time')) {
            changeType = 'time-change';
          } else if (description.toLowerCase().includes('quest')) {
            changeType = 'quest-change';
          }

          changes.push({
            type: changeType,
            target: description.split(' ')[0], // Simple extraction
            change: description,
            timestamp: new Date(),
          });
        }
      }
    }

    // Determine approval
    const approved = !issues.some((i) => i.severity === 'error');

    return { approved, issues, contradictions, changes };
  }
}

export default WorldStateAgent;