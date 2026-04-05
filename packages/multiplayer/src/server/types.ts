/**
 * Message types for multiplayer communication
 */

/**
 * Server message types sent to clients
 */
export type ServerMessageType =
  | 'room:join'
  | 'room:leave'
  | 'room:enter'
  | 'room:exit'
  | 'player:joined'
  | 'player:left'
  | 'game:event'
  | 'error';

/**
 * Base server message interface
 */
export interface ServerMessage {
  type: ServerMessageType | string;
  payload: unknown;
  timestamp: Date;
}

/**
 * Message sent when a player joins a room
 */
export interface PlayerJoinedMessage extends ServerMessage {
  type: 'player:joined';
  payload: {
    playerId: string;
    playerName: string;
    roomId: string;
  };
}

/**
 * Message sent when a player leaves a room
 */
export interface PlayerLeftMessage extends ServerMessage {
  type: 'player:left';
  payload: {
    playerId: string;
    playerName: string;
    roomId: string;
  };
}

/**
 * Message sent when a player enters a room (to that player)
 */
export interface RoomEnterMessage extends ServerMessage {
  type: 'room:enter';
  payload: {
    roomId: string;
    roomName: string;
    description: string;
    players: Array<{ id: string; name: string }>;
  };
}

/**
 * Message sent when a player exits a room
 */
export interface RoomExitMessage extends ServerMessage {
  type: 'room:exit';
  payload: {
    roomId: string;
  };
}

/**
 * Game event message for broadcasting game events
 */
export interface GameEventMessage extends ServerMessage {
  type: 'game:event';
  payload: {
    event: string;
    data: unknown;
  };
}

/**
 * Error message
 */
export interface ErrorMessage extends ServerMessage {
  type: 'error';
  payload: {
    code: string;
    message: string;
  };
}

/**
 * Send function type - how messages are delivered to clients
 */
export type SendFunction = (clientId: string, message: ServerMessage) => void;

/**
 * Room notification type
 */
export interface RoomNotification {
  type: 'player:joined' | 'player:left';
  roomId: string;
  clientId: string;
  clientName?: string;
}

/**
 * Creates a server message
 */
export function createServerMessage(
  type: ServerMessageType | string,
  payload: unknown
): ServerMessage {
  return {
    type,
    payload,
    timestamp: new Date(),
  };
}

/**
 * Creates a player joined notification message
 */
export function createPlayerJoinedMessage(
  playerId: string,
  playerName: string,
  roomId: string
): PlayerJoinedMessage {
  return {
    type: 'player:joined',
    payload: { playerId, playerName, roomId },
    timestamp: new Date(),
  };
}

/**
 * Creates a player left notification message
 */
export function createPlayerLeftMessage(
  playerId: string,
  playerName: string,
  roomId: string
): PlayerLeftMessage {
  return {
    type: 'player:left',
    payload: { playerId, playerName, roomId },
    timestamp: new Date(),
  };
}

/**
 * Creates a room enter message
 */
export function createRoomEnterMessage(
  roomId: string,
  roomName: string,
  description: string,
  players: Array<{ id: string; name: string }>
): RoomEnterMessage {
  return {
    type: 'room:enter',
    payload: { roomId, roomName, description, players },
    timestamp: new Date(),
  };
}

/**
 * Creates a game event message
 */
export function createGameEventMessage(
  event: string,
  data: unknown
): GameEventMessage {
  return {
    type: 'game:event',
    payload: { event, data },
    timestamp: new Date(),
  };
}