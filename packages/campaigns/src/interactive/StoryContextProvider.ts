/**
 * StoryContextProvider - Maintains story state for context-aware generation
 *
 * Tracks:
 * - Completed objectives
 * - Active quests
 * - Player decisions
 * - Narrative flags
 * - NPCs encountered
 * - Locations visited
 * - Game time
 */

import type {
  StoryContext,
  DecisionRecord,
  NarrativeFlag,
} from './types';

/**
 * Options for StoryContextProvider
 */
export interface StoryContextOptions {
  /** Initial game day */
  initialDay?: number;
  /** Initial game hour */
  initialHour?: number;
  /** Initial player level */
  initialPlayerLevel?: number;
  /** Initial party size */
  initialPartySize?: number;
}

/**
 * Event types that can update story context
 */
export type StoryEventType =
  | 'objective-completed'
  | 'quest-started'
  | 'quest-completed'
  | 'location-entered'
  | 'npc-met'
  | 'item-acquired'
  | 'decision-made'
  | 'flag-set'
  | 'time-passed';

/**
 * Story event data
 */
export interface StoryEvent {
  type: StoryEventType;
  timestamp: number;
  data: StoryEventData;
}

export interface StoryEventData {
  objectiveId?: string;
  questId?: string;
  locationId?: string;
  npcId?: string;
  itemId?: string;
  decision?: string;
  outcome?: string;
  flagKey?: string;
  flagValue?: string | number | boolean;
  source?: string;
  daysPassed?: number;
  hoursPassed?: number;
  npcsPresent?: string[];
}

/**
 * StoryContextProvider - Manages story state for runtime generation
 *
 * @example
 * ```typescript
 * const contextProvider = new StoryContextProvider();
 *
 * // Track events
 * contextProvider.recordObjectiveCompleted('quest-main-obj-1');
 * contextProvider.recordDecision('spare_goblin', 'goblin_becomes_ally');
 * contextProvider.setLocation('dark-cave');
 *
 * // Get current context for AI
 * const context = contextProvider.getContext();
 * const narrativeContext = contextProvider.getNarrativeSummary();
 * ```
 */
export class StoryContextProvider {
  private completedObjectives: Set<string> = new Set();
  private activeQuests: Set<string> = new Set();
  private completedQuests: Set<string> = new Set();
  private currentLocation: string = 'starting-location';
  private decisions: DecisionRecord[] = [];
  private narrativeFlags: Map<string, NarrativeFlag> = new Map();
  private npcsEncountered: Set<string> = new Set();
  private locationsVisited: Set<string> = new Set();
  private gameTime: { day: number; hour: number };
  private playerLevel: number;
  private partySize: number;
  private eventLog: StoryEvent[] = [];

  constructor(options?: StoryContextOptions) {
    this.gameTime = {
      day: options?.initialDay ?? 1,
      hour: options?.initialHour ?? 8,
    };
    this.playerLevel = options?.initialPlayerLevel ?? 1;
    this.partySize = options?.initialPartySize ?? 1;
  }

  // ============================================
  // Event Recording Methods
  // ============================================

  /**
   * Record an objective completion
   */
  recordObjectiveCompleted(objectiveId: string, source?: string): void {
    this.completedObjectives.add(objectiveId);
    this.eventLog.push({
      type: 'objective-completed',
      timestamp: Date.now(),
      data: { objectiveId, source },
    });
  }

  /**
   * Record a quest being started
   */
  recordQuestStarted(questId: string): void {
    this.activeQuests.add(questId);
    this.eventLog.push({
      type: 'quest-started',
      timestamp: Date.now(),
      data: { questId },
    });
  }

  /**
   * Record a quest being completed
   */
  recordQuestCompleted(questId: string): void {
    this.activeQuests.delete(questId);
    this.completedQuests.add(questId);
    this.eventLog.push({
      type: 'quest-completed',
      timestamp: Date.now(),
      data: { questId },
    });
  }

  /**
   * Record entering a location
   */
  recordLocationEntered(locationId: string): void {
    this.currentLocation = locationId;
    this.locationsVisited.add(locationId);
    this.eventLog.push({
      type: 'location-entered',
      timestamp: Date.now(),
      data: { locationId },
    });
  }

  /**
   * Record meeting an NPC
   */
  recordNPCMet(npcId: string, location?: string): void {
    this.npcsEncountered.add(npcId);
    this.eventLog.push({
      type: 'npc-met',
      timestamp: Date.now(),
      data: { npcId, locationId: location || this.currentLocation },
    });
  }

  /**
   * Record a player decision
   */
  recordDecision(
    decision: string,
    outcome: string,
    npcsPresent: string[] = []
  ): void {
    this.decisions.push({
      id: `decision_${Date.now()}`,
      timestamp: Date.now(),
      decision,
      outcome,
      location: this.currentLocation,
      npcsPresent,
    });

    this.eventLog.push({
      type: 'decision-made',
      timestamp: Date.now(),
      data: { decision, outcome, npcsPresent },
    });
  }

  /**
   * Set a narrative flag
   */
  setNarrativeFlag(
    key: string,
    value: string | number | boolean,
    source: string
  ): void {
    this.narrativeFlags.set(key, {
      key,
      value,
      setAt: this.gameTime.day * 24 + this.gameTime.hour,
      location: this.currentLocation,
      source,
    });

    this.eventLog.push({
      type: 'flag-set',
      timestamp: Date.now(),
      data: { flagKey: key, flagValue: value, source },
    });
  }

  /**
   * Advance game time
   */
  advanceTime(days: number = 0, hours: number = 0): void {
    this.gameTime.day += days;
    this.gameTime.hour += hours;

    // Normalize hours overflow
    while (this.gameTime.hour >= 24) {
      this.gameTime.hour -= 24;
      this.gameTime.day++;
    }

    this.eventLog.push({
      type: 'time-passed',
      timestamp: Date.now(),
      data: { daysPassed: days, hoursPassed: hours },
    });
  }

  /**
   * Set player level
   */
  setPlayerLevel(level: number): void {
    this.playerLevel = level;
  }

  /**
   * Set party size
   */
  setPartySize(size: number): void {
    this.partySize = size;
  }

  // ============================================
  // Query Methods
  // ============================================

  /**
   * Check if an objective is completed
   */
  isObjectiveCompleted(objectiveId: string): boolean {
    return this.completedObjectives.has(objectiveId);
  }

  /**
   * Check if a quest is active
   */
  isQuestActive(questId: string): boolean {
    return this.activeQuests.has(questId);
  }

  /**
   * Check if a quest is completed
   */
  isQuestCompleted(questId: string): boolean {
    return this.completedQuests.has(questId);
  }

  /**
   * Check if an NPC has been encountered
   */
  hasEncounteredNPC(npcId: string): boolean {
    return this.npcsEncountered.has(npcId);
  }

  /**
   * Check if a location has been visited
   */
  hasVisitedLocation(locationId: string): boolean {
    return this.locationsVisited.has(locationId);
  }

  /**
   * Get a narrative flag value
   */
  getNarrativeFlag(key: string): string | number | boolean | undefined {
    return this.narrativeFlags.get(key)?.value;
  }

  /**
   * Get the current location
   */
  getCurrentLocation(): string {
    return this.currentLocation;
  }

  /**
   * Get game time
   */
  getGameTime(): { day: number; hour: number } {
    return { ...this.gameTime };
  }

  /**
   * Get recent decisions (last N)
   */
  getRecentDecisions(count: number = 5): DecisionRecord[] {
    return this.decisions.slice(-count);
  }

  // ============================================
  // Context Export Methods
  // ============================================

  /**
   * Get the full story context for AI generation
   */
  getContext(): StoryContext {
    return {
      completedObjectives: Array.from(this.completedObjectives),
      activeQuests: Array.from(this.activeQuests),
      currentLocation: this.currentLocation,
      decisions: [...this.decisions],
      narrativeFlags: new Map(this.narrativeFlags),
      npcsEncountered: Array.from(this.npcsEncountered),
      locationsVisited: Array.from(this.locationsVisited),
      gameTime: { ...this.gameTime },
      playerLevel: this.playerLevel,
      partySize: this.partySize,
    };
  }

  /**
   * Get a condensed narrative summary for AI prompts
   */
  getNarrativeSummary(): string {
    const parts: string[] = [];

    // Current state
    parts.push(`Current Location: ${this.currentLocation}`);
    parts.push(`Time: Day ${this.gameTime.day}, Hour ${this.gameTime.hour}`);
    parts.push(`Player Level: ${this.playerLevel}`);
    parts.push(`Party Size: ${this.partySize}`);

    // Active quests
    if (this.activeQuests.size > 0) {
      parts.push(`Active Quests: ${Array.from(this.activeQuests).join(', ')}`);
    }

    // Recent story beats
    const recentFlags = Array.from(this.narrativeFlags.values())
      .slice(-5)
      .map((f) => `${f.key}=${f.value}`);
    if (recentFlags.length > 0) {
      parts.push(`Story Flags: ${recentFlags.join(', ')}`);
    }

    // Recent decisions
    const recentDecisions = this.decisions.slice(-3).map((d) => d.decision);
    if (recentDecisions.length > 0) {
      parts.push(`Recent Choices: ${recentDecisions.join('; ')}`);
    }

    // Locations explored
    parts.push(`Explored ${this.locationsVisited.size} locations`);
    parts.push(`Met ${this.npcsEncountered.size} NPCs`);

    return parts.join('\n');
  }

  /**
   * Get context for a specific location (for location-aware generation)
   */
  getLocationContext(locationId: string): string {
    const parts: string[] = [];

    const hasVisited = this.hasVisitedLocation(locationId);
    parts.push(`Location: ${locationId}`);
    parts.push(`First Visit: ${!hasVisited}`);

    if (hasVisited) {
      parts.push(`Times Visited: ${this.getVisitCount(locationId)}`);
    }

    // NPCs in this location
    const npcsHere = Array.from(this.npcsEncountered).filter((npc) => {
      // This would need to be enhanced with actual NPC location data
      return true;
    });
    if (npcsHere.length > 0) {
      parts.push(`NPCs Here: ${npcsHere.join(', ')}`);
    }

    return parts.join('\n');
  }

  /**
   * Get context for a quest (for quest-aware generation)
   */
  getQuestContext(questId: string): string {
    const parts: string[] = [];

    parts.push(`Quest: ${questId}`);
    parts.push(`Status: ${this.isQuestActive(questId) ? 'Active' : this.isQuestCompleted(questId) ? 'Completed' : 'Not Started'}`);

    // Related flags
    const relatedFlags = Array.from(this.narrativeFlags.entries())
      .filter(([key]) => key.includes(questId))
      .map(([key, flag]) => `${key}=${flag.value}`);
    if (relatedFlags.length > 0) {
      parts.push(`Quest Flags: ${relatedFlags.join(', ')}`);
    }

    return parts.join('\n');
  }

  // ============================================
  // Persistence Methods
  // ============================================

  /**
   * Export context to JSON for saving
   */
  toJSON(): object {
    return {
      completedObjectives: Array.from(this.completedObjectives),
      activeQuests: Array.from(this.activeQuests),
      completedQuests: Array.from(this.completedQuests),
      currentLocation: this.currentLocation,
      decisions: this.decisions,
      narrativeFlags: Object.fromEntries(this.narrativeFlags),
      npcsEncountered: Array.from(this.npcsEncountered),
      locationsVisited: Array.from(this.locationsVisited),
      gameTime: this.gameTime,
      playerLevel: this.playerLevel,
      partySize: this.partySize,
    };
  }

  /**
   * Import context from JSON
   */
  fromJSON(data: ReturnType<StoryContextProvider['toJSON']>): void {
    this.completedObjectives = new Set(data.completedObjectives);
    this.activeQuests = new Set(data.activeQuests);
    this.completedQuests = new Set(data.completedQuests);
    this.currentLocation = data.currentLocation;
    this.decisions = data.decisions;
    this.narrativeFlags = new Map(Object.entries(data.narrativeFlags));
    this.npcsEncountered = new Set(data.npcsEncountered);
    this.locationsVisited = new Set(data.locationsVisited);
    this.gameTime = data.gameTime;
    this.playerLevel = data.playerLevel;
    this.partySize = data.partySize;
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Get visit count for a location
   */
  private getVisitCount(locationId: string): number {
    return this.eventLog.filter(
      (e) => e.type === 'location-entered' && e.data.locationId === locationId
    ).length;
  }

  /**
   * Clear all state (for testing)
   */
  clear(): void {
    this.completedObjectives.clear();
    this.activeQuests.clear();
    this.completedQuests.clear();
    this.currentLocation = 'starting-location';
    this.decisions = [];
    this.narrativeFlags.clear();
    this.npcsEncountered.clear();
    this.locationsVisited.clear();
    this.gameTime = { day: 1, hour: 8 };
    this.playerLevel = 1;
    this.partySize = 1;
    this.eventLog = [];
  }
}

export default StoryContextProvider;