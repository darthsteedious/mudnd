/**
 * @mudnd/multiplayer - Networking layer for multiplayer support
 *
 * This package provides the core networking types and protocols for
 * client-server communication in the AI-powered D&D MUD.
 *
 * @packageDocumentation
 */

// Core network types - these are the primary protocol types
export * from './types';

// Server-side components
export { RoomManager } from './server';
export { TradeSync } from './server';
export { WorldSync } from './server';
export { CombatSync } from './server';
export type {
  TradeSession,
  TradeSide,
  PlayerInventoryProvider,
  TradeExecutor
} from './server';
export type {
  WorldChange,
  WorldChangeType,
  WorldChangeData,
  CreateChangeOptions,
  ClientBroadcaster,
  BroadcastMessage,
  EnvironmentEffect
} from './server';
export type {
  Combatant,
  CombatAction,
  CombatActionData,
  CombatEventType,
  CombatEvent,
  CombatStartPayload,
  CombatEndPayload,
  TurnPayload,
  ActionPayload,
  JoinPayload,
  LeavePayload,
  TimeoutPayload,
  CombatState,
  StartCombatOptions,
  SubmitActionOptions
} from './server';

// State synchronization exports
export {
  SyncManager,
  createSnapshot,
  createDelta,
  applyDelta,
  validateDelta,
  resolveConflict,
  getPathValue,
  setPathValue
} from './server';
export type {
  StateChange,
  StateDelta,
  StateSnapshot,
  ValidationResult,
  SyncGameState,
  GameMetadata,
  SyncManagerOptions,
  ApplyResult,
  ReconcileResult,
  ValidationOptions
} from './server';

// Re-export server message types with namespace to avoid conflicts
export type {
  ServerMessage as RoomServerMessage,
  ServerMessageType as RoomServerMessageType,
  PlayerJoinedMessage,
  PlayerLeftMessage,
  RoomEnterMessage,
  RoomExitMessage,
  GameEventMessage,
  ErrorMessage as RoomErrorMessage,
  SendFunction,
  RoomNotification
} from './server';

// Client-side components
export { NetworkClient } from './client';
export type {
  ClientOptions,
  ClientMessage as WebSocketClientMessage,
  ServerMessage as WebSocketServerMessage,
  ConnectionStatus as WebSocketConnectionStatus
} from './client';