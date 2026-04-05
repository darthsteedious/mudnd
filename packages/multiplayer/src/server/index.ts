/**
 * Server-side exports for multiplayer package
 */
export { RoomManager } from './RoomManager';
export { GameServer } from './GameServer';
export type { ClientInfo, GameServerOptions, MessageHandler, ConnectionHandler, ErrorHandler } from './GameServer';
export { TradeSync } from './TradeSync';
export type { TradeSession, TradeSide, PlayerInventoryProvider, TradeExecutor } from './TradeSync';
export { WorldSync } from './WorldSync';
export type { WorldChange, WorldChangeType, WorldChangeData, CreateChangeOptions, ClientBroadcaster, BroadcastMessage, EnvironmentEffect } from './WorldSync';
export { CombatSync } from './CombatSync';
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
} from './CombatSync';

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
} from './Sync';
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
} from './Sync';

export * from './types';