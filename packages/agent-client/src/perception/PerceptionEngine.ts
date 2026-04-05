/**
 * Perception Engine for AI Player Agent
 *
 * Parses game state into structured observations that the
 * decision engine can use for action selection.
 */

import type { Game } from '@mudnd/core-engine';
import type { CommandResult } from '@mudnd/shared';
import type { WorldModel } from './WorldModel';
import type {
  AgentObservation,
  AgentState,
  RoomObservation,
  ExitObservation,
  ItemObservation,
  NPCObservation,
  StateChangeObservation,
  CombatantObservation,
} from './ObservationTypes';

/**
 * Options for perception engine
 */
export interface PerceptionEngineOptions {
  /** Whether to track combat state */
  trackCombat?: boolean;
  /** Whether to parse items */
  parseItems?: boolean;
  /** Whether to parse NPCs */
  parseNPCs?: boolean;
}

/**
 * PerceptionEngine - Parses game state into observations
 *
 * @example
 * ```typescript
 * const perception = new PerceptionEngine(game, worldModel);
 *
 * // After a command, get observation
 * const result = game.processCommand('look');
 * const observation = perception.parse(result);
 *
 * console.log(observation.currentRoom.name);
 * console.log(observation.availableExits);
 * ```
 */
export class PerceptionEngine {
  private game: Game;
  private worldModel: WorldModel;
  private options: PerceptionEngineOptions;
  private lastResult: CommandResult | null = null;
  private stuckCounter: number = 0;
  private lastRoomId: string | null = null;

  constructor(game: Game, worldModel: WorldModel, options?: PerceptionEngineOptions) {
    this.game = game;
    this.worldModel = worldModel;
    this.options = {
      trackCombat: true,
      parseItems: true,
      parseNPCs: true,
      ...options,
    };
  }

  /**
   * Parse command result into agent observation
   */
  parse(result: CommandResult): AgentObservation {
    this.lastResult = result;

    // Get current room
    const roomId = this.game.player.currentRoomId;
    const room = roomId ? this.game.world.getRoom(roomId) : null;

    // Track room visits in world model
    if (room) {
      this.worldModel.visitRoom(room.id, room.name, room.description);

      // Track if we moved to a new room
      if (this.lastRoomId !== room.id) {
        this.stuckCounter = 0;
        this.lastRoomId = room.id;
      }
    }

    // Build observation
    const observation: AgentObservation = {
      state: this.determineAgentState(result),
      currentRoom: this.buildRoomObservation(room),
      location: roomId || '',
      lastCommandSuccess: result.success,
      lastCommandMessage: result.message,
      stateChanges: this.parseStateChanges(result.stateChanges),
      availableExits: this.buildExitObservations(room),
      availableItems: this.buildItemObservations(room),
      availableNPCs: this.buildNPCObservations(room),
      hp: this.getPlayerHP(),
      maxHp: this.getPlayerMaxHP(),
      inCombat: false,
      inventory: this.buildInventoryObservations(),
      inventoryCapacity: this.game.player.inventory.capacity,
      inventoryCount: this.game.player.inventory.items.length,
      activeQuests: [], // Would come from campaign state
      completedQuests: [],
      worldKnowledge: this.worldModel.getSummary(),
      isStuck: this.checkStuck(),
      hasUnexploredExits: this.worldModel.getUnexploredExits().length > 0,
      hasGlobalUnexploredExits: this.worldModel.getAllUnexploredExits().length > 0,
      roomsWithUnexploredExits: this.worldModel.getAllUnexploredExits().map(e => e.roomId),
      hasItemsToCollect: this.worldModel.getUncollectedItems().length > 0,
      hasNPCsToTalk: this.worldModel.getUntalkedNPCs().length > 0,
      hasActiveObjectives: false,
      questNeedsGuidance: false,
    };

    return observation;
  }

  /**
   * Determine agent state from game result
   */
  private determineAgentState(result: CommandResult): AgentState {
    // Check if player is dead
    if (this.getPlayerHP() <= 0) {
      return 'dead';
    }

    // Check if in combat (would need combat state tracking)
    // For now, parse from message
    if (result.message.toLowerCase().includes('combat') ||
        result.message.toLowerCase().includes('attack')) {
      return 'in-combat';
    }

    // Check if in dialogue
    if (result.message.includes('says:') ||
        result.message.includes('replies:')) {
      return 'in-dialogue';
    }

    // Check if stuck
    if (this.checkStuck()) {
      return 'stuck';
    }

    return 'exploring';
  }

  /**
   * Build room observation
   */
  private buildRoomObservation(room: any): RoomObservation {
    if (!room) {
      return {
        id: '',
        name: 'Unknown',
        description: '',
        exits: [],
        items: [],
        npcs: [],
        visited: false,
        visitCount: 0,
      };
    }

    const roomKnowledge = this.worldModel.getRoom(room.id);

    return {
      id: room.id,
      name: room.name,
      description: room.description,
      exits: this.buildExitObservations(room),
      items: this.buildItemObservations(room),
      npcs: this.buildNPCObservations(room),
      visited: (roomKnowledge?.visitCount ?? 0) > 0,
      firstVisitedAt: roomKnowledge?.firstVisitedAt,
      lastVisitedAt: roomKnowledge?.lastVisitedAt,
      visitCount: roomKnowledge?.visitCount ?? 0,
    };
  }

  /**
   * Build exit observations
   */
  private buildExitObservations(room: any): ExitObservation[] {
    if (!room) return [];

    const exits: ExitObservation[] = [];
    const roomId = room.id;

    for (const exit of room.exits) {
      const direction = exit.direction;
      const exitKnowledge = this.worldModel.getRoom(roomId)?.exits.get(direction);

      exits.push({
        direction: String(direction),
        destinationId: exit.targetRoomId,
        used: exitKnowledge?.used ?? false,
        description: exit.description,
        blocked: exitKnowledge?.blocked ?? false,
      });

      // Record exit in world model
      this.worldModel.recordExit(roomId, String(direction), exit.targetRoomId);
    }

    return exits;
  }

  /**
   * Build item observations
   */
  private buildItemObservations(room: any): ItemObservation[] {
    if (!room || !this.options.parseItems) return [];

    const items: ItemObservation[] = [];

    for (const item of room.items) {
      items.push({
        id: item.id,
        name: item.name,
        description: item.description,
        type: undefined,
        takeable: true,
        examined: false,
      });

      // Record in world model
      this.worldModel.recordItem(item.id, item.name, room.id);
    }

    return items;
  }

  /**
   * Build NPC observations
   */
  private buildNPCObservations(room: any): NPCObservation[] {
    if (!room || !this.options.parseNPCs) return [];

    const npcs: NPCObservation[] = [];

    for (const npc of room.npcs) {
      // Get knowledge about this NPC from world model
      const npcKnowledge = this.worldModel.getNPC(npc.id);

      const observation = {
        id: npc.id,
        name: npc.name,
        description: npc.description,
        hostile: false,
        talked: npcKnowledge?.talked ?? false,
        topicsDiscussed: npcKnowledge?.topicsDiscussed ?? [],
      };

      // Debug: log NPC observation
      if (process.env.DEBUG_NPC) {
        console.log(`[PerceptionEngine] NPC ${npc.id}: talked=${observation.talked}, knowledge=${npcKnowledge ? 'found' : 'not found'}`);
      }

      npcs.push(observation);

      // Record in world model AFTER creating observation
      this.worldModel.recordNPC(npc.id, npc.name, room.id);
    }

    return npcs;
  }

  /**
   * Build inventory observations
   */
  private buildInventoryObservations(): ItemObservation[] {
    return this.game.player.inventory.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      type: undefined,
      examined: false,
    }));
  }

  /**
   * Parse state changes
   */
  private parseStateChanges(changes: any[]): StateChangeObservation[] {
    if (!changes) return [];

    return changes.map((change) => ({
      type: change.type || 'unknown',
      payload: change.payload,
    }));
  }

  /**
   * Get player HP (from D&D character if available)
   */
  private getPlayerHP(): number {
    // This would need to access character HP from session
    // For now, return a default
    return 10;
  }

  /**
   * Get player max HP
   */
  private getPlayerMaxHP(): number {
    return 10;
  }

  /**
   * Check if agent is stuck
   */
  private checkStuck(): boolean {
    // Agent is stuck if:
    // 1. Same room for too many turns
    // 2. Repeated failed commands

    if (this.lastResult && !this.lastResult.success) {
      this.stuckCounter++;
    }

    return this.stuckCounter >= 3;
  }

  /**
   * Reset stuck counter
   */
  resetStuckCounter(): void {
    this.stuckCounter = 0;
  }

  /**
   * Get current observation without parsing
   */
  getCurrentObservation(): AgentObservation | null {
    if (!this.lastResult) return null;
    return this.parse(this.lastResult);
  }
}

export default PerceptionEngine;