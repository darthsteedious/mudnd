/**
 * CampaignState - Track player progress in campaign
 *
 * Manages quest completion, visited locations, NPC relationships,
 * inventory state, game time, and player choices.
 */

import { QuestLine, QuestChapter } from '../built-in/Campaign';

/**
 * State of an NPC relationship
 */
export interface NPCRelationshipState {
  /** NPC identifier */
  npcId: string;
  /** Relationship value from -100 to 100 */
  relationship: number;
  /** Current status with this NPC */
  status: 'unknown' | 'met' | 'friendly' | 'hostile' | 'dead';
  /** Number of interactions */
  interactions: number;
  /** Last interaction date */
  lastInteraction?: Date;
  /** Flags set for this NPC */
  flags: Set<string>;
}

/**
 * Game time tracking
 */
export interface GameTime {
  /** Current day */
  day: number;
  /** Current hour (0-23) */
  hour: number;
  /** Current minute (0-59) */
  minute: number;
  /** Events that have occurred */
  events: GameEvent[];
}

/**
 * A game event with timestamp
 */
export interface GameEvent {
  /** Unique event ID */
  id: string;
  /** Event type */
  type: string;
  /** When the event occurred */
  timestamp: { day: number; hour: number; minute: number };
  /** Event description */
  description: string;
}

/**
 * Campaign statistics
 */
export interface CampaignStats {
  /** Number of quests completed */
  questsCompleted: number;
  /** Number of quests failed */
  questsFailed: number;
  /** Number of NPCs met */
  npcsMet: number;
  /** Number of locations visited */
  locationsVisited: number;
  /** Number of combats won */
  combatsWon: number;
  /** Number of combats lost */
  combatsLost: number;
  /** Number of items collected */
  itemsCollected: number;
  /** Number of secrets found */
  secretsFound: number;
  /** Total play time in minutes */
  playTime: number;
}

/**
 * Quest progress tracking
 */
export interface QuestProgress {
  /** Quest ID */
  questId: string;
  /** Current status */
  status: 'not-started' | 'in-progress' | 'completed' | 'failed';
  /** Completed objectives */
  objectivesCompleted: string[];
  /** When quest was started */
  startedAt?: Date;
  /** When quest was completed */
  completedAt?: Date;
}

/**
 * Internal quest state during gameplay
 */
interface ActiveQuestState {
  questId: string;
  status: 'in-progress' | 'completed' | 'failed';
  objectivesCompleted: string[];
  startedAt: Date;
  completedAt?: Date;
}

/**
 * Campaign state tracking player progress
 */
export interface CampaignState {
  /** Campaign ID */
  campaignId: string;
  /** When the campaign was started */
  startedAt: Date;
  /** When the campaign was last played */
  lastPlayedAt: Date;

  /** Player progress - current chapter */
  currentChapter: string;
  /** Player progress - current location */
  currentLocation: string;
  /** Objectives that have been completed */
  completedObjectives: string[];
  /** Quests that have been completed */
  completedQuests: string[];
  /** Quests that have been failed */
  failedQuests: string[];

  /** World state - locations that have been visited */
  visitedLocations: Set<string>;
  /** World state - secrets that have been discovered */
  discoveredSecrets: Set<string>;
  /** World state - regions that have been unlocked */
  unlockedRegions: Set<string>;

  /** NPC relationships */
  npcRelationships: Map<string, NPCRelationshipState>;
  /** NPC flags */
  npcFlags: Map<string, Set<string>>;

  /** Inventory state - items acquired */
  acquiredItems: Set<string>;
  /** Inventory state - items used */
  usedItems: Set<string>;

  /** Game time */
  gameTime: GameTime;

  /** Choices made (choice_id -> choice_made) */
  choices: Map<string, string>;
  /** Consequences that have occurred */
  consequences: Set<string>;

  /** Statistics */
  stats: CampaignStats;
}

/**
 * Serialized format for persistence
 */
interface SerializedCampaignState {
  campaignId: string;
  startedAt: string;
  lastPlayedAt: string;
  currentChapter: string;
  currentLocation: string;
  completedObjectives: string[];
  completedQuests: string[];
  failedQuests: string[];
  visitedLocations: string[];
  discoveredSecrets: string[];
  unlockedRegions: string[];
  npcRelationships: Array<[string, {
    npcId: string;
    relationship: number;
    status: NPCRelationshipState['status'];
    interactions: number;
    lastInteraction?: string;
    flags: string[];
  }]>;
  npcFlags: Array<[string, string[]]>;
  acquiredItems: string[];
  usedItems: string[];
  gameTime: GameTime;
  choices: Array<[string, string]>;
  consequences: string[];
  stats: CampaignStats;
  activeQuests?: Array<[string, {
    questId: string;
    status: 'in-progress' | 'completed' | 'failed';
    objectivesCompleted: string[];
    startedAt: string;
    completedAt?: string;
  }]>;
}

/**
 * Manager for campaign state operations
 */
export class CampaignStateManager {
  /** Active quest states */
  private activeQuests: Map<string, ActiveQuestState> = new Map();

  /**
   * Create initial state for a new campaign
   */
  createInitialState(campaignId: string): CampaignState {
    const now = new Date();
    return {
      campaignId,
      startedAt: now,
      lastPlayedAt: now,
      currentChapter: 'chapter-1',
      currentLocation: '',
      completedObjectives: [],
      completedQuests: [],
      failedQuests: [],
      visitedLocations: new Set(),
      discoveredSecrets: new Set(),
      unlockedRegions: new Set(),
      npcRelationships: new Map(),
      npcFlags: new Map(),
      acquiredItems: new Set(),
      usedItems: new Set(),
      gameTime: {
        day: 1,
        hour: 8,
        minute: 0,
        events: [],
      },
      choices: new Map(),
      consequences: new Set(),
      stats: {
        questsCompleted: 0,
        questsFailed: 0,
        npcsMet: 0,
        locationsVisited: 0,
        combatsWon: 0,
        combatsLost: 0,
        itemsCollected: 0,
        secretsFound: 0,
        playTime: 0,
      },
    };
  }

  /**
   * Start a quest
   */
  startQuest(state: CampaignState, questId: string): CampaignState {
    if (this.activeQuests.has(questId) || state.completedQuests.includes(questId) || state.failedQuests.includes(questId)) {
      return state; // Quest already started, completed, or failed
    }

    const now = new Date();
    this.activeQuests.set(questId, {
      questId,
      status: 'in-progress',
      objectivesCompleted: [],
      startedAt: now,
    });

    return {
      ...state,
      lastPlayedAt: now,
    };
  }

  /**
   * Complete an objective
   */
  completeObjective(state: CampaignState, objectiveId: string): CampaignState {
    if (state.completedObjectives.includes(objectiveId)) {
      return state; // Already completed
    }

    // Find which quest this objective belongs to and update it
    for (const [questId, questState] of this.activeQuests) {
      if (!questState.objectivesCompleted.includes(objectiveId)) {
        questState.objectivesCompleted.push(objectiveId);
      }
    }

    return {
      ...state,
      completedObjectives: [...state.completedObjectives, objectiveId],
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Complete a quest
   */
  completeQuest(state: CampaignState, questId: string): CampaignState {
    const questState = this.activeQuests.get(questId);
    if (!questState) {
      return state; // Quest not active
    }

    questState.status = 'completed';
    questState.completedAt = new Date();
    this.activeQuests.delete(questId);

    return {
      ...state,
      completedQuests: [...state.completedQuests, questId],
      lastPlayedAt: new Date(),
      stats: {
        ...state.stats,
        questsCompleted: state.stats.questsCompleted + 1,
      },
    };
  }

  /**
   * Fail a quest
   */
  failQuest(state: CampaignState, questId: string): CampaignState {
    const questState = this.activeQuests.get(questId);
    if (!questState) {
      return state; // Quest not active
    }

    questState.status = 'failed';
    questState.completedAt = new Date();
    this.activeQuests.delete(questId);

    return {
      ...state,
      failedQuests: [...state.failedQuests, questId],
      lastPlayedAt: new Date(),
      stats: {
        ...state.stats,
        questsFailed: state.stats.questsFailed + 1,
      },
    };
  }

  /**
   * Get quest progress
   */
  getQuestProgress(state: CampaignState, questId: string): QuestProgress | undefined {
    // Check active quests
    const activeQuest = this.activeQuests.get(questId);
    if (activeQuest) {
      return {
        questId,
        status: activeQuest.status,
        objectivesCompleted: activeQuest.objectivesCompleted,
        startedAt: activeQuest.startedAt,
        completedAt: activeQuest.completedAt,
      };
    }

    // Check completed quests
    if (state.completedQuests.includes(questId)) {
      return {
        questId,
        status: 'completed',
        objectivesCompleted: [],
      };
    }

    // Check failed quests
    if (state.failedQuests.includes(questId)) {
      return {
        questId,
        status: 'failed',
        objectivesCompleted: [],
      };
    }

    // Not started
    return {
      questId,
      status: 'not-started',
      objectivesCompleted: [],
    };
  }

  /**
   * Visit a location
   */
  visitLocation(state: CampaignState, locationId: string): CampaignState {
    if (state.visitedLocations.has(locationId)) {
      return {
        ...state,
        currentLocation: locationId,
        lastPlayedAt: new Date(),
      };
    }

    const visitedLocations = new Set(state.visitedLocations);
    visitedLocations.add(locationId);

    return {
      ...state,
      currentLocation: locationId,
      visitedLocations,
      lastPlayedAt: new Date(),
      stats: {
        ...state.stats,
        locationsVisited: state.stats.locationsVisited + 1,
      },
    };
  }

  /**
   * Check if location was visited
   */
  hasVisited(state: CampaignState, locationId: string): boolean {
    return state.visitedLocations.has(locationId);
  }

  /**
   * Unlock a region
   */
  unlockRegion(state: CampaignState, regionId: string): CampaignState {
    if (state.unlockedRegions.has(regionId)) {
      return state;
    }

    const unlockedRegions = new Set(state.unlockedRegions);
    unlockedRegions.add(regionId);

    return {
      ...state,
      unlockedRegions,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Meet an NPC
   */
  meetNPC(state: CampaignState, npcId: string): CampaignState {
    const existing = state.npcRelationships.get(npcId);
    if (existing) {
      return {
        ...state,
        lastPlayedAt: new Date(),
      };
    }

    const npcRelationships = new Map(state.npcRelationships);
    npcRelationships.set(npcId, {
      npcId,
      relationship: 0,
      status: 'met',
      interactions: 1,
      lastInteraction: new Date(),
      flags: new Set(),
    });

    return {
      ...state,
      npcRelationships,
      lastPlayedAt: new Date(),
      stats: {
        ...state.stats,
        npcsMet: state.stats.npcsMet + 1,
      },
    };
  }

  /**
   * Update NPC relationship
   */
  updateRelationship(state: CampaignState, npcId: string, delta: number): CampaignState {
    let npcState = state.npcRelationships.get(npcId);
    if (!npcState) {
      // Create new relationship if doesn't exist
      npcState = {
        npcId,
        relationship: 0,
        status: 'met',
        interactions: 0,
        flags: new Set(),
      };
    }

    const newRelationship = Math.max(-100, Math.min(100, npcState.relationship + delta));
    const npcRelationships = new Map(state.npcRelationships);
    npcRelationships.set(npcId, {
      ...npcState,
      relationship: newRelationship,
      interactions: npcState.interactions + 1,
      lastInteraction: new Date(),
    });

    return {
      ...state,
      npcRelationships,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Set NPC status
   */
  setNPCStatus(state: CampaignState, npcId: string, status: NPCRelationshipState['status']): CampaignState {
    let npcState = state.npcRelationships.get(npcId);
    if (!npcState) {
      npcState = {
        npcId,
        relationship: 0,
        status: 'unknown',
        interactions: 0,
        flags: new Set(),
      };
    }

    const npcRelationships = new Map(state.npcRelationships);
    npcRelationships.set(npcId, {
      ...npcState,
      status,
      lastInteraction: new Date(),
    });

    return {
      ...state,
      npcRelationships,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Set NPC flag
   */
  setNPCFlag(state: CampaignState, npcId: string, flag: string): CampaignState {
    const npcFlags = new Map(state.npcFlags);
    let flags = npcFlags.get(npcId);
    if (!flags) {
      flags = new Set<string>();
      npcFlags.set(npcId, flags);
    }
    flags.add(flag);

    // Also update in NPC relationship if exists
    const npcRelationships = new Map(state.npcRelationships);
    const npcState = npcRelationships.get(npcId);
    if (npcState) {
      const newFlags = new Set(npcState.flags);
      newFlags.add(flag);
      npcRelationships.set(npcId, {
        ...npcState,
        flags: newFlags,
      });
    }

    return {
      ...state,
      npcFlags,
      npcRelationships,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Acquire an item
   */
  acquireItem(state: CampaignState, itemId: string): CampaignState {
    if (state.acquiredItems.has(itemId)) {
      return state;
    }

    const acquiredItems = new Set(state.acquiredItems);
    acquiredItems.add(itemId);

    return {
      ...state,
      acquiredItems,
      lastPlayedAt: new Date(),
      stats: {
        ...state.stats,
        itemsCollected: state.stats.itemsCollected + 1,
      },
    };
  }

  /**
   * Use an item
   */
  useItem(state: CampaignState, itemId: string): CampaignState {
    if (state.usedItems.has(itemId) || !state.acquiredItems.has(itemId)) {
      return state;
    }

    const usedItems = new Set(state.usedItems);
    usedItems.add(itemId);

    return {
      ...state,
      usedItems,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Check if player has an item
   */
  hasItem(state: CampaignState, itemId: string): boolean {
    return state.acquiredItems.has(itemId) && !state.usedItems.has(itemId);
  }

  /**
   * Advance game time
   */
  advanceTime(state: CampaignState, hours: number, minutes: number): CampaignState {
    let newMinute = state.gameTime.minute + minutes;
    let newHour = state.gameTime.hour + hours;
    let newDay = state.gameTime.day;

    // Carry over minutes to hours
    newHour += Math.floor(newMinute / 60);
    newMinute = newMinute % 60;

    // Carry over hours to days
    newDay += Math.floor(newHour / 24);
    newHour = newHour % 24;

    return {
      ...state,
      gameTime: {
        ...state.gameTime,
        day: newDay,
        hour: newHour,
        minute: newMinute,
      },
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Make a choice
   */
  makeChoice(state: CampaignState, choiceId: string, choice: string): CampaignState {
    const choices = new Map(state.choices);
    choices.set(choiceId, choice);

    return {
      ...state,
      choices,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Get a choice
   */
  getChoice(state: CampaignState, choiceId: string): string | undefined {
    return state.choices.get(choiceId);
  }

  /**
   * Add a consequence
   */
  addConsequence(state: CampaignState, consequenceId: string): CampaignState {
    if (state.consequences.has(consequenceId)) {
      return state;
    }

    const consequences = new Set(state.consequences);
    consequences.add(consequenceId);

    return {
      ...state,
      consequences,
      lastPlayedAt: new Date(),
    };
  }

  /**
   * Check if consequence has occurred
   */
  hasConsequence(state: CampaignState, consequenceId: string): boolean {
    return state.consequences.has(consequenceId);
  }

  /**
   * Serialize state to JSON string
   */
  serialize(state: CampaignState): string {
    const serialized: SerializedCampaignState = {
      campaignId: state.campaignId,
      startedAt: state.startedAt.toISOString(),
      lastPlayedAt: state.lastPlayedAt.toISOString(),
      currentChapter: state.currentChapter,
      currentLocation: state.currentLocation,
      completedObjectives: state.completedObjectives,
      completedQuests: state.completedQuests,
      failedQuests: state.failedQuests,
      visitedLocations: Array.from(state.visitedLocations),
      discoveredSecrets: Array.from(state.discoveredSecrets),
      unlockedRegions: Array.from(state.unlockedRegions),
      npcRelationships: Array.from(state.npcRelationships.entries()).map(([id, rel]) => [
        id,
        {
          npcId: rel.npcId,
          relationship: rel.relationship,
          status: rel.status,
          interactions: rel.interactions,
          lastInteraction: rel.lastInteraction?.toISOString(),
          flags: Array.from(rel.flags),
        },
      ]),
      npcFlags: Array.from(state.npcFlags.entries()).map(([id, flags]) => [id, Array.from(flags)]),
      acquiredItems: Array.from(state.acquiredItems),
      usedItems: Array.from(state.usedItems),
      gameTime: state.gameTime,
      choices: Array.from(state.choices.entries()),
      consequences: Array.from(state.consequences),
      stats: state.stats,
      activeQuests: Array.from(this.activeQuests.entries()).map(([id, quest]) => [
        id,
        {
          questId: quest.questId,
          status: quest.status,
          objectivesCompleted: quest.objectivesCompleted,
          startedAt: quest.startedAt.toISOString(),
          completedAt: quest.completedAt?.toISOString(),
        },
      ]),
    };

    return JSON.stringify(serialized);
  }

  /**
   * Deserialize state from JSON string
   */
  deserialize(data: string): CampaignState {
    const parsed: SerializedCampaignState = JSON.parse(data);

    // Helper to safely convert to array (handles Set objects that were serialized as empty objects)
    const toArray = <T>(value: T[] | object | undefined): T[] => {
      if (Array.isArray(value)) return value;
      if (value && typeof value === 'object') {
        // Handle case where Set was serialized to empty object {}
        return [];
      }
      return [];
    };

    // Helper to safely convert to entries array
    const toEntries = <K, V>(value: [K, V][] | object | undefined): [K, V][] => {
      if (Array.isArray(value)) return value;
      if (value && typeof value === 'object') {
        // Handle case where Map was serialized to empty object {}
        return [];
      }
      return [];
    };

    // Restore active quests (handle missing field for backward compatibility)
    this.activeQuests = new Map(
      toEntries(parsed.activeQuests).map(([id, quest]) => [
        id,
        {
          questId: quest.questId,
          status: quest.status,
          objectivesCompleted: quest.objectivesCompleted,
          startedAt: new Date(quest.startedAt),
          completedAt: quest.completedAt ? new Date(quest.completedAt) : undefined,
        },
      ])
    );

    return {
      campaignId: parsed.campaignId,
      startedAt: new Date(parsed.startedAt),
      lastPlayedAt: new Date(parsed.lastPlayedAt),
      currentChapter: parsed.currentChapter,
      currentLocation: parsed.currentLocation,
      completedObjectives: parsed.completedObjectives ?? [],
      completedQuests: parsed.completedQuests ?? [],
      failedQuests: parsed.failedQuests ?? [],
      visitedLocations: new Set(toArray(parsed.visitedLocations)),
      discoveredSecrets: new Set(toArray(parsed.discoveredSecrets)),
      unlockedRegions: new Set(toArray(parsed.unlockedRegions)),
      npcRelationships: new Map(
        toEntries(parsed.npcRelationships).map(([id, rel]) => [
          id,
          {
            npcId: rel.npcId,
            relationship: rel.relationship,
            status: rel.status,
            interactions: rel.interactions,
            lastInteraction: rel.lastInteraction ? new Date(rel.lastInteraction) : undefined,
            flags: new Set(toArray(rel.flags)),
          },
        ])
      ),
      npcFlags: new Map(toEntries(parsed.npcFlags).map(([id, flags]) => [id, new Set(toArray(flags))])),
      acquiredItems: new Set(toArray(parsed.acquiredItems)),
      usedItems: new Set(toArray(parsed.usedItems)),
      gameTime: parsed.gameTime ?? { day: 1, hour: 8, minute: 0, events: [] },
      choices: new Map(toEntries(parsed.choices)),
      consequences: new Set(toArray(parsed.consequences)),
      stats: parsed.stats ?? {
        questsCompleted: 0,
        questsFailed: 0,
        npcsMet: 0,
        locationsVisited: 0,
        combatsWon: 0,
        combatsLost: 0,
        itemsCollected: 0,
        secretsFound: 0,
        playTime: 0,
      },
    };
  }

  /**
   * Calculate completion percentage
   */
  getCompletionPercentage(state: CampaignState, questLines: QuestLine[]): number {
    if (questLines.length === 0) {
      return 0;
    }

    // Count total objectives across all chapters
    const totalObjectives = questLines.reduce(
      (sum, quest) => {
        // Handle both formats: chapters with objectives, or objectives directly
        const chapters = quest.chapters as QuestChapter[] | undefined;
        if (chapters && Array.isArray(chapters)) {
          return sum + chapters.reduce(
            (chapterSum, chapter) => chapterSum + (chapter.objectives?.length || 0),
            0
          );
        }
        // Legacy format: objectives directly on quest
        const objectives = (quest as unknown as { objectives?: unknown[] }).objectives;
        return sum + (objectives?.length || 0);
      },
      0
    );

    if (totalObjectives === 0) {
      // Fall back to quest completion
      const completedCount = questLines.filter(
        (quest) => state.completedQuests.includes(quest.id)
      ).length;
      return Math.round((completedCount / questLines.length) * 100);
    }

    const completedObjectivesCount = state.completedObjectives.length;
    return Math.round((completedObjectivesCount / totalObjectives) * 100);
  }

  /**
   * Get campaign statistics
   */
  getStats(state: CampaignState): CampaignStats {
    return { ...state.stats };
  }
}

/**
 * Create initial campaign state (convenience function)
 */
export function createCampaignState(campaignId: string): CampaignState {
  const manager = new CampaignStateManager();
  return manager.createInitialState(campaignId);
}

export default CampaignStateManager;