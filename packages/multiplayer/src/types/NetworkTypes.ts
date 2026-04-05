/**
 * Core networking types for multiplayer support.
 * Provides types for client-server communication, room broadcasts, and sync events.
 */

import type { Player, Room, CommandResult, GameState } from '@mudnd/shared';

// ============================================================================
// Session Types
// ============================================================================

/**
 * Unique identifier for a client session
 */
export type SessionId = string;

/**
 * Unique identifier for a room
 */
export type RoomId = string;

/**
 * Unique identifier for a player
 */
export type PlayerId = string;

/**
 * Client connection status
 */
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnecting' | 'disconnected';

/**
 * Session metadata for tracking connected clients
 */
export interface SessionMetadata {
  sessionId: SessionId;
  playerId: PlayerId;
  playerName: string;
  currentRoomId: RoomId;
  connectedAt: Date;
  lastActivityAt: Date;
  status: ConnectionStatus;
}

// ============================================================================
// Network Message Types
// ============================================================================

/**
 * Base message types for client-server communication
 */
export type MessageType =
  // Connection lifecycle
  | 'connect'
  | 'disconnect'
  | 'reconnect'
  // Game commands
  | 'command'
  // Game state updates
  | 'state:update'
  | 'state:sync'
  // Room broadcasts
  | 'room:enter'
  | 'room:exit'
  | 'room:message'
  | 'room:describe'
  // Player events
  | 'player:join'
  | 'player:leave'
  | 'player:action'
  // Combat
  | 'combat:start'
  | 'combat:turn'
  | 'combat:end'
  // System
  | 'error'
  | 'ping'
  | 'pong'
  | 'ack';

/**
 * Base network message structure
 */
export interface NetworkMessage<P = unknown> {
  id: string;
  type: MessageType | string;
  payload: P;
  timestamp: Date;
  sessionId?: SessionId;
}

/**
 * Message acknowledgment
 */
export interface MessageAck {
  messageId: string;
  success: boolean;
  error?: string;
  timestamp: Date;
}

// ============================================================================
// Client -> Server Messages
// ============================================================================

/**
 * Client connection request
 */
export interface ConnectMessage {
  type: 'connect';
  payload: {
    playerName: string;
    characterId?: string;
    token?: string;
  };
}

/**
 * Client command message
 */
export interface CommandMessage {
  type: 'command';
  payload: {
    raw: string;
    command: string;
    args: string[];
  };
}

/**
 * Client disconnect notification
 */
export interface DisconnectMessage {
  type: 'disconnect';
  payload: {
    reason?: string;
  };
}

/**
 * Client request for full state sync
 */
export interface SyncRequestMessage {
  type: 'state:sync';
  payload: {
    lastSyncTimestamp?: Date;
  };
}

/**
 * All client-to-server message types
 */
export type ClientMessage =
  | ConnectMessage
  | CommandMessage
  | DisconnectMessage
  | SyncRequestMessage;

// ============================================================================
// Server -> Client Messages
// ============================================================================

/**
 * Server welcome message on successful connection
 */
export interface WelcomeMessage {
  type: 'connect';
  payload: {
    sessionId: SessionId;
    player: Player;
    welcomeMessage: string;
    serverTime: Date;
  };
}

/**
 * Server output message (command result)
 */
export interface OutputMessage {
  type: 'state:update';
  payload: {
    message: string;
    result: CommandResult;
    gameState: GameState;
  };
}

/**
 * Server error message
 */
export interface ErrorMessage {
  type: 'error';
  payload: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

/**
 * Server error codes
 */
export type ErrorCode =
  | 'INVALID_MESSAGE'
  | 'UNAUTHORIZED'
  | 'PLAYER_NOT_FOUND'
  | 'ROOM_NOT_FOUND'
  | 'COMMAND_FAILED'
  | 'INTERNAL_ERROR'
  | 'RATE_LIMITED'
  | 'SESSION_EXPIRED';

/**
 * Full state sync response
 */
export interface StateSyncMessage {
  type: 'state:sync';
  payload: {
    player: Player;
    currentRoom: Room;
    nearbyPlayers: Player[];
    gameState: GameState;
    syncTimestamp: Date;
  };
}

/**
 * All server-to-client message types
 */
export type ServerMessage =
  | WelcomeMessage
  | OutputMessage
  | ErrorMessage
  | StateSyncMessage;

// ============================================================================
// Room Broadcast Types
// ============================================================================

/**
 * Room broadcast for player entering
 */
export interface RoomEnterBroadcast {
  type: 'room:enter';
  payload: {
    playerId: PlayerId;
    playerName: string;
    roomId: RoomId;
    description?: string;
  };
}

/**
 * Room broadcast for player exiting
 */
export interface RoomExitBroadcast {
  type: 'room:exit';
  payload: {
    playerId: PlayerId;
    playerName: string;
    roomId: RoomId;
    direction?: string;
  };
}

/**
 * Room broadcast for messages (e.g., "Player says: ...")
 */
export interface RoomMessageBroadcast {
  type: 'room:message';
  payload: {
    playerId: PlayerId;
    playerName: string;
    roomId: RoomId;
    message: string;
    messageType: 'say' | 'shout' | 'whisper' | 'emote';
  };
}

/**
 * Room broadcast for room descriptions
 */
export interface RoomDescribeBroadcast {
  type: 'room:describe';
  payload: {
    room: Room;
    players: Array<{ id: PlayerId; name: string }>;
  };
}

/**
 * All room broadcast types
 */
export type RoomBroadcast =
  | RoomEnterBroadcast
  | RoomExitBroadcast
  | RoomMessageBroadcast
  | RoomDescribeBroadcast;

// ============================================================================
// Sync Event Types
// ============================================================================

/**
 * Player join event for broadcasting to other players
 */
export interface PlayerJoinEvent {
  type: 'player:join';
  payload: {
    player: Player;
    roomId: RoomId;
  };
}

/**
 * Player leave event for broadcasting to other players
 */
export interface PlayerLeaveEvent {
  type: 'player:leave';
  payload: {
    playerId: PlayerId;
    roomId: RoomId;
    reason?: string;
  };
}

/**
 * Player action event (movement, interaction, etc.)
 */
export interface PlayerActionEvent {
  type: 'player:action';
  payload: {
    playerId: PlayerId;
    action: string;
    target?: string;
    result: string;
    roomId: RoomId;
  };
}

/**
 * Combat start sync event
 */
export interface CombatStartEvent {
  type: 'combat:start';
  payload: {
    combatId: string;
    participants: PlayerId[];
    roomId: RoomId;
    initiativeOrder: Array<{ playerId: PlayerId; roll: number }>;
  };
}

/**
 * Combat turn sync event
 */
export interface CombatTurnEvent {
  type: 'combat:turn';
  payload: {
    combatId: string;
    currentTurn: PlayerId;
    round: number;
    actionsRemaining: number;
  };
}

/**
 * Combat end sync event
 */
export interface CombatEndEvent {
  type: 'combat:end';
  payload: {
    combatId: string;
    winners: PlayerId[];
    losers: PlayerId[];
    roomId: RoomId;
  };
}

/**
 * All sync event types
 */
export type SyncEvent =
  | PlayerJoinEvent
  | PlayerLeaveEvent
  | PlayerActionEvent
  | CombatStartEvent
  | CombatTurnEvent
  | CombatEndEvent;

// ============================================================================
// Protocol Types
// ============================================================================

/**
 * Client protocol version
 */
export const PROTOCOL_VERSION = '1.0.0' as const;

/**
 * Client capabilities for feature negotiation
 */
export interface ClientCapabilities {
  protocolVersion: string;
  supportsCompression: boolean;
  supportsBinary: boolean;
  features: string[];
}

/**
 * Server capabilities response
 */
export interface ServerCapabilities {
  protocolVersion: string;
  serverVersion: string;
  maxMessageSize: number;
  supportedFeatures: string[];
  heartbeatInterval: number;
}

// ============================================================================
// Helper Functions
// ============================================================================

import { v4 as uuidv4 } from 'uuid';

/**
 * Create a new network message
 */
export function createMessage<P>(type: MessageType | string, payload: P, sessionId?: SessionId): NetworkMessage<P> {
  return {
    id: uuidv4(),
    type,
    payload,
    timestamp: new Date(),
    sessionId
  };
}

/**
 * Create a message acknowledgment
 */
export function createAck(messageId: string, success: boolean, error?: string): MessageAck {
  return {
    messageId,
    success,
    error,
    timestamp: new Date()
  };
}

/**
 * Serialize a message for transmission
 */
export function serializeMessage<T extends NetworkMessage>(message: T): string {
  return JSON.stringify(message);
}

/**
 * Deserialize a received message
 */
export function deserializeMessage<T extends NetworkMessage>(data: string): T {
  const parsed = JSON.parse(data);
  // Convert timestamp string back to Date
  if (typeof parsed.timestamp === 'string') {
    parsed.timestamp = new Date(parsed.timestamp);
  }
  return parsed as T;
}