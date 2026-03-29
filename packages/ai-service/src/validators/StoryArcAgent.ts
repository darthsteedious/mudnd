/**
 * StoryArcAgent - Story continuity tracker and validator
 *
 * Tracks story events, NPC interactions, quest progress, and location states
 * across sessions to detect contradictions and maintain narrative consistency.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { COHERENCE_CHECK_TEMPLATE } from '../prompts/templates/validation';

/**
 * Types of story events that can be recorded
 */
export type StoryEventType = 'combat' | 'dialogue' | 'quest' | 'discovery' | 'death' | 'travel';

/**
 * A single story event
 */
export interface StoryEvent {
  /** Unique identifier for this event */
  id: string;
  /** Type of event */
  type: StoryEventType;
  /** Human-readable description */
  description: string;
  /** Characters/NPCs involved */
  participants: string[];
  /** Where the event occurred */
  location: string;
  /** When the event occurred */
  timestamp: Date;
  /** Outcomes or effects of the event */
  consequences: string[];
}

/**
 * Record of an interaction with an NPC
 */
export interface Interaction {
  /** When the interaction occurred */
  date: Date;
  /** Summary of the interaction */
  summary: string;
  /** NPC's emotional state during interaction */
  mood: string;
}

/**
 * Memory of an NPC across sessions
 */
export interface NPCMemory {
  /** NPC name */
  name: string;
  /** History of interactions */
  interactions: Interaction[];
  /** Current relationship status */
  relationship: 'friendly' | 'neutral' | 'hostile';
  /** Quests given by this NPC */
  questsGiven: string[];
  /** Whether the NPC is dead */
  killed?: boolean;
  /** When the NPC was killed */
  killedDate?: Date;
  /** How the NPC was killed */
  killedBy?: string;
}

/**
 * Progress tracking for a quest objective
 */
export interface ObjectiveProgress {
  /** Objective identifier */
  id: string;
  /** Objective description */
  description: string;
  /** Whether completed */
  completed: boolean;
}

/**
 * Quest progress tracking
 */
export interface QuestProgress {
  /** Quest identifier */
  id: string;
  /** Quest name */
  name: string;
  /** Current status */
  status: 'not-started' | 'in-progress' | 'completed' | 'failed';
  /** Individual objectives */
  objectives: ObjectiveProgress[];
  /** Quest giver NPC */
  questGiver?: string;
  /** When the quest was accepted */
  acceptedDate?: Date;
  /** When the quest was completed */
  completedDate?: Date;
}

/**
 * State of a location in the world
 */
export interface LocationState {
  /** Location identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Whether the location has been visited */
  visited: boolean;
  /** When first visited */
  visitedDate?: Date;
  /** Whether destroyed */
  destroyed?: boolean;
  /** When destroyed */
  destroyedDate?: Date;
  /** Why/how it was destroyed */
  destroyedReason?: string;
  /** Custom state properties */
  customState?: Record<string, unknown>;
}

/**
 * A story arc tracking all narrative elements
 */
export interface StoryArc {
  /** Unique identifier for this arc */
  id: string;
  /** Name of the story arc */
  name: string;
  /** All recorded events */
  events: StoryEvent[];
  /** NPCs encountered and their memories */
  npcs: Map<string, NPCMemory>;
  /** Active and completed quests */
  quests: Map<string, QuestProgress>;
  /** Known locations and their states */
  locations: Map<string, LocationState>;
  /** When this arc was created */
  createdAt: Date;
  /** When this arc was last updated */
  updatedAt: Date;
}

/**
 * Input for validating story content
 */
export interface StoryArcCheck {
  /** Content to validate */
  content: string;
  /** Current story arc */
  arc: StoryArc;
  /** Proposed action being checked */
  proposedAction: string;
}

/**
 * Types of story validation issues
 */
export type StoryIssueType =
  | 'npc-dead'
  | 'location-destroyed'
  | 'quest-incomplete'
  | 'timeline-violation'
  | 'relationship-contradiction'
  | 'missing-prerequisite'
  | 'state-inconsistency';

/**
 * A detected story continuity issue
 */
export interface StoryIssue {
  /** Type of issue */
  type: StoryIssueType;
  /** Human-readable description */
  description: string;
  /** Severity level */
  severity: 'error' | 'warning' | 'info';
  /** Related entity (NPC, location, quest) */
  entity?: string;
  /** Suggested resolution */
  suggestion?: string;
}

/**
 * Result of story arc validation
 */
export interface StoryArcResult {
  /** Whether the content is approved */
  approved: boolean;
  /** Detected issues */
  issues: StoryIssue[];
  /** Updated story arc after applying changes */
  updatedArc: StoryArc;
  /** Suggestions for fixing issues */
  suggestions: string[];
}

/**
 * StoryArcAgent - Tracks and validates story continuity
 *
 * Maintains narrative consistency across sessions by tracking:
 * - Events and their consequences
 * - NPC states and relationships
 * - Quest progress and prerequisites
 * - Location states (visited, destroyed)
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([COHERENCE_CHECK_TEMPLATE]);
 * const agent = new StoryArcAgent(client, builder);
 *
 * const arc = agent.createArc('main-quest', 'Main Quest Arc');
 * agent.recordEvent(arc, {
 *   id: 'evt-1',
 *   type: 'death',
 *   description: 'Goblin Chief Grishnak was killed',
 *   participants: ['player', 'Grishnak'],
 *   location: 'goblin-camp',
 *   timestamp: new Date(),
 *   consequences: ['Goblin tribe dispersed', 'Treasure found']
 * });
 *
 * const result = await agent.validate({
 *   content: 'Grishnak greets you warmly.',
 *   arc,
 *   proposedAction: 'dialogue with Grishnak'
 * });
 *
 * // result.approved === false (Grishnak is dead)
 * ```
 */
export class StoryArcAgent {
  private readonly client: OllamaClient;
  private readonly builder: PromptBuilder;
  private readonly model: string;

  /**
   * Create a new StoryArcAgent
   *
   * @param client - OllamaClient instance for LLM calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;
  }

  /**
   * Create a new story arc
   *
   * @param id - Unique identifier
   * @param name - Human-readable name
   * @returns New StoryArc instance
   */
  createArc(id: string, name: string): StoryArc {
    const now = new Date();
    return {
      id,
      name,
      events: [],
      npcs: new Map(),
      quests: new Map(),
      locations: new Map(),
      createdAt: now,
      updatedAt: now,
    };
  }

  /**
   * Validate content against story arc continuity
   *
   * @param check - The story arc check input
   * @returns Validation result with issues and updated arc
   */
  async validate(check: StoryArcCheck): Promise<StoryArcResult> {
    const issues: StoryIssue[] = [];
    const updatedArc = { ...check.arc, events: [...check.arc.events] };

    // Check for dead NPC references
    const deadNPCIssues = this.checkDeadNPCs(check.content, check.arc);
    issues.push(...deadNPCIssues);

    // Check for destroyed location references
    const destroyedLocationIssues = this.checkDestroyedLocations(check.content, check.arc);
    issues.push(...destroyedLocationIssues);

    // Check for relationship contradictions
    const relationshipIssues = this.checkRelationships(check.content, check.arc);
    issues.push(...relationshipIssues);

    // Check for quest contradictions
    const questIssues = this.checkQuests(check.content, check.arc);
    issues.push(...questIssues);

    // Use LLM for semantic validation
    try {
      const llmIssues = await this.performLLMValidation(check);
      issues.push(...llmIssues);
    } catch (error) {
      // If LLM fails, continue with only local checks
      console.error('LLM validation failed:', error instanceof Error ? error.message : 'Unknown error');
    }

    // Generate suggestions for all issues
    const suggestions = this.generateSuggestions(issues);

    // Determine if approved (no error-level issues)
    const approved = !issues.some((issue) => issue.severity === 'error');

    return {
      approved,
      issues,
      updatedArc,
      suggestions,
    };
  }

  /**
   * Record a new event in the story arc
   *
   * @param arc - Story arc to update
   * @param event - Event to record
   * @returns Updated story arc
   */
  recordEvent(arc: StoryArc, event: StoryEvent): StoryArc {
    const updatedEvents = [...arc.events, event];

    // Update affected entities
    const updatedNPCs = new Map(arc.npcs);
    const updatedLocations = new Map(arc.locations);

    // Handle death events
    if (event.type === 'death') {
      for (const participant of event.participants) {
        if (updatedNPCs.has(participant)) {
          const npc = updatedNPCs.get(participant)!;
          updatedNPCs.set(participant, {
            ...npc,
            killed: true,
            killedDate: event.timestamp,
            killedBy: event.participants.find((p) => p !== participant),
          });
        }
      }
    }

    // Handle travel events
    if (event.type === 'travel') {
      const locationId = event.location;
      if (updatedLocations.has(locationId)) {
        const loc = updatedLocations.get(locationId)!;
        updatedLocations.set(locationId, {
          ...loc,
          visited: true,
          visitedDate: event.timestamp,
        });
      } else {
        updatedLocations.set(locationId, {
          id: locationId,
          name: locationId,
          visited: true,
          visitedDate: event.timestamp,
        });
      }
    }

    // Handle discovery events
    if (event.type === 'discovery') {
      const locationId = event.location;
      if (!updatedLocations.has(locationId)) {
        updatedLocations.set(locationId, {
          id: locationId,
          name: locationId,
          visited: true,
          visitedDate: event.timestamp,
        });
      }
    }

    // Handle consequences that affect locations
    for (const consequence of event.consequences) {
      if (consequence.toLowerCase().includes('destroyed') || consequence.toLowerCase().includes('ruined')) {
        const locationId = event.location;
        if (updatedLocations.has(locationId)) {
          const loc = updatedLocations.get(locationId)!;
          updatedLocations.set(locationId, {
            ...loc,
            destroyed: true,
            destroyedDate: event.timestamp,
            destroyedReason: consequence,
          });
        }
      }
    }

    return {
      ...arc,
      events: updatedEvents,
      npcs: updatedNPCs,
      locations: updatedLocations,
      updatedAt: new Date(),
    };
  }

  /**
   * Get memory for a specific NPC
   *
   * @param arc - Story arc to search
   * @param npcName - Name of the NPC
   * @returns NPC memory if found, undefined otherwise
   */
  getNPCMemory(arc: StoryArc, npcName: string): NPCMemory | undefined {
    return arc.npcs.get(npcName);
  }

  /**
   * Update relationship with an NPC
   *
   * @param arc - Story arc to update
   * @param npcName - Name of the NPC
   * @param delta - Relationship change (-1 to +1)
   * @returns Updated story arc
   */
  updateNPCRelationship(arc: StoryArc, npcName: string, delta: number): StoryArc {
    const updatedNPCs = new Map(arc.npcs);

    if (updatedNPCs.has(npcName)) {
      const npc = updatedNPCs.get(npcName)!;
      const relationshipValues = { hostile: -1, neutral: 0, friendly: 1 };
      const currentValue = relationshipValues[npc.relationship];
      const newValue = Math.max(-1, Math.min(1, currentValue + delta));

      const newRelationship =
        newValue <= -0.5 ? 'hostile' : newValue >= 0.5 ? 'friendly' : 'neutral';

      updatedNPCs.set(npcName, {
        ...npc,
        relationship: newRelationship,
      });
    } else {
      // Create new NPC memory
      const relationship = delta > 0 ? 'friendly' : delta < 0 ? 'hostile' : 'neutral';
      updatedNPCs.set(npcName, {
        name: npcName,
        interactions: [],
        relationship,
        questsGiven: [],
      });
    }

    return {
      ...arc,
      npcs: updatedNPCs,
      updatedAt: new Date(),
    };
  }

  /**
   * Check if a location is destroyed
   *
   * @param arc - Story arc to check
   * @param locationId - Location identifier
   * @returns True if the location is destroyed
   */
  isLocationDestroyed(arc: StoryArc, locationId: string): boolean {
    const location = arc.locations.get(locationId);
    return location?.destroyed ?? false;
  }

  /**
   * Get quest progress by ID
   *
   * @param arc - Story arc to search
   * @param questId - Quest identifier
   * @returns Quest progress if found, undefined otherwise
   */
  getQuestProgress(arc: StoryArc, questId: string): QuestProgress | undefined {
    return arc.quests.get(questId);
  }

  /**
   * Add a quest to the story arc
   *
   * @param arc - Story arc to update
   * @param quest - Quest to add
   * @returns Updated story arc
   */
  addQuest(arc: StoryArc, quest: QuestProgress): StoryArc {
    const updatedQuests = new Map(arc.quests);
    updatedQuests.set(quest.id, quest);

    return {
      ...arc,
      quests: updatedQuests,
      updatedAt: new Date(),
    };
  }

  /**
   * Update quest progress
   *
   * @param arc - Story arc to update
   * @param questId - Quest identifier
   * @param status - New status
   * @param completedObjectives - Completed objective IDs
   * @returns Updated story arc
   */
  updateQuestProgress(
    arc: StoryArc,
    questId: string,
    status: QuestProgress['status'],
    completedObjectives?: string[]
  ): StoryArc {
    const updatedQuests = new Map(arc.quests);

    if (updatedQuests.has(questId)) {
      const quest = updatedQuests.get(questId)!;

      // Update objective completion
      let objectives = quest.objectives;
      if (completedObjectives) {
        objectives = quest.objectives.map((obj) => ({
          ...obj,
          completed: completedObjectives.includes(obj.id),
        }));
      }

      updatedQuests.set(questId, {
        ...quest,
        status,
        objectives,
        completedDate: status === 'completed' ? new Date() : quest.completedDate,
      });
    }

    return {
      ...arc,
      quests: updatedQuests,
      updatedAt: new Date(),
    };
  }

  /**
   * Add an NPC to the story arc
   *
   * @param arc - Story arc to update
   * @param npc - NPC to add
   * @returns Updated story arc
   */
  addNPC(arc: StoryArc, npc: NPCMemory): StoryArc {
    const updatedNPCs = new Map(arc.npcs);
    updatedNPCs.set(npc.name, npc);

    return {
      ...arc,
      npcs: updatedNPCs,
      updatedAt: new Date(),
    };
  }

  /**
   * Record an interaction with an NPC
   *
   * @param arc - Story arc to update
   * @param npcName - NPC name
   * @param interaction - Interaction to record
   * @returns Updated story arc
   */
  recordInteraction(arc: StoryArc, npcName: string, interaction: Interaction): StoryArc {
    const updatedNPCs = new Map(arc.npcs);

    if (updatedNPCs.has(npcName)) {
      const npc = updatedNPCs.get(npcName)!;
      updatedNPCs.set(npcName, {
        ...npc,
        interactions: [...npc.interactions, interaction],
      });
    } else {
      // Create new NPC with this interaction
      updatedNPCs.set(npcName, {
        name: npcName,
        interactions: [interaction],
        relationship: 'neutral',
        questsGiven: [],
      });
    }

    return {
      ...arc,
      npcs: updatedNPCs,
      updatedAt: new Date(),
    };
  }

  /**
   * Add a location to the story arc
   *
   * @param arc - Story arc to update
   * @param location - Location to add
   * @returns Updated story arc
   */
  addLocation(arc: StoryArc, location: LocationState): StoryArc {
    const updatedLocations = new Map(arc.locations);
    updatedLocations.set(location.id, location);

    return {
      ...arc,
      locations: updatedLocations,
      updatedAt: new Date(),
    };
  }

  /**
   * Mark a location as destroyed
   *
   * @param arc - Story arc to update
   * @param locationId - Location identifier
   * @param reason - Reason for destruction
   * @returns Updated story arc
   */
  destroyLocation(arc: StoryArc, locationId: string, reason: string): StoryArc {
    const updatedLocations = new Map(arc.locations);

    if (updatedLocations.has(locationId)) {
      const location = updatedLocations.get(locationId)!;
      updatedLocations.set(locationId, {
        ...location,
        destroyed: true,
        destroyedDate: new Date(),
        destroyedReason: reason,
      });
    } else {
      updatedLocations.set(locationId, {
        id: locationId,
        name: locationId,
        visited: true,
        destroyed: true,
        destroyedDate: new Date(),
        destroyedReason: reason,
      });
    }

    return {
      ...arc,
      locations: updatedLocations,
      updatedAt: new Date(),
    };
  }

  /**
   * Mark an NPC as killed
   *
   * @param arc - Story arc to update
   * @param npcName - NPC name
   * @param killedBy - Who killed the NPC
   * @returns Updated story arc
   */
  killNPC(arc: StoryArc, npcName: string, killedBy?: string): StoryArc {
    const updatedNPCs = new Map(arc.npcs);

    if (updatedNPCs.has(npcName)) {
      const npc = updatedNPCs.get(npcName)!;
      updatedNPCs.set(npcName, {
        ...npc,
        killed: true,
        killedDate: new Date(),
        killedBy,
      });
    } else {
      // Create NPC record marked as killed
      updatedNPCs.set(npcName, {
        name: npcName,
        interactions: [],
        relationship: 'neutral',
        questsGiven: [],
        killed: true,
        killedDate: new Date(),
        killedBy,
      });
    }

    return {
      ...arc,
      npcs: updatedNPCs,
      updatedAt: new Date(),
    };
  }

  /**
   * Get all events involving a specific NPC
   *
   * @param arc - Story arc to search
   * @param npcName - NPC name
   * @returns Events involving the NPC
   */
  getEventsByNPC(arc: StoryArc, npcName: string): StoryEvent[] {
    return arc.events.filter((event) => event.participants.includes(npcName));
  }

  /**
   * Get all events at a specific location
   *
   * @param arc - Story arc to search
   * @param locationId - Location identifier
   * @returns Events at the location
   */
  getEventsByLocation(arc: StoryArc, locationId: string): StoryEvent[] {
    return arc.events.filter((event) => event.location === locationId);
  }

  /**
   * Get events within a time range
   *
   * @param arc - Story arc to search
   * @param start - Start date
   * @param end - End date
   * @returns Events within the range
   */
  getEventsByDateRange(arc: StoryArc, start: Date, end: Date): StoryEvent[] {
    return arc.events.filter((event) => {
      const eventDate = new Date(event.timestamp);
      return eventDate >= start && eventDate <= end;
    });
  }

  /**
   * Check content for references to dead NPCs
   */
  private checkDeadNPCs(content: string, arc: StoryArc): StoryIssue[] {
    const issues: StoryIssue[] = [];
    const contentLower = content.toLowerCase();

    for (const [name, npc] of arc.npcs) {
      if (npc.killed && contentLower.includes(name.toLowerCase())) {
        // Check if content implies the NPC is alive
        const aliveIndicators = [
          'greets',
          'says',
          'speaks',
          'talks',
          'nods',
          'smiles',
          'stands',
          'walks',
          'attacks',
          'helps',
          'offers',
          'gives',
          'asks',
          'replies',
        ];

        for (const indicator of aliveIndicators) {
          if (contentLower.includes(indicator)) {
            issues.push({
              type: 'npc-dead',
              description: `${name} is dead (killed ${npc.killedDate?.toLocaleDateString() || 'previously'}) and cannot perform actions`,
              severity: 'error',
              entity: name,
              suggestion: `Remove ${name} from the scene or reference their death`,
            });
            break;
          }
        }
      }
    }

    return issues;
  }

  /**
   * Check content for references to destroyed locations
   */
  private checkDestroyedLocations(content: string, arc: StoryArc): StoryIssue[] {
    const issues: StoryIssue[] = [];
    const contentLower = content.toLowerCase();

    for (const [id, location] of arc.locations) {
      if (location.destroyed) {
        // Check both ID and name
        const locationName = location.name.toLowerCase();
        const locationIdLower = id.toLowerCase();

        if (contentLower.includes(locationName) || contentLower.includes(locationIdLower)) {
          // Check if content implies the location is intact
          const intactIndicators = [
            'enter',
            'visit',
            'walk into',
            'stand in',
            'see the',
            'arrive at',
            'explore',
            'find',
          ];

          for (const indicator of intactIndicators) {
            if (contentLower.includes(indicator)) {
              issues.push({
                type: 'location-destroyed',
                description: `${location.name} was destroyed (${location.destroyedReason || 'unknown reason'}) and cannot be entered`,
                severity: 'error',
                entity: id,
                suggestion: `Reference the ruins of ${location.name} or change location`,
              });
              break;
            }
          }
        }
      }
    }

    return issues;
  }

  /**
   * Check for relationship contradictions
   */
  private checkRelationships(content: string, arc: StoryArc): StoryIssue[] {
    const issues: StoryIssue[] = [];
    const contentLower = content.toLowerCase();

    for (const [name, npc] of arc.npcs) {
      if (contentLower.includes(name.toLowerCase())) {
        // Check for relationship contradictions
        if (npc.relationship === 'hostile') {
          const friendlyIndicators = ['helps', 'assists', 'friendly', 'allied', 'joins', 'offers help'];
          for (const indicator of friendlyIndicators) {
            if (contentLower.includes(indicator)) {
              issues.push({
                type: 'relationship-contradiction',
                description: `${name} is hostile but content suggests friendly behavior`,
                severity: 'warning',
                entity: name,
                suggestion: `Explain why ${name}'s attitude changed or adjust the relationship`,
              });
              break;
            }
          }
        }

        if (npc.relationship === 'friendly') {
          const hostileIndicators = ['attacks', 'betrays', 'hostile', 'enemy', 'threatens'];
          for (const indicator of hostileIndicators) {
            if (contentLower.includes(indicator)) {
              issues.push({
                type: 'relationship-contradiction',
                description: `${name} is friendly but content suggests hostile behavior`,
                severity: 'warning',
                entity: name,
                suggestion: `Explain why ${name}'s attitude changed or adjust the relationship`,
              });
              break;
            }
          }
        }
      }
    }

    return issues;
  }

  /**
   * Check for quest contradictions
   */
  private checkQuests(content: string, arc: StoryArc): StoryIssue[] {
    const issues: StoryIssue[] = [];

    for (const [questId, quest] of arc.quests) {
      // Check if content references completing a quest that's already completed or failed
      if (quest.status === 'completed') {
        const contentLower = content.toLowerCase();
        const questNameLower = quest.name.toLowerCase();

        if (contentLower.includes(questNameLower)) {
          const startIndicators = ['accept', 'begin', 'start', 'undertake'];
          for (const indicator of startIndicators) {
            if (contentLower.includes(indicator)) {
              issues.push({
                type: 'quest-incomplete',
                description: `Quest "${quest.name}" is already completed`,
                severity: 'warning',
                entity: questId,
                suggestion: `Reference a different quest or acknowledge the completion`,
              });
              break;
            }
          }
        }
      }

      // Check if content references quest rewards that haven't been earned
      if (quest.status === 'in-progress') {
        const contentLower = content.toLowerCase();
        const questNameLower = quest.name.toLowerCase();

        if (contentLower.includes(questNameLower)) {
          const rewardIndicators = ['reward', 'payment', 'gold received', 'quest complete'];
          for (const indicator of rewardIndicators) {
            if (contentLower.includes(indicator)) {
              // Check if all objectives are complete
              const allComplete = quest.objectives.every((obj) => obj.completed);
              if (!allComplete) {
                issues.push({
                  type: 'quest-incomplete',
                  description: `Quest "${quest.name}" is not yet complete - objectives remaining`,
                  severity: 'warning',
                  entity: questId,
                  suggestion: `Complete remaining objectives before granting rewards`,
                });
              }
              break;
            }
          }
        }
      }
    }

    return issues;
  }

  /**
   * Perform LLM-based validation for semantic issues
   */
  private async performLLMValidation(check: StoryArcCheck): Promise<StoryIssue[]> {
    try {
      const arcSummary = this.summarizeArc(check.arc);

      const { system, prompt } = this.builder.build({
        templateId: COHERENCE_CHECK_TEMPLATE.id,
        variables: {
          content: check.content,
          worldContext: arcSummary,
          previousEvents: check.arc.events.slice(-5).map((e) => e.description).join('\n'),
        },
      });

      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.3,
        },
      });

      return this.parseLLMIssues(response.response);
    } catch {
      return [];
    }
  }

  /**
   * Parse LLM response for story issues
   */
  private parseLLMIssues(response: string): StoryIssue[] {
    const issues: StoryIssue[] = [];

    // Look for contradiction markers
    const contradictionPattern = /\*\*CONTRADICTION[:\s]*\*\*[:\s]*([^\n]+)/gi;
    let match;
    while ((match = contradictionPattern.exec(response)) !== null) {
      issues.push({
        type: 'timeline-violation',
        description: match[1].trim(),
        severity: 'error',
      });
    }

    // Look for inconsistency markers
    const inconsistencyPattern = /\*\*INCONSISTENCY[:\s]*\*\*[:\s]*([^\n]+)/gi;
    while ((match = inconsistencyPattern.exec(response)) !== null) {
      issues.push({
        type: 'state-inconsistency',
        description: match[1].trim(),
        severity: 'warning',
      });
    }

    // Look for issue markers
    const issuePattern = /\*\*ISSUE[:\s]*\*\*[:\s]*([^\n]+)/gi;
    while ((match = issuePattern.exec(response)) !== null) {
      issues.push({
        type: 'missing-prerequisite',
        description: match[1].trim(),
        severity: 'info',
      });
    }

    return issues;
  }

  /**
   * Generate a text summary of the story arc
   */
  private summarizeArc(arc: StoryArc): string {
    const summary: string[] = [];

    summary.push(`Story Arc: ${arc.name}`);
    summary.push(`Events recorded: ${arc.events.length}`);

    // Summarize NPCs
    const deadNPCs = Array.from(arc.npcs.values())
      .filter((npc) => npc.killed)
      .map((npc) => npc.name);
    if (deadNPCs.length > 0) {
      summary.push(`Dead NPCs: ${deadNPCs.join(', ')}`);
    }

    // Summarize locations
    const destroyedLocations = Array.from(arc.locations.values())
      .filter((loc) => loc.destroyed)
      .map((loc) => loc.name);
    if (destroyedLocations.length > 0) {
      summary.push(`Destroyed locations: ${destroyedLocations.join(', ')}`);
    }

    // Summarize quests
    const completedQuests = Array.from(arc.quests.values())
      .filter((q) => q.status === 'completed')
      .map((q) => q.name);
    if (completedQuests.length > 0) {
      summary.push(`Completed quests: ${completedQuests.join(', ')}`);
    }

    return summary.join('\n');
  }

  /**
   * Generate suggestions for fixing issues
   */
  private generateSuggestions(issues: StoryIssue[]): string[] {
    return issues.map((issue) => {
      switch (issue.type) {
        case 'npc-dead':
          return `The NPC "${issue.entity}" is dead. ${issue.suggestion || 'Consider using a different NPC or acknowledging their death.'}`;

        case 'location-destroyed':
          return `The location "${issue.entity}" is destroyed. ${issue.suggestion || 'The party cannot visit this location in its current state.'}`;

        case 'relationship-contradiction':
          return `Relationship inconsistency with "${issue.entity}". ${issue.suggestion || 'Explain the attitude change or adjust the NPC state.'}`;

        case 'quest-incomplete':
          return `Quest issue with "${issue.entity}". ${issue.suggestion || 'Check quest status and objectives.'}`;

        case 'timeline-violation':
          return `Timeline issue: ${issue.description}. Review the sequence of events.`;

        case 'state-inconsistency':
          return `State inconsistency: ${issue.description}. Ensure all tracked states are consistent.`;

        case 'missing-prerequisite':
          return `Missing prerequisite: ${issue.description}. Verify all requirements are met.`;

        default:
          return issue.description;
      }
    });
  }
}

export default StoryArcAgent;