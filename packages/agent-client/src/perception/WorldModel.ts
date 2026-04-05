/**
 * World Model for AI Player Agent
 *
 * Tracks the agent's knowledge of the game world including:
 * - Rooms discovered and explored
 * - Exits and connections
 * - NPCs encountered
 * - Items found
 */

import type {
  RoomObservation,
  ExitObservation,
  ItemObservation,
  NPCObservation,
  WorldKnowledgeSummary,
} from './ObservationTypes';

/**
 * Room knowledge in world model
 */
interface RoomKnowledge {
  id: string;
  name: string;
  description: string;
  exits: Map<string, ExitKnowledge>;
  items: Map<string, ItemKnowledge>;
  npcs: Map<string, NPCKnowledge>;
  firstVisitedAt?: number;
  lastVisitedAt?: number;
  visitCount: number;
  fullyExplored: boolean;
}

/**
 * Exit knowledge in world model
 */
interface ExitKnowledge {
  direction: string;
  destinationId?: string;
  used: boolean;
  blocked?: boolean;
}

/**
 * Item knowledge in world model
 */
interface ItemKnowledge {
  id: string;
  name: string;
  description?: string;
  type?: string;
  takeable?: boolean;
  examined: boolean;
  lastSeenAt: string; // Room ID
  collected: boolean;
}

/**
 * NPC knowledge in world model
 */
interface NPCKnowledge {
  id: string;
  name: string;
  description?: string;
  hostile?: boolean;
  talked: boolean;
  topicsDiscussed: string[];
  quests?: string[];
  lastSeenAt: string; // Room ID
}

/**
 * World Model - Tracks agent's knowledge of the world
 *
 * @example
 * ```typescript
 * const worldModel = new WorldModel();
 *
 * // Record a room visit
 * worldModel.visitRoom('room-1', 'Dark Cave', 'A dark and ominous cave.');
 *
 * // Record an exit
 * worldModel.recordExit('room-1', 'north', 'room-2');
 *
 * // Get unexplored exits
 * const unexplored = worldModel.getUnexploredExits();
 * ```
 */
export class WorldModel {
  private rooms: Map<string, RoomKnowledge> = new Map();
  private items: Map<string, ItemKnowledge> = new Map();
  private npcs: Map<string, NPCKnowledge> = new Map();
  private currentRoomId: string | null = null;

  // ============================================
  // Room Tracking
  // ============================================

  /**
   * Record visiting a room
   */
  visitRoom(id: string, name: string, description: string): RoomKnowledge {
    const now = Date.now();
    let room = this.rooms.get(id);

    if (!room) {
      room = {
        id,
        name,
        description,
        exits: new Map(),
        items: new Map(),
        npcs: new Map(),
        visitCount: 0,
        fullyExplored: false,
      };
      this.rooms.set(id, room);
    }

    room.visitCount++;
    room.lastVisitedAt = now;

    if (!room.firstVisitedAt) {
      room.firstVisitedAt = now;
    }

    this.currentRoomId = id;
    return room;
  }

  /**
   * Get current room ID
   */
  getCurrentRoomId(): string | null {
    return this.currentRoomId;
  }

  /**
   * Get room by ID
   */
  getRoom(id: string): RoomKnowledge | undefined {
    return this.rooms.get(id);
  }

  /**
   * Get all rooms
   */
  getAllRooms(): RoomKnowledge[] {
    return Array.from(this.rooms.values());
  }

  /**
   * Get all NPCs
   */
  getNPCs(): Map<string, NPCKnowledge> {
    return this.npcs;
  }

  /**
   * Get NPC by ID
   */
  getNPC(npcId: string): NPCKnowledge | undefined {
    return this.npcs.get(npcId);
  }

  /**
   * Mark room as fully explored
   */
  markRoomExplored(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.fullyExplored = true;
    }
  }

  // ============================================
  // Exit Tracking
  // ============================================

  /**
   * Record an exit from a room
   */
  recordExit(
    roomId: string,
    direction: string,
    destinationId?: string
  ): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const existingExit = room.exits.get(direction);

    room.exits.set(direction, {
      direction,
      destinationId: destinationId ?? existingExit?.destinationId,
      used: existingExit?.used ?? false,
      blocked: existingExit?.blocked,
    });
  }

  /**
   * Mark exit as used
   */
  markExitUsed(roomId: string, direction: string, destinationId?: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const exit = room.exits.get(direction);
    if (exit) {
      exit.used = true;
      if (destinationId) {
        exit.destinationId = destinationId;
      }
    }
  }

  /**
   * Mark exit as blocked (failed to traverse)
   */
  markExitBlocked(roomId: string, direction: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const exit = room.exits.get(direction);
    if (exit) {
      exit.blocked = true;
    }
  }

  /**
   * Get unexplored exits from a room
   */
  getUnexploredExits(roomId?: string): Array<{ roomId: string; direction: string }> {
    const targetRoomId = roomId ?? this.currentRoomId;
    if (!targetRoomId) return [];

    const room = this.rooms.get(targetRoomId);
    if (!room) return [];

    const unexplored: Array<{ roomId: string; direction: string }> = [];

    for (const [direction, exit] of room.exits) {
      if (!exit.used && !exit.blocked) {
        unexplored.push({ roomId: targetRoomId, direction });
      }
    }

    return unexplored;
  }

  /**
   * Get all unexplored exits in the world
   */
  getAllUnexploredExits(): Array<{ roomId: string; direction: string }> {
    const allUnexplored: Array<{ roomId: string; direction: string }> = [];

    for (const room of this.rooms.values()) {
      for (const [direction, exit] of room.exits) {
        if (!exit.used && !exit.blocked) {
          allUnexplored.push({ roomId: room.id, direction });
        }
      }
    }

    return allUnexplored;
  }

  // ============================================
  // Item Tracking
  // ============================================

  /**
   * Record an item in a room
   */
  recordItem(
    itemId: string,
    name: string,
    roomId: string,
    options?: Partial<ItemKnowledge>
  ): void {
    let item = this.items.get(itemId);

    if (!item) {
      item = {
        id: itemId,
        name,
        lastSeenAt: roomId,
        collected: false,
        examined: false,
        ...options,
      };
      this.items.set(itemId, item);
    } else {
      item.lastSeenAt = roomId;
      Object.assign(item, options);
    }

    // Also add to room
    const room = this.rooms.get(roomId);
    if (room) {
      room.items.set(itemId, item);
    }
  }

  /**
   * Mark item as collected
   */
  markItemCollected(itemId: string): void {
    const item = this.items.get(itemId);
    if (item) {
      item.collected = true;

      // Remove from room
      if (item.lastSeenAt) {
        const room = this.rooms.get(item.lastSeenAt);
        if (room) {
          room.items.delete(itemId);
        }
      }
    }
  }

  /**
   * Get uncollected items in a room
   */
  getUncollectedItems(roomId?: string): ItemKnowledge[] {
    const targetRoomId = roomId ?? this.currentRoomId;
    if (!targetRoomId) return [];

    const room = this.rooms.get(targetRoomId);
    if (!room) return [];

    return Array.from(room.items.values()).filter((item) => !item.collected);
  }

  // ============================================
  // NPC Tracking
  // ============================================

  /**
   * Record an NPC in a room
   */
  recordNPC(
    npcId: string,
    name: string,
    roomId: string,
    options?: Partial<NPCKnowledge>
  ): void {
    let npc = this.npcs.get(npcId);

    if (!npc) {
      npc = {
        id: npcId,
        name,
        lastSeenAt: roomId,
        talked: false,
        topicsDiscussed: [],
        ...options,
      };
      this.npcs.set(npcId, npc);
    } else {
      npc.lastSeenAt = roomId;
      Object.assign(npc, options);
    }

    // Also add to room
    const room = this.rooms.get(roomId);
    if (room) {
      room.npcs.set(npcId, npc);
    }
  }

  /**
   * Mark NPC as talked to
   */
  markNPCTalked(npcId: string, topic?: string): void {
    // Update global NPC map
    const npc = this.npcs.get(npcId);
    if (npc) {
      npc.talked = true;
      if (topic && !npc.topicsDiscussed.includes(topic)) {
        npc.topicsDiscussed.push(topic);
      }
    }

    // Also update room-specific NPC map
    for (const room of this.rooms.values()) {
      const roomNpc = room.npcs.get(npcId);
      if (roomNpc) {
        roomNpc.talked = true;
        if (topic && !roomNpc.topicsDiscussed.includes(topic)) {
          roomNpc.topicsDiscussed.push(topic);
        }
      }
    }
  }

  /**
   * Get untalked NPCs in a room
   */
  getUntalkedNPCs(roomId?: string): NPCKnowledge[] {
    const targetRoomId = roomId ?? this.currentRoomId;
    if (!targetRoomId) return [];

    const room = this.rooms.get(targetRoomId);
    if (!room) return [];

    const allNpcs = Array.from(room.npcs.values());
    const untalked = allNpcs.filter((npc) => !npc.talked);
    return untalked;
  }

  // ============================================
  // Summary and Statistics
  // ============================================

  /**
   * Get world knowledge summary
   */
  getSummary(): WorldKnowledgeSummary {
    const roomsExplored = Array.from(this.rooms.values()).filter(
      (r) => r.fullyExplored
    ).length;

    const knownExits = new Map<string, string[]>();
    for (const room of this.rooms.values()) {
      knownExits.set(
        room.id,
        Array.from(room.exits.keys())
      );
    }

    return {
      roomsDiscovered: this.rooms.size,
      roomsExplored,
      npcsMet: this.npcs.size,
      itemsFound: this.items.size,
      knownExits,
      unexploredAreas: this.getAllUnexploredExits().map((e) => e.roomId),
    };
  }

  /**
   * Get statistics
   */
  getStats(): {
    roomsVisited: number;
    exitsDiscovered: number;
    exitsUsed: number;
    itemsFound: number;
    itemsCollected: number;
    npcsMet: number;
    npcsTalkedTo: number;
  } {
    let exitsDiscovered = 0;
    let exitsUsed = 0;

    for (const room of this.rooms.values()) {
      exitsDiscovered += room.exits.size;
      for (const exit of room.exits.values()) {
        if (exit.used) exitsUsed++;
      }
    }

    return {
      roomsVisited: this.rooms.size,
      exitsDiscovered,
      exitsUsed,
      itemsFound: this.items.size,
      itemsCollected: Array.from(this.items.values()).filter((i) => i.collected).length,
      npcsMet: this.npcs.size,
      npcsTalkedTo: Array.from(this.npcs.values()).filter((n) => n.talked).length,
    };
  }

  /**
   * Clear all knowledge
   */
  clear(): void {
    this.rooms.clear();
    this.items.clear();
    this.npcs.clear();
    this.currentRoomId = null;
  }

  /**
   * Export to JSON for persistence
   */
  toJSON(): object {
    return {
      rooms: Array.from(this.rooms.entries()).map(([id, room]) => ({
        id,
        name: room.name,
        description: room.description,
        exits: Array.from(room.exits.entries()).map(([dir, exit]) => ({
          direction: dir,
          destinationId: exit.destinationId,
          used: exit.used,
        })),
        visitCount: room.visitCount,
        fullyExplored: room.fullyExplored,
      })),
      items: Array.from(this.items.values()),
      npcs: Array.from(this.npcs.values()),
      currentRoomId: this.currentRoomId,
    };
  }
}

export default WorldModel;