import {
  ServerMessage,
  SendFunction,
  createPlayerJoinedMessage,
  createPlayerLeftMessage,
} from './types';

/**
 * Client information stored by the RoomManager
 */
interface ClientInfo {
  roomId: string;
  name: string;
}

/**
 * RoomManager handles room-based player tracking and broadcasting.
 *
 * This class manages:
 * - Which clients are in which rooms
 * - Broadcasting messages to all clients in a room
 * - Player movement between rooms with notifications
 */
export class RoomManager {
  /** Maps client ID to their current room and name */
  private clientRooms: Map<string, ClientInfo> = new Map();

  /** Maps room ID to set of client IDs in that room */
  private roomClients: Map<string, Set<string>> = new Map();

  /** Function to send messages to clients */
  private sendFunction: SendFunction | null = null;

  /**
   * Set the function used to send messages to clients
   * @param sendFn - Function that takes clientId and message
   */
  setSendFunction(sendFn: SendFunction): void {
    this.sendFunction = sendFn;
  }

  /**
   * Add a client to a room
   *
   * If the client is already in another room, they will be removed from
   * that room before joining the new one.
   *
   * @param clientId - Unique identifier for the client
   * @param roomId - ID of the room to join
   * @param playerName - Display name for the player
   * @param notifyOthers - Whether to notify other players in the room
   */
  joinRoom(
    clientId: string,
    roomId: string,
    playerName: string,
    notifyOthers: boolean = false
  ): void {
    // Check if client is already in a room
    const currentRoom = this.clientRooms.get(clientId);

    if (currentRoom) {
      // Remove from current room first
      this.removeFromRoom(clientId, currentRoom.roomId);
    }

    // Add to new room
    this.clientRooms.set(clientId, { roomId, name: playerName });

    if (!this.roomClients.has(roomId)) {
      this.roomClients.set(roomId, new Set());
    }
    this.roomClients.get(roomId)!.add(clientId);

    // Notify other players in the room if requested
    if (notifyOthers && this.sendFunction) {
      this.notifyRoomOfJoin(clientId, playerName, roomId);
    }
  }

  /**
   * Remove a client from their current room
   *
   * @param clientId - Unique identifier for the client
   * @param playerName - Display name for the player (for notifications)
   * @param notifyOthers - Whether to notify other players in the room
   */
  leaveRoom(
    clientId: string,
    playerName?: string,
    notifyOthers: boolean = false
  ): void {
    const clientInfo = this.clientRooms.get(clientId);

    if (!clientInfo) {
      return; // Client not in any room
    }

    const { roomId } = clientInfo;
    const name = playerName ?? clientInfo.name;

    // Remove from room
    this.removeFromRoom(clientId, roomId);

    // Notify other players if requested
    if (notifyOthers && this.sendFunction) {
      this.notifyRoomOfLeave(clientId, name, roomId);
    }
  }

  /**
   * Move a client from their current room to a new room
   *
   * This handles the full movement cycle including notifications to both rooms.
   *
   * @param clientId - Unique identifier for the client
   * @param newRoomId - ID of the room to move to
   * @param playerName - Display name for the player
   */
  moveRoom(clientId: string, newRoomId: string, playerName: string): void {
    const clientInfo = this.clientRooms.get(clientId);
    const oldRoomId = clientInfo?.roomId;

    // If in a room with other players, notify them of departure
    if (oldRoomId && this.sendFunction) {
      const clientsInOldRoom = this.roomClients.get(oldRoomId);
      if (clientsInOldRoom && clientsInOldRoom.size > 1) {
        this.notifyRoomOfLeave(clientId, playerName, oldRoomId, clientId);
      }
    }

    // Leave current room if in one
    if (oldRoomId) {
      this.removeFromRoom(clientId, oldRoomId);
    }

    // Join new room
    this.clientRooms.set(clientId, { roomId: newRoomId, name: playerName });

    if (!this.roomClients.has(newRoomId)) {
      this.roomClients.set(newRoomId, new Set());
    }
    this.roomClients.get(newRoomId)!.add(clientId);

    // Notify players in new room of arrival
    if (this.sendFunction) {
      this.notifyRoomOfJoin(clientId, playerName, newRoomId, clientId);
    }
  }

  /**
   * Broadcast a message to all clients in a room
   *
   * @param roomId - ID of the room to broadcast to
   * @param message - Message to send
   * @param excludeClientId - Optional client ID to exclude from broadcast
   */
  broadcastToRoom(
    roomId: string,
    message: ServerMessage,
    excludeClientId?: string
  ): void {
    if (!this.sendFunction) {
      return;
    }

    const clients = this.roomClients.get(roomId);

    if (!clients || clients.size === 0) {
      return;
    }

    for (const clientId of clients) {
      if (clientId !== excludeClientId) {
        this.sendFunction(clientId, message);
      }
    }
  }

  /**
   * Get all client IDs currently in a room
   *
   * @param roomId - ID of the room
   * @returns Array of client IDs in the room
   */
  getClientsInRoom(roomId: string): string[] {
    const clients = this.roomClients.get(roomId);
    return clients ? Array.from(clients) : [];
  }

  /**
   * Get the room ID for a client
   *
   * @param clientId - Unique identifier for the client
   * @returns Room ID if client is in a room, undefined otherwise
   */
  getRoomForClient(clientId: string): string | undefined {
    return this.clientRooms.get(clientId)?.roomId;
  }

  /**
   * Get the player name for a client
   *
   * @param clientId - Unique identifier for the client
   * @returns Player name if known, undefined otherwise
   */
  getClientName(clientId: string): string | undefined {
    return this.clientRooms.get(clientId)?.name;
  }

  /**
   * Get all player names in a room
   *
   * @param roomId - ID of the room
   * @returns Array of player names in the room
   */
  getPlayerNamesInRoom(roomId: string): string[] {
    const clients = this.roomClients.get(roomId);
    if (!clients) {
      return [];
    }

    const names: string[] = [];
    for (const clientId of clients) {
      const name = this.clientRooms.get(clientId)?.name;
      if (name) {
        names.push(name);
      }
    }
    return names;
  }

  /**
   * Check if a room has any clients
   *
   * @param roomId - ID of the room
   * @returns True if room has clients, false otherwise
   */
  hasClientsInRoom(roomId: string): boolean {
    const clients = this.roomClients.get(roomId);
    return clients ? clients.size > 0 : false;
  }

  /**
   * Get the total number of rooms with at least one client
   *
   * @returns Number of active rooms
   */
  getActiveRoomCount(): number {
    let count = 0;
    for (const [, clients] of this.roomClients) {
      if (clients.size > 0) {
        count++;
      }
    }
    return count;
  }

  /**
   * Get the total number of connected clients across all rooms
   *
   * @returns Total number of clients
   */
  getTotalClientCount(): number {
    return this.clientRooms.size;
  }

  /**
   * Clear all rooms and client associations
   */
  clear(): void {
    this.clientRooms.clear();
    this.roomClients.clear();
  }

  /**
   * Remove a client from a room (internal helper)
   */
  private removeFromRoom(clientId: string, roomId: string): void {
    this.clientRooms.delete(clientId);

    const roomClients = this.roomClients.get(roomId);
    if (roomClients) {
      roomClients.delete(clientId);
      // Clean up empty rooms
      if (roomClients.size === 0) {
        this.roomClients.delete(roomId);
      }
    }
  }

  /**
   * Notify all clients in a room about a new player joining
   */
  private notifyRoomOfJoin(
    clientId: string,
    playerName: string,
    roomId: string,
    excludeClientId?: string
  ): void {
    if (!this.sendFunction) return;

    const clients = this.roomClients.get(roomId);
    if (!clients) return;

    const message = createPlayerJoinedMessage(clientId, playerName, roomId);

    for (const otherClientId of clients) {
      if (otherClientId !== excludeClientId && otherClientId !== clientId) {
        this.sendFunction(otherClientId, message);
      }
    }
  }

  /**
   * Notify all clients in a room about a player leaving
   */
  private notifyRoomOfLeave(
    clientId: string,
    playerName: string,
    roomId: string,
    excludeClientId?: string
  ): void {
    if (!this.sendFunction) return;

    const clients = this.roomClients.get(roomId);
    if (!clients) return;

    const message = createPlayerLeftMessage(clientId, playerName, roomId);

    for (const otherClientId of clients) {
      if (otherClientId !== excludeClientId) {
        this.sendFunction(otherClientId, message);
      }
    }
  }
}