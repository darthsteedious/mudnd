import { describe, it, expect, beforeEach } from 'vitest';
import {
  SyncManager,
  createSnapshot,
  createDelta,
  applyDelta,
  validateDelta,
  resolveConflict,
  resolveConflictWithBase,
  getPathValue,
  setPathValue,
  type SyncGameState,
  type StateSnapshot,
  type StateDelta,
  type StateChange,
  type ValidationResult
} from './Sync';
import type { Player, Room, Item } from '@mudnd/shared';

// ============================================================================
// Test Fixtures
// ============================================================================

const createTestPlayer = (id: string, name: string, roomId: string): Player => ({
  id,
  name,
  currentRoomId: roomId,
  inventory: {
    items: [],
    capacity: 100,
    weight: 0
  },
  createdAt: new Date(),
  updatedAt: new Date()
});

const createTestRoom = (id: string, name: string): Room => ({
  id,
  name,
  description: `Test room ${name}`,
  exits: [],
  items: [],
  npcs: []
});

const createTestItem = (id: string, name: string): Item => ({
  id,
  name,
  description: `Test item ${name}`,
  takeable: true
});

const createTestGameState = (): SyncGameState => ({
  version: 1,
  players: new Map([
    ['player-1', createTestPlayer('player-1', 'Alice', 'room-1')],
    ['player-2', createTestPlayer('player-2', 'Bob', 'room-1')]
  ]),
  rooms: new Map([
    ['room-1', createTestRoom('room-1', 'Tavern')],
    ['room-2', createTestRoom('room-2', 'Forest')]
  ]),
  metadata: {
    startedAt: new Date(),
    lastModified: new Date(),
    worldId: 'world-1'
  }
});

// ============================================================================
// StateSnapshot Tests
// ============================================================================

describe('createSnapshot', () => {
  it('should create a snapshot with correct version', () => {
    const state = createTestGameState();
    const snapshot = createSnapshot(state);

    expect(snapshot.version).toBe(1);
    expect(snapshot.timestamp).toBeInstanceOf(Date);
    expect(snapshot.state).toBeDefined();
  });

  it('should include all players in snapshot', () => {
    const state = createTestGameState();
    const snapshot = createSnapshot(state);

    expect(snapshot.state.players.size).toBe(2);
    expect(snapshot.state.players.get('player-1')?.name).toBe('Alice');
    expect(snapshot.state.players.get('player-2')?.name).toBe('Bob');
  });

  it('should include all rooms in snapshot', () => {
    const state = createTestGameState();
    const snapshot = createSnapshot(state);

    expect(snapshot.state.rooms.size).toBe(2);
    expect(snapshot.state.rooms.get('room-1')?.name).toBe('Tavern');
    expect(snapshot.state.rooms.get('room-2')?.name).toBe('Forest');
  });

  it('should preserve metadata in snapshot', () => {
    const state = createTestGameState();
    const snapshot = createSnapshot(state);

    expect(snapshot.state.metadata.worldId).toBe('world-1');
    expect(snapshot.state.metadata.startedAt).toBeInstanceOf(Date);
    expect(snapshot.state.metadata.lastModified).toBeInstanceOf(Date);
  });

  it('should create deep copy of state', () => {
    const state = createTestGameState();
    const snapshot = createSnapshot(state);

    // Modify original state
    state.players.get('player-1')!.name = 'Modified';

    // Snapshot should not be affected
    expect(snapshot.state.players.get('player-1')?.name).toBe('Alice');
  });
});

// ============================================================================
// StateDelta Tests
// ============================================================================

describe('createDelta', () => {
  it('should create empty delta for identical states', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    const delta = createDelta(oldState, newState);

    expect(delta.version).toBe(newState.version);
    expect(delta.changes).toHaveLength(0);
  });

  it('should detect player position change', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    // Move player-1 to room-2
    newState.players.get('player-1')!.currentRoomId = 'room-2';
    newState.version = 2;

    const delta = createDelta(oldState, newState);

    expect(delta.version).toBe(2);
    expect(delta.changes.length).toBeGreaterThan(0);

    const positionChange = delta.changes.find(c =>
      c.path === 'players.player-1.currentRoomId'
    );
    expect(positionChange).toBeDefined();
    expect(positionChange?.oldValue).toBe('room-1');
    expect(positionChange?.newValue).toBe('room-2');
  });

  it('should detect player addition', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    // Add new player
    const newPlayer = createTestPlayer('player-3', 'Charlie', 'room-1');
    newState.players.set('player-3', newPlayer);
    newState.version = 2;

    const delta = createDelta(oldState, newState);

    const addChange = delta.changes.find(c =>
      c.path === 'players.player-3' && c.operation === 'add'
    );
    expect(addChange).toBeDefined();
    expect(addChange?.newValue).toEqual(newPlayer);
  });

  it('should detect player removal', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    // Remove player
    newState.players.delete('player-2');
    newState.version = 2;

    const delta = createDelta(oldState, newState);

    const removeChange = delta.changes.find(c =>
      c.path === 'players.player-2' && c.operation === 'remove'
    );
    expect(removeChange).toBeDefined();
    expect(removeChange?.oldValue).toBeDefined();
  });

  it('should detect room item changes', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    // Add item to room
    const sword = createTestItem('item-1', 'Sword');
    newState.rooms.get('room-1')!.items.push(sword);
    newState.version = 2;

    const delta = createDelta(oldState, newState);

    const itemChange = delta.changes.find(c =>
      c.path.includes('room-1.items')
    );
    expect(itemChange).toBeDefined();
  });

  it('should detect metadata changes', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    newState.metadata.lastModified = new Date('2024-01-02');
    newState.version = 2;

    const delta = createDelta(oldState, newState);

    const metaChange = delta.changes.find(c =>
      c.path === 'metadata.lastModified'
    );
    expect(metaChange).toBeDefined();
  });

  it('should detect multiple changes', () => {
    const oldState = createTestGameState();
    const newState = createTestGameState();

    // Multiple changes
    newState.players.get('player-1')!.currentRoomId = 'room-2';
    newState.players.get('player-2')!.name = 'Robert';
    newState.version = 2;

    const delta = createDelta(oldState, newState);

    expect(delta.changes.length).toBeGreaterThanOrEqual(2);
  });
});

// ============================================================================
// applyDelta Tests
// ============================================================================

describe('applyDelta', () => {
  it('should apply position change correctly', () => {
    const state = createTestGameState();
    const delta: StateDelta = {
      version: 2,
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-2',
        operation: 'update'
      }]
    };

    const newState = applyDelta(state, delta);

    expect(newState.players.get('player-1')?.currentRoomId).toBe('room-2');
    expect(newState.version).toBe(2);
  });

  it('should apply player addition correctly', () => {
    const state = createTestGameState();
    const newPlayer = createTestPlayer('player-3', 'Charlie', 'room-1');

    const delta: StateDelta = {
      version: 2,
      changes: [{
        path: 'players.player-3',
        oldValue: undefined,
        newValue: newPlayer,
        operation: 'add'
      }]
    };

    const newState = applyDelta(state, delta);

    expect(newState.players.has('player-3')).toBe(true);
    expect(newState.players.get('player-3')?.name).toBe('Charlie');
  });

  it('should apply player removal correctly', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: 2,
      changes: [{
        path: 'players.player-2',
        oldValue: state.players.get('player-2'),
        newValue: undefined,
        operation: 'remove'
      }]
    };

    const newState = applyDelta(state, delta);

    expect(newState.players.has('player-2')).toBe(false);
  });

  it('should apply nested property changes', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: 2,
      changes: [{
        path: 'players.player-1.inventory.weight',
        oldValue: 0,
        newValue: 10,
        operation: 'update'
      }]
    };

    const newState = applyDelta(state, delta);

    expect(newState.players.get('player-1')?.inventory.weight).toBe(10);
  });

  it('should not modify original state', () => {
    const state = createTestGameState();
    const originalRoomId = state.players.get('player-1')!.currentRoomId;

    const delta: StateDelta = {
      version: 2,
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-2',
        operation: 'update'
      }]
    };

    applyDelta(state, delta);

    // Original should be unchanged
    expect(state.players.get('player-1')?.currentRoomId).toBe(originalRoomId);
  });

  it('should apply multiple changes in order', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: 3,
      changes: [
        {
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        },
        {
          path: 'players.player-1.name',
          oldValue: 'Alice',
          newValue: 'Alice the Brave',
          operation: 'update'
        }
      ]
    };

    const newState = applyDelta(state, delta);

    const player = newState.players.get('player-1');
    expect(player?.currentRoomId).toBe('room-2');
    expect(player?.name).toBe('Alice the Brave');
  });
});

// ============================================================================
// validateDelta Tests
// ============================================================================

describe('validateDelta', () => {
  it('should validate correct delta', () => {
    const state = createTestGameState();
    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-2',
        operation: 'update'
      }]
    };

    const result = validateDelta(state, delta);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject delta with wrong old value', () => {
    const state = createTestGameState();
    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'wrong-room', // Wrong - should be 'room-1'
        newValue: 'room-2',
        operation: 'update'
      }]
    };

    const result = validateDelta(state, delta);

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]).toContain('Old value mismatch');
  });

  it('should reject delta with invalid path', () => {
    const state = createTestGameState();
    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.nonexistent.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-2',
        operation: 'update'
      }]
    };

    const result = validateDelta(state, delta);

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should reject delta with version too low', () => {
    const state = createTestGameState();
    state.version = 5;

    const delta: StateDelta = {
      version: 3, // Too low
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-2',
        operation: 'update'
      }]
    };

    const result = validateDelta(state, delta);

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('version');
  });

  it('should reject delta that adds existing player', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.player-1', // Already exists
        oldValue: undefined,
        newValue: createTestPlayer('player-1', 'New Alice', 'room-1'),
        operation: 'add'
      }]
    };

    const result = validateDelta(state, delta);

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('already exists');
  });

  it('should reject delta that removes non-existent player', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.nonexistent',
        oldValue: undefined,
        newValue: undefined,
        operation: 'remove'
      }]
    };

    const result = validateDelta(state, delta);

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('not found');
  });

  it('should validate movement to valid room', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-2', // Valid room
        operation: 'update'
      }]
    };

    const result = validateDelta(state, delta, { validateRoomMovement: true });

    expect(result.valid).toBe(true);
  });

  it('should reject movement to invalid room when validation enabled', () => {
    const state = createTestGameState();

    const delta: StateDelta = {
      version: state.version + 1,
      changes: [{
        path: 'players.player-1.currentRoomId',
        oldValue: 'room-1',
        newValue: 'room-999', // Invalid room
        operation: 'update'
      }]
    };

    const result = validateDelta(state, delta, { validateRoomMovement: true });

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('room');
  });
});

// ============================================================================
// resolveConflict Tests
// ============================================================================

describe('resolveConflict', () => {
  it('should prefer server state by default', () => {
    const clientState = createTestGameState();
    const serverState = createTestGameState();

    clientState.players.get('player-1')!.currentRoomId = 'room-2';
    clientState.version = 2;

    serverState.players.get('player-1')!.currentRoomId = 'room-3';
    serverState.version = 3;

    const resolved = resolveConflict(clientState, serverState);

    expect(resolved.players.get('player-1')?.currentRoomId).toBe('room-3');
    expect(resolved.version).toBe(serverState.version);
  });

  it('should merge non-conflicting changes', () => {
    // Create base state (common ancestor)
    const baseState = createTestGameState();

    // Create client state with player-1's name changed
    const clientState = createTestGameState();
    clientState.players.get('player-1')!.name = 'Alice the Brave';

    // Create server state with player-2's room changed
    const serverState = createTestGameState();
    serverState.players.get('player-2')!.currentRoomId = 'room-2';
    serverState.version = 2;

    // Resolve with base state awareness
    const resolved = resolveConflictWithBase(clientState, serverState, baseState);

    // Should keep both changes
    expect(resolved.players.get('player-1')?.name).toBe('Alice the Brave');
    expect(resolved.players.get('player-2')?.currentRoomId).toBe('room-2');
  });

  it('should use server version number', () => {
    const clientState = createTestGameState();
    const serverState = createTestGameState();

    clientState.version = 5;
    serverState.version = 10;

    const resolved = resolveConflict(clientState, serverState);

    expect(resolved.version).toBe(10);
  });

  it('should preserve server additions not in client', () => {
    const clientState = createTestGameState();
    const serverState = createTestGameState();

    // Server added a new player
    const newPlayer = createTestPlayer('player-3', 'Charlie', 'room-1');
    serverState.players.set('player-3', newPlayer);

    const resolved = resolveConflict(clientState, serverState);

    expect(resolved.players.has('player-3')).toBe(true);
    expect(resolved.players.get('player-3')?.name).toBe('Charlie');
  });

  it('should preserve client additions not in server', () => {
    const clientState = createTestGameState();
    const serverState = createTestGameState();

    // Client added a new player
    const newPlayer = createTestPlayer('player-3', 'Charlie', 'room-1');
    clientState.players.set('player-3', newPlayer);

    const resolved = resolveConflict(clientState, serverState);

    expect(resolved.players.has('player-3')).toBe(true);
    expect(resolved.players.get('player-3')?.name).toBe('Charlie');
  });

  it('should update lastModified timestamp', () => {
    const clientState = createTestGameState();
    const serverState = createTestGameState();

    const resolved = resolveConflict(clientState, serverState);

    expect(resolved.metadata.lastModified.getTime()).toBeGreaterThanOrEqual(
      serverState.metadata.lastModified.getTime()
    );
  });

  it('should handle conflicting changes to same property', () => {
    const clientState = createTestGameState();
    const serverState = createTestGameState();

    // Both changed same player's name
    clientState.players.get('player-1')!.name = 'Alice the Brave';
    serverState.players.get('player-1')!.name = 'Alice the Bold';

    const resolved = resolveConflict(clientState, serverState);

    // Server wins for conflicts
    expect(resolved.players.get('player-1')?.name).toBe('Alice the Bold');
  });
});

// ============================================================================
// SyncManager Tests
// ============================================================================

describe('SyncManager', () => {
  let syncManager: SyncManager;

  beforeEach(() => {
    syncManager = new SyncManager();
  });

  describe('constructor', () => {
    it('should initialize with empty state', () => {
      const state = syncManager.getState();
      expect(state.version).toBe(0);
      expect(state.players.size).toBe(0);
      expect(state.rooms.size).toBe(0);
    });
  });

  describe('initializeState', () => {
    it('should initialize state correctly', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const state = syncManager.getState();
      expect(state.version).toBe(1);
      expect(state.players.size).toBe(2);
      expect(state.rooms.size).toBe(2);
    });

    it('should create snapshot after initialization', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const snapshot = syncManager.getLatestSnapshot();
      expect(snapshot).toBeDefined();
      expect(snapshot?.version).toBe(1);
    });
  });

  describe('applyClientDelta', () => {
    it('should apply valid client delta', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const delta: StateDelta = {
        version: 2,
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        }]
      };

      const result = syncManager.applyClientDelta('session-1', delta);

      expect(result.success).toBe(true);
      expect(result.state.players.get('player-1')?.currentRoomId).toBe('room-2');
    });

    it('should reject invalid client delta', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const delta: StateDelta = {
        version: 2,
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'wrong-value',
          newValue: 'room-2',
          operation: 'update'
        }]
      };

      const result = syncManager.applyClientDelta('session-1', delta);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should update version after applying delta', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const delta: StateDelta = {
        version: 2,
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        }]
      };

      syncManager.applyClientDelta('session-1', delta);

      const state = syncManager.getState();
      expect(state.version).toBe(2);
    });
  });

  describe('createClientSnapshot', () => {
    it('should create snapshot for specific client', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const snapshot = syncManager.createClientSnapshot('session-1');

      expect(snapshot).toBeDefined();
      expect(snapshot.version).toBe(1);
      expect(snapshot.state).toBeDefined();
    });
  });

  describe('getChangesSince', () => {
    it('should return changes since a version', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      // Apply first delta
      const delta1: StateDelta = {
        version: 2,
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        }]
      };
      syncManager.applyClientDelta('session-1', delta1);

      // Apply second delta
      const delta2: StateDelta = {
        version: 3,
        changes: [{
          path: 'players.player-2.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        }]
      };
      syncManager.applyClientDelta('session-1', delta2);

      const changes = syncManager.getChangesSince(1);

      expect(changes.length).toBe(2);
      expect(changes[0].version).toBe(2);
      expect(changes[1].version).toBe(3);
    });

    it('should return empty array if at latest version', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      const changes = syncManager.getChangesSince(1);

      expect(changes).toHaveLength(0);
    });
  });

  describe('reconcileWithOptimisticUpdate', () => {
    it('should apply optimistic update if server confirms', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      // Client optimistically moves player
      const optimisticDelta: StateDelta = {
        version: 2,
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        }]
      };

      const result = syncManager.reconcileWithOptimisticUpdate(
        'session-1',
        'player-1',
        optimisticDelta
      );

      expect(result.confirmed).toBe(true);
      expect(result.correctedDelta).toBeUndefined();
    });

    it('should correct optimistic update if conflict detected', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      // First, have another session make a change
      const serverDelta: StateDelta = {
        version: 2,
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-3',
          operation: 'update'
        }]
      };
      syncManager.applyClientDelta('session-2', serverDelta);

      // Client tries optimistic update based on stale state
      const optimisticDelta: StateDelta = {
        version: 2, // Version conflict!
        changes: [{
          path: 'players.player-1.currentRoomId',
          oldValue: 'room-1',
          newValue: 'room-2',
          operation: 'update'
        }]
      };

      const result = syncManager.reconcileWithOptimisticUpdate(
        'session-1',
        'player-1',
        optimisticDelta
      );

      expect(result.confirmed).toBe(false);
      expect(result.correctedDelta).toBeDefined();
      expect(result.correctedDelta?.version).toBeGreaterThan(2);
    });
  });

  describe('snapshotHistory', () => {
    it('should maintain snapshot history', () => {
      const initialState = createTestGameState();
      syncManager.initializeState(initialState);

      // Apply several deltas
      for (let i = 0; i < 5; i++) {
        const delta: StateDelta = {
          version: i + 2,
          changes: [{
            path: `players.player-1.inventory.weight`,
            oldValue: i,
            newValue: i + 1,
            operation: 'update'
          }]
        };
        syncManager.applyClientDelta('session-1', delta);
      }

      const history = syncManager.getSnapshotHistory();

      expect(history.length).toBeGreaterThan(1);
      expect(history[0].version).toBe(1);
    });

    it('should limit snapshot history size', () => {
      const initialState = createTestGameState();
      syncManager = new SyncManager({ maxSnapshotHistory: 5 });
      syncManager.initializeState(initialState);

      // Apply many deltas
      for (let i = 0; i < 20; i++) {
        const delta: StateDelta = {
          version: i + 2,
          changes: [{
            path: `players.player-1.inventory.weight`,
            oldValue: i,
            newValue: i + 1,
            operation: 'update'
          }]
        };
        syncManager.applyClientDelta('session-1', delta);
      }

      const history = syncManager.getSnapshotHistory();

      expect(history.length).toBeLessThanOrEqual(5);
    });
  });
});

// ============================================================================
// Helper Function Tests
// ============================================================================

describe('getPathValue and setPathValue', () => {
  it('should get nested value correctly', () => {
    const state = createTestGameState();

    const value = getPathValue(state, 'players.player-1.currentRoomId');
    expect(value).toBe('room-1');
  });

  it('should return undefined for non-existent path', () => {
    const state = createTestGameState();

    const value = getPathValue(state, 'players.nonexistent.currentRoomId');
    expect(value).toBeUndefined();
  });

  it('should set nested value correctly', () => {
    const state = createTestGameState();

    const newState = setPathValue(state, 'players.player-1.currentRoomId', 'room-2');

    expect(newState.players.get('player-1')?.currentRoomId).toBe('room-2');
  });

  it('should not modify original state when setting', () => {
    const state = createTestGameState();

    setPathValue(state, 'players.player-1.currentRoomId', 'room-2');

    expect(state.players.get('player-1')?.currentRoomId).toBe('room-1');
  });
});