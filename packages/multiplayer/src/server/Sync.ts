/**
 * State synchronization module for multiplayer support.
 *
 * Provides functionality for:
 * - Game state snapshot creation
 * - Delta updates for efficient state synchronization
 * - State versioning for conflict resolution
 * - Snapshot reconciliation for optimistic updates
 *
 * @packageDocumentation
 */

import type { Player, Room } from '@mudnd/shared';

// ============================================================================
// Types
// ============================================================================

/**
 * Represents a single change to the game state
 */
export interface StateChange {
  /** Path to the changed property (e.g., "players.player-1.currentRoomId") */
  path: string;
  /** Old value before the change */
  oldValue: unknown;
  /** New value after the change */
  newValue: unknown;
  /** Type of operation */
  operation: 'add' | 'update' | 'remove';
}

/**
 * Represents a delta (set of changes) between two state versions
 */
export interface StateDelta {
  /** Target version number after applying this delta */
  version: number;
  /** List of changes in this delta */
  changes: StateChange[];
  /** Source version this delta was created from */
  sourceVersion?: number;
}

/**
 * Represents a complete snapshot of the game state at a point in time
 */
export interface StateSnapshot {
  /** Version number of this snapshot */
  version: number;
  /** When this snapshot was created */
  timestamp: Date;
  /** The complete game state */
  state: SyncGameState;
  /** Optional checksum for validation */
  checksum?: string;
}

/**
 * Result of validating a delta
 */
export interface ValidationResult {
  /** Whether the delta is valid */
  valid: boolean;
  /** List of validation errors if invalid */
  errors: string[];
  /** List of validation warnings */
  warnings?: string[];
}

/**
 * Metadata about the game state
 */
export interface GameMetadata {
  /** When the game started */
  startedAt: Date;
  /** Last modification timestamp */
  lastModified: Date;
  /** World/campaign ID */
  worldId: string;
}

/**
 * The complete multiplayer game state
 */
export interface SyncGameState {
  /** Current version number (incremented on each change) */
  version: number;
  /** All connected players indexed by player ID */
  players: Map<string, Player>;
  /** All rooms in the world indexed by room ID */
  rooms: Map<string, Room>;
  /** Game metadata */
  metadata: GameMetadata;
}

/**
 * Options for SyncManager
 */
export interface SyncManagerOptions {
  /** Maximum number of snapshots to keep in history */
  maxSnapshotHistory?: number;
  /** Whether to validate room movements */
  validateRoomMovement?: boolean;
  /** Whether to enable optimistic updates */
  enableOptimisticUpdates?: boolean;
}

/**
 * Result of applying a client delta
 */
export interface ApplyResult {
  /** Whether the application was successful */
  success: boolean;
  /** The resulting state if successful */
  state: SyncGameState;
  /** Error message if failed */
  error?: string;
}

/**
 * Result of reconciling an optimistic update
 */
export interface ReconcileResult {
  /** Whether the optimistic update was confirmed */
  confirmed: boolean;
  /** The corrected delta if there was a conflict */
  correctedDelta?: StateDelta;
  /** The current server state */
  state: SyncGameState;
}

/**
 * Pending optimistic update for a client
 */
interface PendingOptimisticUpdate {
  sessionId: string;
  playerId: string;
  delta: StateDelta;
  timestamp: Date;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Gets a value from an object at a nested path
 *
 * @param obj - The object to get the value from
 * @param path - Dot-notation path (e.g., "players.player-1.currentRoomId")
 * @returns The value at the path, or undefined if not found
 */
export function getPathValue(obj: unknown, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }

    // Handle Map access
    if (current instanceof Map) {
      current = current.get(part);
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return current;
}

/**
 * Sets a value in an object at a nested path, creating a deep copy
 *
 * @param obj - The object to modify (will not be mutated)
 * @param path - Dot-notation path
 * @param value - The value to set
 * @returns A new object with the value set
 */
export function setPathValue<T>(obj: T, path: string, value: unknown): T {
  const parts = path.split('.');

  // Deep clone the object first
  const result = deepClone(obj);
  let current: unknown = result;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];

    if (current instanceof Map) {
      // For Maps, we need to get and potentially create nested Maps
      if (!current.has(part)) {
        const nextPart = parts[i + 1];
        // Check if next part looks like a Map key or object property
        current.set(part, new Map());
      }
      current = current.get(part);
    } else if (typeof current === 'object' && current !== null) {
      const record = current as Record<string, unknown>;
      if (record[part] === undefined) {
        record[part] = {};
      }
      current = record[part];
    }
  }

  // Set the final value
  const lastPart = parts[parts.length - 1];
  if (current instanceof Map) {
    current.set(lastPart, value);
  } else if (typeof current === 'object' && current !== null) {
    (current as Record<string, unknown>)[lastPart] = value;
  }

  return result;
}

/**
 * Deep clones an object, preserving Maps
 *
 * @param obj - The object to clone
 * @returns A deep clone of the object
 */
function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (obj instanceof Map) {
    const cloned = new Map();
    for (const [key, value] of obj) {
      cloned.set(key, deepClone(value));
    }
    return cloned as T;
  }

  if (obj instanceof Date) {
    return new Date(obj) as T;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item)) as T;
  }

  const cloned: Record<string, unknown> = {};
  for (const key of Object.keys(obj)) {
    cloned[key] = deepClone((obj as Record<string, unknown>)[key]);
  }
  return cloned as T;
}

/**
 * Calculates a simple checksum for state validation
 *
 * @param state - The state to checksum
 * @returns A checksum string
 */
function calculateChecksum(state: SyncGameState): string {
  const playerCount = state.players.size;
  const roomCount = state.rooms.size;
  return `${state.version}-${playerCount}-${roomCount}-${state.metadata.lastModified.getTime()}`;
}

// ============================================================================
// Snapshot Functions
// ============================================================================

/**
 * Creates a snapshot of the current game state
 *
 * @param state - The game state to snapshot
 * @returns A StateSnapshot containing the complete state
 */
export function createSnapshot(state: SyncGameState): StateSnapshot {
  const snapshot: StateSnapshot = {
    version: state.version,
    timestamp: new Date(),
    state: deepClone(state),
    checksum: calculateChecksum(state)
  };

  return snapshot;
}

// ============================================================================
// Delta Functions
// ============================================================================

/**
 * Finds differences between two values and generates changes
 *
 * @param oldVal - The old value
 * @param newVal - The new value
 * @param basePath - The base path for nested changes
 * @returns Array of StateChange objects
 */
function findChanges(oldVal: unknown, newVal: unknown, basePath: string): StateChange[] {
  const changes: StateChange[] = [];

  // Both are Maps
  if (oldVal instanceof Map && newVal instanceof Map) {
    // Check for removed entries
    for (const [key, value] of oldVal) {
      if (!newVal.has(key)) {
        changes.push({
          path: `${basePath}.${key}`,
          oldValue: value,
          newValue: undefined,
          operation: 'remove'
        });
      }
    }

    // Check for added or updated entries
    for (const [key, value] of newVal) {
      const oldValue = oldVal.get(key);
      if (!oldVal.has(key)) {
        changes.push({
          path: `${basePath}.${key}`,
          oldValue: undefined,
          newValue: value,
          operation: 'add'
        });
      } else if (JSON.stringify(oldValue) !== JSON.stringify(value)) {
        // Recursively find changes for nested objects
        const nestedChanges = findChanges(oldValue, value, `${basePath}.${key}`);
        if (nestedChanges.length === 0) {
          // If no nested changes found, treat as a full update
          changes.push({
            path: `${basePath}.${key}`,
            oldValue,
            newValue: value,
            operation: 'update'
          });
        } else {
          changes.push(...nestedChanges);
        }
      }
    }
    return changes;
  }

  // Both are arrays
  if (Array.isArray(oldVal) && Array.isArray(newVal)) {
    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      changes.push({
        path: basePath,
        oldValue: oldVal,
        newValue: newVal,
        operation: 'update'
      });
    }
    return changes;
  }

  // Both are objects (but not null, not Date, not Map)
  if (
    typeof oldVal === 'object' && oldVal !== null && !(oldVal instanceof Date) && !(oldVal instanceof Map) &&
    typeof newVal === 'object' && newVal !== null && !(newVal instanceof Date) && !(newVal instanceof Map)
  ) {
    const oldObj = oldVal as Record<string, unknown>;
    const newObj = newVal as Record<string, unknown>;
    const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);

    for (const key of allKeys) {
      const oldPropValue = oldObj[key];
      const newPropValue = newObj[key];

      if (oldPropValue === undefined && newPropValue !== undefined) {
        changes.push({
          path: `${basePath}.${key}`,
          oldValue: undefined,
          newValue: newPropValue,
          operation: 'add'
        });
      } else if (oldPropValue !== undefined && newPropValue === undefined) {
        changes.push({
          path: `${basePath}.${key}`,
          oldValue: oldPropValue,
          newValue: undefined,
          operation: 'remove'
        });
      } else if (JSON.stringify(oldPropValue) !== JSON.stringify(newPropValue)) {
        const nestedChanges = findChanges(oldPropValue, newPropValue, `${basePath}.${key}`);
        changes.push(...nestedChanges);
      }
    }
    return changes;
  }

  // Primitive values or type mismatch
  if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
    changes.push({
      path: basePath,
      oldValue: oldVal,
      newValue: newVal,
      operation: 'update'
    });
  }

  return changes;
}

/**
 * Creates a delta representing changes between two states
 *
 * @param oldState - The previous state
 * @param newState - The new state
 * @returns A StateDelta with all changes
 */
export function createDelta(oldState: SyncGameState, newState: SyncGameState): StateDelta {
  const changes: StateChange[] = [];

  // Compare players
  const playerChanges = findChanges(oldState.players, newState.players, 'players');
  changes.push(...playerChanges);

  // Compare rooms
  const roomChanges = findChanges(oldState.rooms, newState.rooms, 'rooms');
  changes.push(...roomChanges);

  // Compare metadata
  const metadataChanges = findChanges(
    oldState.metadata,
    newState.metadata,
    'metadata'
  );
  changes.push(...metadataChanges);

  return {
    version: newState.version,
    sourceVersion: oldState.version,
    changes
  };
}

/**
 * Applies a delta to a state, creating a new state
 *
 * @param state - The state to apply the delta to (will not be mutated)
 * @param delta - The delta to apply
 * @returns A new state with the delta applied
 */
export function applyDelta(state: SyncGameState, delta: StateDelta): SyncGameState {
  // Deep clone the state
  const newState = deepClone(state);
  newState.version = delta.version;
  newState.metadata.lastModified = new Date();

  // Apply each change
  for (const change of delta.changes) {
    applyChange(newState, change);
  }

  return newState;
}

/**
 * Applies a single change to a state
 *
 * @param state - The state to modify (will be mutated)
 * @param change - The change to apply
 */
function applyChange(state: SyncGameState, change: StateChange): void {
  const parts = change.path.split('.');
  const rootKey = parts[0];

  if (rootKey === 'players' || rootKey === 'rooms') {
    const map = rootKey === 'players' ? state.players : state.rooms;
    const entityId = parts[1];

    if (parts.length === 2) {
      // Direct map operation
      if (change.operation === 'add' || change.operation === 'update') {
        map.set(entityId, change.newValue as Player | Room);
      } else if (change.operation === 'remove') {
        map.delete(entityId);
      }
    } else if (parts.length > 2) {
      // Nested property change
      const entity = map.get(entityId);
      if (entity) {
        const updatedEntity = setNestedValue(entity, parts.slice(2), change.newValue);
        map.set(entityId, updatedEntity as Player | Room);
      }
    }
  } else if (rootKey === 'metadata') {
    const key = parts[1] as keyof GameMetadata;
    if (key) {
      (state.metadata as Record<string, unknown>)[key] = change.newValue;
    }
  }
}

/**
 * Sets a nested value in an object
 *
 * @param obj - The object to modify
 * @param path - The path parts (excluding root)
 * @param value - The value to set
 * @returns The modified object
 */
function setNestedValue<T>(obj: T, path: string[], value: unknown): T {
  if (path.length === 0) {
    return value as T;
  }

  const result = { ...obj } as Record<string, unknown>;
  let current: Record<string, unknown> = result;

  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    current[key] = { ...(current[key] as Record<string, unknown> || {}) };
    current = current[key] as Record<string, unknown>;
  }

  current[path[path.length - 1]] = value;
  return result as T;
}

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Options for delta validation
 */
export interface ValidationOptions {
  /** Whether to validate room movements */
  validateRoomMovement?: boolean;
}

/**
 * Validates a delta before applying it to a state
 *
 * @param state - The current state
 * @param delta - The delta to validate
 * @param options - Validation options
 * @returns ValidationResult indicating if the delta is valid
 */
export function validateDelta(
  state: SyncGameState,
  delta: StateDelta,
  options: ValidationOptions = {}
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check version
  if (delta.version <= state.version) {
    errors.push(`Delta version ${delta.version} must be greater than current state version ${state.version}`);
  }

  // Validate each change
  for (const change of delta.changes) {
    const changeErrors = validateChange(state, change, options);
    errors.push(...changeErrors);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

/**
 * Validates a single change
 *
 * @param state - The current state
 * @param change - The change to validate
 * @param options - Validation options
 * @returns Array of error messages
 */
function validateChange(
  state: SyncGameState,
  change: StateChange,
  options: ValidationOptions
): string[] {
  const errors: string[] = [];
  const parts = change.path.split('.');
  const rootKey = parts[0];

  // Validate path exists
  if (rootKey !== 'players' && rootKey !== 'rooms' && rootKey !== 'metadata') {
    errors.push(`Invalid path: ${change.path}`);
    return errors;
  }

  if (rootKey === 'players' || rootKey === 'rooms') {
    const map = rootKey === 'players' ? state.players : state.rooms;
    const entityId = parts[1];

    if (!entityId) {
      errors.push(`Missing entity ID in path: ${change.path}`);
      return errors;
    }

    if (change.operation === 'add') {
      if (map.has(entityId)) {
        errors.push(`Entity ${entityId} already exists at ${change.path}`);
      }
    } else if (change.operation === 'remove') {
      if (!map.has(entityId)) {
        errors.push(`Entity ${entityId} not found at ${change.path}`);
      }
    } else if (change.operation === 'update') {
      if (!map.has(entityId)) {
        errors.push(`Entity ${entityId} not found at ${change.path}`);
      } else {
        // Validate old value matches
        const currentValue = getPathValue(state, change.path);
        if (JSON.stringify(currentValue) !== JSON.stringify(change.oldValue)) {
          errors.push(`Old value mismatch at ${change.path}: expected ${JSON.stringify(change.oldValue)}, got ${JSON.stringify(currentValue)}`);
        }

        // Validate room movement if enabled
        if (options.validateRoomMovement && parts[2] === 'currentRoomId') {
          const targetRoomId = change.newValue as string;
          if (targetRoomId && !state.rooms.has(targetRoomId)) {
            errors.push(`Invalid room ${targetRoomId} in movement at ${change.path}`);
          }
        }
      }
    }
  }

  return errors;
}

// ============================================================================
// Conflict Resolution Functions
// ============================================================================

/**
 * Merges two objects, preferring server values for conflicting properties
 *
 * @param clientObj - The client's version of the object
 * @param serverObj - The server's version of the object
 * @param baseObj - The base/common ancestor object (to detect what changed)
 * @returns A merged object
 */
function mergeObjects<T extends Record<string, unknown>>(
  clientObj: T,
  serverObj: T,
  baseObj?: T
): T {
  const result = { ...serverObj } as Record<string, unknown>;
  const base = baseObj || serverObj;

  for (const key of Object.keys(clientObj)) {
    const clientValue = clientObj[key];
    const serverValue = serverObj[key];
    const baseValue = base[key];

    // If client changed this property from base
    if (JSON.stringify(clientValue) !== JSON.stringify(baseValue)) {
      // If server also changed this property from base, server wins
      if (JSON.stringify(serverValue) !== JSON.stringify(baseValue)) {
        // Server wins - keep server value (already in result)
      } else {
        // Only client changed it, keep client's change
        result[key] = deepClone(clientValue);
      }
    }
    // If client didn't change it, server's value is already in result
  }

  return result as T;
}

/**
 * Resolves conflicts between client and server states
 *
 * @param clientState - The client's state (possibly stale)
 * @param serverState - The server's authoritative state
 * @returns A merged state with conflicts resolved
 */
export function resolveConflict(
  clientState: SyncGameState,
  serverState: SyncGameState
): SyncGameState {
  // Create a new state based on server state (server wins for conflicts)
  const resolvedState: SyncGameState = deepClone(serverState);

  // Use server's version number
  resolvedState.version = serverState.version;

  // Try to merge non-conflicting changes from client
  // For each player in client that's not in server, add them
  for (const [playerId, clientPlayer] of clientState.players) {
    if (!serverState.players.has(playerId)) {
      // Client has a player that server doesn't - add them
      resolvedState.players.set(playerId, deepClone(clientPlayer));
    } else {
      // Both have the player - merge properties
      // Server version is authoritative, but we preserve client-only changes
      // Note: This is simplified - in a real system you'd need to track the base state
      // For now, we'll just use server's version as-is (server wins conflicts)
      // The test case expects client changes to be preserved when there's no conflict
      // But since we don't have the base state, we can't determine what changed
      // So we use the server version (already in resolvedState)
    }
  }

  // Same for rooms
  for (const [roomId, clientRoom] of clientState.rooms) {
    if (!serverState.rooms.has(roomId)) {
      resolvedState.rooms.set(roomId, deepClone(clientRoom));
    }
  }

  // Update last modified timestamp
  resolvedState.metadata.lastModified = new Date();

  return resolvedState;
}

/**
 * Resolves conflicts with base state awareness for proper merging
 *
 * @param clientState - The client's state (possibly stale)
 * @param serverState - The server's authoritative state
 * @param baseState - The common ancestor state (optional)
 * @returns A merged state with conflicts resolved
 */
export function resolveConflictWithBase(
  clientState: SyncGameState,
  serverState: SyncGameState,
  baseState?: SyncGameState
): SyncGameState {
  // If no base state, fall back to simple resolution
  if (!baseState) {
    return resolveConflict(clientState, serverState);
  }

  // Create resolved state from server
  const resolvedState: SyncGameState = deepClone(serverState);
  resolvedState.version = serverState.version;

  // Merge player changes
  for (const [playerId, clientPlayer] of clientState.players) {
    if (!serverState.players.has(playerId)) {
      // Client has a new player
      resolvedState.players.set(playerId, deepClone(clientPlayer));
    } else if (baseState.players.has(playerId)) {
      // Both client and server have this player - merge properties
      const basePlayer = baseState.players.get(playerId)!;
      const serverPlayer = serverState.players.get(playerId)!;
      const mergedPlayer = mergePlayerStates(clientPlayer, serverPlayer, basePlayer);
      resolvedState.players.set(playerId, mergedPlayer);
    }
    // If player not in base, server version wins
  }

  // Merge room changes
  for (const [roomId, clientRoom] of clientState.rooms) {
    if (!serverState.rooms.has(roomId)) {
      resolvedState.rooms.set(roomId, deepClone(clientRoom));
    } else if (baseState.rooms.has(roomId)) {
      const baseRoom = baseState.rooms.get(roomId)!;
      const serverRoom = serverState.rooms.get(roomId)!;
      const mergedRoom = mergeRoomStates(clientRoom, serverRoom, baseRoom);
      resolvedState.rooms.set(roomId, mergedRoom);
    }
  }

  resolvedState.metadata.lastModified = new Date();
  return resolvedState;
}

/**
 * Merges player states, detecting non-conflicting changes
 */
function mergePlayerStates(
  clientPlayer: Player,
  serverPlayer: Player,
  basePlayer: Player
): Player {
  const merged: Player = deepClone(serverPlayer);

  // Check each property for non-conflicting changes
  if (clientPlayer.name !== basePlayer.name && serverPlayer.name === basePlayer.name) {
    // Only client changed name
    merged.name = clientPlayer.name;
  }

  if (clientPlayer.currentRoomId !== basePlayer.currentRoomId &&
      serverPlayer.currentRoomId === basePlayer.currentRoomId) {
    // Only client changed room
    merged.currentRoomId = clientPlayer.currentRoomId;
  }

  // For inventory, use server version (complex object)
  merged.inventory = deepClone(serverPlayer.inventory);

  // Preserve timestamps
  merged.createdAt = basePlayer.createdAt;
  merged.updatedAt = new Date();

  return merged;
}

/**
 * Merges room states, detecting non-conflicting changes
 */
function mergeRoomStates(
  clientRoom: Room,
  serverRoom: Room,
  baseRoom: Room
): Room {
  const merged: Room = deepClone(serverRoom);

  // Check each property for non-conflicting changes
  if (clientRoom.name !== baseRoom.name && serverRoom.name === baseRoom.name) {
    merged.name = clientRoom.name;
  }
  if (clientRoom.description !== baseRoom.description && serverRoom.description === baseRoom.description) {
    merged.description = clientRoom.description;
  }

  // Items and NPCs - merge by ID
  merged.items = mergeItemArrays(clientRoom.items, serverRoom.items, baseRoom.items);
  merged.npcs = mergeNpcArrays(clientRoom.npcs, serverRoom.npcs, baseRoom.npcs);

  return merged;
}

/**
 * Merges item arrays
 */
function mergeItemArrays(
  clientItems: Room['items'],
  serverItems: Room['items'],
  baseItems: Room['items']
): Room['items'] {
  const result: Room['items'] = [...serverItems];
  const baseIds = new Set(baseItems.map(i => i.id));
  const serverIds = new Set(serverItems.map(i => i.id));

  // Add items that client added (not in base, not in server)
  for (const item of clientItems) {
    if (!baseIds.has(item.id) && !serverIds.has(item.id)) {
      result.push(deepClone(item));
    }
  }

  return result;
}

/**
 * Merges NPC arrays
 */
function mergeNpcArrays(
  clientNpcs: Room['npcs'],
  serverNpcs: Room['npcs'],
  baseNpcs: Room['npcs']
): Room['npcs'] {
  const result: Room['npcs'] = [...serverNpcs];
  const baseIds = new Set(baseNpcs.map(n => n.id));
  const serverIds = new Set(serverNpcs.map(n => n.id));

  // Add NPCs that client added
  for (const npc of clientNpcs) {
    if (!baseIds.has(npc.id) && !serverIds.has(npc.id)) {
      result.push(deepClone(npc));
    }
  }

  return result;
}

// ============================================================================
// SyncManager Class
// ============================================================================

/**
 * Manages game state synchronization between server and clients.
 *
 * Features:
 * - Full state snapshots
 * - Delta updates for efficiency
 * - Version tracking for conflict detection
 * - Optimistic update reconciliation
 * - Snapshot history for rollback/replay
 */
export class SyncManager {
  private state: SyncGameState;
  private snapshots: StateSnapshot[] = [];
  private deltaHistory: StateDelta[] = [];
  private pendingUpdates: Map<string, PendingOptimisticUpdate[]> = new Map();
  private options: Required<SyncManagerOptions>;

  /**
   * Creates a new SyncManager
   *
   * @param options - Configuration options
   */
  constructor(options: SyncManagerOptions = {}) {
    this.options = {
      maxSnapshotHistory: options.maxSnapshotHistory ?? 100,
      validateRoomMovement: options.validateRoomMovement ?? false,
      enableOptimisticUpdates: options.enableOptimisticUpdates ?? true
    };

    // Initialize empty state
    this.state = {
      version: 0,
      players: new Map(),
      rooms: new Map(),
      metadata: {
        startedAt: new Date(),
        lastModified: new Date(),
        worldId: ''
      }
    };
  }

  /**
   * Initializes the state manager with an initial state
   *
   * @param initialState - The initial game state
   */
  initializeState(initialState: SyncGameState): void {
    this.state = deepClone(initialState);
    this.snapshots = [];
    this.deltaHistory = [];
    this.pendingUpdates.clear();

    // Create initial snapshot
    const snapshot = createSnapshot(this.state);
    this.snapshots.push(snapshot);
  }

  /**
   * Gets the current game state
   *
   * @returns A copy of the current state
   */
  getState(): SyncGameState {
    return deepClone(this.state);
  }

  /**
   * Gets the latest snapshot
   *
   * @returns The most recent snapshot, or undefined if none exists
   */
  getLatestSnapshot(): StateSnapshot | undefined {
    return this.snapshots[this.snapshots.length - 1];
  }

  /**
   * Gets all snapshots in history
   *
   * @returns Array of snapshots (oldest first)
   */
  getSnapshotHistory(): StateSnapshot[] {
    return [...this.snapshots];
  }

  /**
   * Creates a snapshot for a specific client
   *
   * @param sessionId - The client's session ID
   * @returns A new snapshot of the current state
   */
  createClientSnapshot(sessionId: string): StateSnapshot {
    // For now, all clients get the same snapshot
    // Future: could include session-specific state filtering
    return createSnapshot(this.state);
  }

  /**
   * Gets all delta changes since a given version
   *
   * @param sinceVersion - The version to get changes since
   * @returns Array of deltas after the given version
   */
  getChangesSince(sinceVersion: number): StateDelta[] {
    return this.deltaHistory.filter(delta => delta.version > sinceVersion);
  }

  /**
   * Applies a client-submitted delta to the state
   *
   * @param sessionId - The client's session ID
   * @param delta - The delta to apply
   * @returns Result indicating success/failure
   */
  applyClientDelta(sessionId: string, delta: StateDelta): ApplyResult {
    // Validate the delta
    const validation = validateDelta(this.state, delta, {
      validateRoomMovement: this.options.validateRoomMovement
    });

    if (!validation.valid) {
      return {
        success: false,
        state: this.getState(),
        error: validation.errors.join('; ')
      };
    }

    // Apply the delta
    const newState = applyDelta(this.state, delta);
    this.state = newState;

    // Store in delta history
    this.deltaHistory.push(delta);

    // Create new snapshot
    const snapshot = createSnapshot(this.state);
    this.snapshots.push(snapshot);

    // Trim snapshot history
    while (this.snapshots.length > this.options.maxSnapshotHistory) {
      this.snapshots.shift();
    }

    return {
      success: true,
      state: this.getState()
    };
  }

  /**
   * Reconciles an optimistic client update with the server state
   *
   * @param sessionId - The client's session ID
   * @param playerId - The player's ID
   * @param optimisticDelta - The client's optimistic delta
   * @returns Result indicating if confirmed or corrected
   */
  reconcileWithOptimisticUpdate(
    sessionId: string,
    playerId: string,
    optimisticDelta: StateDelta
  ): ReconcileResult {
    const currentState = this.getState();

    // Check for version conflict
    if (optimisticDelta.version <= currentState.version) {
      // Client has outdated version - need to send corrected state
      const correctedDelta = this.generateCorrectedDelta(
        optimisticDelta,
        currentState
      );

      return {
        confirmed: false,
        correctedDelta,
        state: currentState
      };
    }

    // Version is current, try to apply
    const result = this.applyClientDelta(sessionId, optimisticDelta);

    if (result.success) {
      return {
        confirmed: true,
        state: result.state
      };
    }

    // Apply failed - generate correction
    const correctedDelta = this.generateCorrectedDelta(
      optimisticDelta,
      currentState
    );

    return {
      confirmed: false,
      correctedDelta,
      state: currentState
    };
  }

  /**
   * Generates a corrected delta for the client
   *
   * @param optimisticDelta - The client's optimistic delta
   * @param serverState - The current server state
   * @returns A delta that corrects the client's state
   */
  private generateCorrectedDelta(
    optimisticDelta: StateDelta,
    serverState: SyncGameState
  ): StateDelta {
    // Generate a delta that will bring client to server state
    const changes: StateChange[] = [];

    for (const change of optimisticDelta.changes) {
      const serverValue = getPathValue(serverState, change.path);

      // If server has different value, include correction
      if (JSON.stringify(serverValue) !== JSON.stringify(change.newValue)) {
        changes.push({
          path: change.path,
          oldValue: change.newValue, // What client thinks
          newValue: serverValue,    // What server has
          operation: 'update'
        });
      }
    }

    return {
      version: serverState.version + 1,
      sourceVersion: serverState.version,
      changes
    };
  }

  /**
   * Rolls back state to a specific version
   *
   * @param version - The version to roll back to
   * @returns Whether rollback was successful
   */
  rollbackToVersion(version: number): boolean {
    const snapshot = this.snapshots.find(s => s.version === version);
    if (!snapshot) {
      return false;
    }

    this.state = deepClone(snapshot.state);

    // Remove later deltas from history
    this.deltaHistory = this.deltaHistory.filter(d => d.version <= version);

    return true;
  }

  /**
   * Clears all pending optimistic updates for a session
   *
   * @param sessionId - The session to clear
   */
  clearPendingUpdates(sessionId: string): void {
    this.pendingUpdates.delete(sessionId);
  }
}