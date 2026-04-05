import { World, Room } from '@mudnd/core-engine';
import type { Item, NPC, Exit } from '@mudnd/shared';
import { generateId } from '@mudnd/shared';

/**
 * Types of world changes that can be synchronized
 */
export type WorldChangeType =
  | 'npc_death'
  | 'npc_spawn'
  | 'item_pickup'
  | 'item_drop'
  | 'door_unlock'
  | 'door_lock'
  | 'environment'
  | 'quest';

/**
 * Data payload for different change types
 */
export interface WorldChangeData {
  // NPC changes
  npcId?: string;
  npcName?: string;
  npc?: NPC;

  // Item changes
  itemId?: string;
  itemName?: string;
  item?: Item;
  playerId?: string;

  // Door changes
  exitDirection?: string;
  wasLocked?: boolean;
  keyId?: string;

  // Environment changes
  effectType?: string;
  active?: boolean;
  source?: string;
  description?: string;

  // Quest changes
  questId?: string;
  newState?: string;
}

/**
 * Represents a change to the world state
 */
export interface WorldChange {
  id: string;
  type: WorldChangeType;
  roomId: string;
  data: WorldChangeData;
  timestamp: Date;
  version: number;
  permanent: boolean;
  expiresAt?: Date;
}

/**
 * Options for creating a new world change
 */
export interface CreateChangeOptions {
  type: WorldChangeType;
  roomId: string;
  data: WorldChangeData;
  permanent: boolean;
  durationMs?: number;
}

/**
 * Interface for broadcasting changes to clients
 */
export interface ClientBroadcaster {
  broadcast: (message: BroadcastMessage, clientIds: string[]) => void;
  broadcastToRoom: (message: BroadcastMessage, roomId: string) => void;
  send: (message: BroadcastMessage, clientId: string) => void;
}

/**
 * Message structure for broadcasting
 */
export interface BroadcastMessage {
  type: string;
  change: WorldChange;
}

/**
 * Active environment effect in a room
 */
export interface EnvironmentEffect {
  effectType: string;
  active: boolean;
  source?: string;
  description?: string;
  roomId: string;
  changeId: string;
}

/**
 * Manages world state synchronization across connected clients.
 * Tracks changes, broadcasts to relevant clients, and handles persistence.
 */
export class WorldSync {
  private world: World;
  private broadcaster: ClientBroadcaster;
  private changes: WorldChange[] = [];
  private currentVersion: number = 0;
  private environmentEffects: Map<string, EnvironmentEffect[]> = new Map();
  private questStates: Map<string, Map<string, string>> = new Map(); // playerId -> questId -> state

  constructor(world: World, broadcaster: ClientBroadcaster) {
    this.world = world;
    this.broadcaster = broadcaster;
  }

  /**
   * Record a world change in the change history
   */
  recordChange(change: WorldChange): void {
    // Assign version if not provided
    if (!change.version) {
      change.version = this.getNextVersion();
    }

    // Assign ID if not provided
    if (!change.id) {
      change.id = `change-${generateId()}`;
    }

    // Assign timestamp if not provided
    if (!change.timestamp) {
      change.timestamp = new Date();
    }

    this.changes.push(change);
    this.currentVersion = Math.max(this.currentVersion, change.version);

    // Track environment effects
    if (change.type === 'environment' && change.data.effectType) {
      this.trackEnvironmentEffect(change);
    }
  }

  /**
   * Broadcast a change to specific clients
   */
  broadcastChange(change: WorldChange, affectedClients: string[]): void {
    if (affectedClients.length === 0) {
      return;
    }

    const message: BroadcastMessage = {
      type: 'world_change',
      change
    };

    this.broadcaster.broadcast(message, affectedClients);
  }

  /**
   * Broadcast a change to all clients in a room
   */
  broadcastChangeToRoom(change: WorldChange, roomId: string): void {
    const message: BroadcastMessage = {
      type: 'world_change',
      change
    };

    this.broadcaster.broadcastToRoom(message, roomId);
  }

  /**
   * Get all changes since a specific version, optionally filtered by room
   */
  getChangesSince(version: number, roomId?: string): WorldChange[] {
    let filteredChanges = this.changes.filter(c => c.version > version);

    if (roomId) {
      filteredChanges = filteredChanges.filter(c => c.roomId === roomId);
    }

    return filteredChanges;
  }

  /**
   * Get the current version number
   */
  getCurrentVersion(): number {
    return this.currentVersion;
  }

  /**
   * Get the next version number
   */
  getNextVersion(): number {
    return this.currentVersion + 1;
  }

  /**
   * Get all permanent changes
   */
  getPermanentChanges(): WorldChange[] {
    return this.changes.filter(c => c.permanent);
  }

  /**
   * Get all temporary changes
   */
  getTemporaryChanges(): WorldChange[] {
    return this.changes.filter(c => !c.permanent);
  }

  /**
   * Remove expired temporary changes
   */
  cleanupExpiredChanges(): void {
    const now = new Date();
    this.changes = this.changes.filter(c => {
      if (c.permanent) return true;
      if (!c.expiresAt) return true;
      return c.expiresAt > now;
    });

    // Also clean up environment effects
    this.environmentEffects.forEach((effects, roomId) => {
      const activeEffects = effects.filter(effect => {
        const change = this.changes.find(c => c.id === effect.changeId);
        return change !== undefined;
      });
      this.environmentEffects.set(roomId, activeEffects);
    });
  }

  /**
   * Apply a change to the world state
   */
  applyChangeToWorld(change: WorldChange, world: World): World {
    const room = world.getRoom(change.roomId);
    if (!room) {
      return world;
    }

    switch (change.type) {
      case 'npc_death':
        this.applyNPCDeath(change, room);
        break;
      case 'npc_spawn':
        this.applyNPCSpawn(change, room);
        break;
      case 'item_pickup':
        this.applyItemPickup(change, room);
        break;
      case 'item_drop':
        this.applyItemDrop(change, room);
        break;
      case 'door_unlock':
        this.applyDoorUnlock(change, room);
        break;
      case 'door_lock':
        this.applyDoorLock(change, room);
        break;
      case 'environment':
        this.applyEnvironmentChange(change, room);
        break;
      case 'quest':
        this.applyQuestChange(change);
        break;
    }

    return world;
  }

  /**
   * Revert a change (undo)
   */
  revertChange(change: WorldChange, world: World): World {
    const room = world.getRoom(change.roomId);
    if (!room) {
      return world;
    }

    switch (change.type) {
      case 'npc_death':
        this.revertNPCDeath(change, room);
        break;
      case 'npc_spawn':
        this.revertNPCSpawn(change, room);
        break;
      case 'item_pickup':
        this.revertItemPickup(change, room);
        break;
      case 'item_drop':
        this.revertItemDrop(change, room);
        break;
      case 'door_unlock':
        this.revertDoorUnlock(change, room);
        break;
      case 'door_lock':
        this.revertDoorLock(change, room);
        break;
      case 'environment':
        this.revertEnvironmentChange(change, room);
        break;
      case 'quest':
        this.revertQuestChange(change);
        break;
    }

    return world;
  }

  /**
   * Get active environment effects for a room
   */
  getActiveEnvironmentEffects(roomId: string): EnvironmentEffect[] {
    return this.environmentEffects.get(roomId) ?? [];
  }

  /**
   * Get quest state for a player
   */
  getQuestState(playerId: string, questId: string): string | undefined {
    return this.questStates.get(playerId)?.get(questId);
  }

  /**
   * Create a change object with auto-generated id and version
   */
  createChange(options: CreateChangeOptions): WorldChange {
    const change: WorldChange = {
      id: `change-${generateId()}`,
      type: options.type,
      roomId: options.roomId,
      data: options.data,
      timestamp: new Date(),
      version: this.getNextVersion(),
      permanent: options.permanent
    };

    if (!options.permanent && options.durationMs) {
      change.expiresAt = new Date(Date.now() + options.durationMs);
    }

    return change;
  }

  // Private methods for applying changes

  private applyNPCDeath(change: WorldChange, room: Room): void {
    if (change.data.npcId) {
      room.removeNPC(change.data.npcId);
    }
  }

  private applyNPCSpawn(change: WorldChange, room: Room): void {
    if (change.data.npc) {
      room.addNPC(change.data.npc);
    }
  }

  private applyItemPickup(change: WorldChange, room: Room): void {
    if (change.data.itemId) {
      room.removeItem(change.data.itemId);
    }
  }

  private applyItemDrop(change: WorldChange, room: Room): void {
    if (change.data.item) {
      room.addItem(change.data.item);
    }
  }

  private applyDoorUnlock(change: WorldChange, room: Room): void {
    if (change.data.exitDirection) {
      const exit = room.exits.find(e => e.direction === change.data.exitDirection);
      if (exit) {
        (exit as Exit).locked = false;
      }
    }
  }

  private applyDoorLock(change: WorldChange, room: Room): void {
    if (change.data.exitDirection) {
      const exit = room.exits.find(e => e.direction === change.data.exitDirection);
      if (exit) {
        (exit as Exit).locked = true;
      }
    }
  }

  private applyEnvironmentChange(change: WorldChange, room: Room): void {
    // Environment changes are tracked separately and don't modify room directly
    // They are temporary effects that are tracked in environmentEffects map
    this.trackEnvironmentEffect(change);
  }

  private applyQuestChange(change: WorldChange): void {
    if (change.data.playerId && change.data.questId && change.data.newState) {
      let playerQuests = this.questStates.get(change.data.playerId);
      if (!playerQuests) {
        playerQuests = new Map();
        this.questStates.set(change.data.playerId, playerQuests);
      }
      playerQuests.set(change.data.questId, change.data.newState);
    }
  }

  // Private methods for reverting changes

  private revertNPCDeath(change: WorldChange, room: Room): void {
    if (change.data.npc) {
      room.addNPC(change.data.npc);
    }
  }

  private revertNPCSpawn(change: WorldChange, room: Room): void {
    if (change.data.npcId) {
      room.removeNPC(change.data.npcId);
    }
  }

  private revertItemPickup(change: WorldChange, room: Room): void {
    if (change.data.item) {
      room.addItem(change.data.item);
    }
  }

  private revertItemDrop(change: WorldChange, room: Room): void {
    if (change.data.itemId) {
      room.removeItem(change.data.itemId);
    }
  }

  private revertDoorUnlock(change: WorldChange, room: Room): void {
    if (change.data.exitDirection && change.data.wasLocked !== undefined) {
      const exit = room.exits.find(e => e.direction === change.data.exitDirection);
      if (exit) {
        (exit as Exit).locked = change.data.wasLocked;
      }
    }
  }

  private revertDoorLock(change: WorldChange, room: Room): void {
    if (change.data.exitDirection && change.data.wasLocked !== undefined) {
      const exit = room.exits.find(e => e.direction === change.data.exitDirection);
      if (exit) {
        (exit as Exit).locked = !change.data.wasLocked;
      }
    }
  }

  private revertEnvironmentChange(change: WorldChange, room: Room): void {
    // Remove the environment effect
    const effects = this.environmentEffects.get(change.roomId);
    if (effects) {
      const filtered = effects.filter(e => e.changeId !== change.id);
      this.environmentEffects.set(change.roomId, filtered);
    }
  }

  private revertQuestChange(change: WorldChange): void {
    // Quest changes don't have a simple revert - would need to track previous state
    // For now, we just remove the current state
    if (change.data.playerId && change.data.questId) {
      const playerQuests = this.questStates.get(change.data.playerId);
      if (playerQuests) {
        playerQuests.delete(change.data.questId);
      }
    }
  }

  private trackEnvironmentEffect(change: WorldChange): void {
    if (!change.data.effectType) return;

    const effect: EnvironmentEffect = {
      effectType: change.data.effectType,
      active: change.data.active ?? true,
      source: change.data.source,
      description: change.data.description,
      roomId: change.roomId,
      changeId: change.id
    };

    let effects = this.environmentEffects.get(change.roomId);
    if (!effects) {
      effects = [];
      this.environmentEffects.set(change.roomId, effects);
    }
    effects.push(effect);
  }
}