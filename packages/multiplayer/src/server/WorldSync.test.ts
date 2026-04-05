import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WorldSync, type WorldChange, type WorldChangeData, type ClientBroadcaster } from './WorldSync';
import { World } from '@mudnd/core-engine';
import { Room } from '@mudnd/core-engine';

describe('WorldSync', () => {
  let worldSync: WorldSync;
  let mockBroadcaster: ClientBroadcaster;
  let world: World;
  let room1: Room;
  let room2: Room;

  beforeEach(() => {
    // Create mock broadcaster
    mockBroadcaster = {
      broadcast: vi.fn(),
      broadcastToRoom: vi.fn(),
      send: vi.fn()
    };

    // Create test world with rooms
    room1 = new Room({ id: 'room-1', name: 'Tavern', description: 'A cozy tavern' });
    room2 = new Room({ id: 'room-2', name: 'Street', description: 'A dusty street' });
    world = new World('world-1', 'Test World', [room1, room2]);

    worldSync = new WorldSync(world, mockBroadcaster);
  });

  describe('recordChange', () => {
    it('should record an NPC death change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1', npcName: 'Goblin' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(change);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0]).toEqual(change);
    });

    it('should record an item pickup change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'item_pickup',
        roomId: 'room-1',
        data: { itemId: 'sword-1', itemName: 'Rusty Sword', playerId: 'player-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(change);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0].type).toBe('item_pickup');
    });

    it('should record an item drop change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'item_drop',
        roomId: 'room-1',
        data: { itemId: 'sword-1', itemName: 'Rusty Sword', playerId: 'player-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(change);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0].type).toBe('item_drop');
    });

    it('should record a door unlock change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'door_unlock',
        roomId: 'room-1',
        data: { exitDirection: 'north', unlockedBy: 'player-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(change);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0].type).toBe('door_unlock');
    });

    it('should record an environment change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'environment',
        roomId: 'room-1',
        data: { effectType: 'light', active: true, description: 'A torch flickers to life' },
        timestamp: new Date(),
        version: 1,
        permanent: false
      };

      worldSync.recordChange(change);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0].type).toBe('environment');
      expect(changes[0].permanent).toBe(false);
    });

    it('should record a quest state change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'quest',
        roomId: 'room-1',
        data: { questId: 'quest-1', newState: 'completed', playerId: 'player-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(change);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0].type).toBe('quest');
    });

    it('should increment version for each change', () => {
      const change1: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const change2: WorldChange = {
        id: 'change-2',
        type: 'item_pickup',
        roomId: 'room-1',
        data: { itemId: 'sword-1' },
        timestamp: new Date(),
        version: 2,
        permanent: true
      };

      worldSync.recordChange(change1);
      worldSync.recordChange(change2);

      expect(worldSync.getCurrentVersion()).toBe(2);
    });
  });

  describe('broadcastChange', () => {
    it('should broadcast change to room occupants', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1', npcName: 'Goblin' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const affectedClients = ['player-1', 'player-2'];
      worldSync.broadcastChange(change, affectedClients);

      expect(mockBroadcaster.broadcast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'world_change',
          change: change
        }),
        affectedClients
      );
    });

    it('should not broadcast to empty client list', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.broadcastChange(change, []);

      expect(mockBroadcaster.broadcast).not.toHaveBeenCalled();
    });
  });

  describe('getChangesSince', () => {
    it('should return empty array for version 0 with no changes', () => {
      const changes = worldSync.getChangesSince(0);
      expect(changes).toEqual([]);
    });

    it('should return changes since specified version', () => {
      const change1: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date('2024-01-01T10:00:00Z'),
        version: 1,
        permanent: true
      };

      const change2: WorldChange = {
        id: 'change-2',
        type: 'item_pickup',
        roomId: 'room-1',
        data: { itemId: 'sword-1' },
        timestamp: new Date('2024-01-01T10:01:00Z'),
        version: 2,
        permanent: true
      };

      const change3: WorldChange = {
        id: 'change-3',
        type: 'door_unlock',
        roomId: 'room-2',
        data: { exitDirection: 'north' },
        timestamp: new Date('2024-01-01T10:02:00Z'),
        version: 3,
        permanent: true
      };

      worldSync.recordChange(change1);
      worldSync.recordChange(change2);
      worldSync.recordChange(change3);

      const changes = worldSync.getChangesSince(1);
      expect(changes).toHaveLength(2);
      expect(changes[0].id).toBe('change-2');
      expect(changes[1].id).toBe('change-3');
    });

    it('should return all changes when version is 0', () => {
      const change1: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const change2: WorldChange = {
        id: 'change-2',
        type: 'item_pickup',
        roomId: 'room-1',
        data: { itemId: 'sword-1' },
        timestamp: new Date(),
        version: 2,
        permanent: true
      };

      worldSync.recordChange(change1);
      worldSync.recordChange(change2);

      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(2);
    });

    it('should return changes filtered by room', () => {
      const change1: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const change2: WorldChange = {
        id: 'change-2',
        type: 'item_pickup',
        roomId: 'room-2',
        data: { itemId: 'sword-1' },
        timestamp: new Date(),
        version: 2,
        permanent: true
      };

      worldSync.recordChange(change1);
      worldSync.recordChange(change2);

      const changes = worldSync.getChangesSince(0, 'room-1');
      expect(changes).toHaveLength(1);
      expect(changes[0].roomId).toBe('room-1');
    });
  });

  describe('applyChangeToWorld', () => {
    it('should apply NPC death to world (remove NPC from room)', () => {
      // Add NPC to room first
      room1.addNPC({ id: 'goblin-1', name: 'Goblin', description: 'A mean goblin' });

      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const updatedWorld = worldSync.applyChangeToWorld(change, world);
      const updatedRoom = updatedWorld.getRoom('room-1');

      expect(updatedRoom?.npcs.find(n => n.id === 'goblin-1')).toBeUndefined();
    });

    it('should apply item pickup to world (remove item from room)', () => {
      // Add item to room first
      room1.addItem({ id: 'sword-1', name: 'Rusty Sword', description: 'A rusty sword', takeable: true });

      const change: WorldChange = {
        id: 'change-1',
        type: 'item_pickup',
        roomId: 'room-1',
        data: { itemId: 'sword-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const updatedWorld = worldSync.applyChangeToWorld(change, world);
      const updatedRoom = updatedWorld.getRoom('room-1');

      expect(updatedRoom?.items.find(i => i.id === 'sword-1')).toBeUndefined();
    });

    it('should apply item drop to world (add item to room)', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'item_drop',
        roomId: 'room-1',
        data: {
          item: { id: 'sword-1', name: 'Rusty Sword', description: 'A rusty sword', takeable: true }
        },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const updatedWorld = worldSync.applyChangeToWorld(change, world);
      const updatedRoom = updatedWorld.getRoom('room-1');

      expect(updatedRoom?.items.find(i => i.id === 'sword-1')).toBeDefined();
      expect(updatedRoom?.items.find(i => i.id === 'sword-1')?.name).toBe('Rusty Sword');
    });

    it('should apply door unlock to world', () => {
      // Add locked exit
      room1.addExit({ direction: 'north', targetRoomId: 'room-2', locked: true, keyId: 'key-1' });

      const change: WorldChange = {
        id: 'change-1',
        type: 'door_unlock',
        roomId: 'room-1',
        data: { exitDirection: 'north' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const updatedWorld = worldSync.applyChangeToWorld(change, world);
      const updatedRoom = updatedWorld.getRoom('room-1');
      const exit = updatedRoom?.exits.find(e => e.direction === 'north');

      expect(exit?.locked).toBe(false);
    });

    it('should apply environment change to world', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'environment',
        roomId: 'room-1',
        data: { effectType: 'light', active: true, source: 'torch-1' },
        timestamp: new Date(),
        version: 1,
        permanent: false
      };

      const updatedWorld = worldSync.applyChangeToWorld(change, world);

      // Environment changes should be tracked but not permanently modify the room
      const activeEffects = worldSync.getActiveEnvironmentEffects('room-1');
      expect(activeEffects).toHaveLength(1);
      expect(activeEffects[0].effectType).toBe('light');
    });

    it('should apply quest state change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'quest',
        roomId: 'room-1',
        data: { questId: 'quest-1', newState: 'completed', playerId: 'player-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const updatedWorld = worldSync.applyChangeToWorld(change, world);
      expect(updatedWorld).toBeDefined();

      // Quest changes should be tracked per player
      const questState = worldSync.getQuestState('player-1', 'quest-1');
      expect(questState).toBe('completed');
    });

    it('should return unchanged world for unknown change type', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'unknown' as 'npc_death',
        roomId: 'room-1',
        data: {},
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const result = worldSync.applyChangeToWorld(change, world);
      expect(result).toBe(world);
    });
  });

  describe('revertChange', () => {
    it('should revert NPC death (respawn NPC)', () => {
      room1.addNPC({ id: 'goblin-1', name: 'Goblin', description: 'A mean goblin' });

      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1', npc: { id: 'goblin-1', name: 'Goblin', description: 'A mean goblin' } },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      // Apply and then revert
      worldSync.applyChangeToWorld(change, world);
      expect(world.getRoom('room-1')?.npcs).toHaveLength(0);

      worldSync.revertChange(change, world);
      expect(world.getRoom('room-1')?.npcs).toHaveLength(1);
      expect(world.getRoom('room-1')?.npcs[0].name).toBe('Goblin');
    });

    it('should revert item pickup (return item to room)', () => {
      room1.addItem({ id: 'sword-1', name: 'Rusty Sword', description: 'A rusty sword', takeable: true });

      const change: WorldChange = {
        id: 'change-1',
        type: 'item_pickup',
        roomId: 'room-1',
        data: {
          itemId: 'sword-1',
          item: { id: 'sword-1', name: 'Rusty Sword', description: 'A rusty sword', takeable: true }
        },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      // Apply and then revert
      worldSync.applyChangeToWorld(change, world);
      expect(world.getRoom('room-1')?.items).toHaveLength(0);

      worldSync.revertChange(change, world);
      expect(world.getRoom('room-1')?.items).toHaveLength(1);
      expect(world.getRoom('room-1')?.items[0].name).toBe('Rusty Sword');
    });

    it('should revert item drop (remove from room)', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'item_drop',
        roomId: 'room-1',
        data: {
          itemId: 'sword-1',
          item: { id: 'sword-1', name: 'Rusty Sword', description: 'A rusty sword', takeable: true }
        },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      // Apply and then revert
      worldSync.applyChangeToWorld(change, world);
      expect(world.getRoom('room-1')?.items).toHaveLength(1);

      worldSync.revertChange(change, world);
      expect(world.getRoom('room-1')?.items).toHaveLength(0);
    });

    it('should revert door unlock (relock)', () => {
      room1.addExit({ direction: 'north', targetRoomId: 'room-2', locked: true, keyId: 'key-1' });

      const change: WorldChange = {
        id: 'change-1',
        type: 'door_unlock',
        roomId: 'room-1',
        data: { exitDirection: 'north', wasLocked: true },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      // Apply and then revert
      worldSync.applyChangeToWorld(change, world);
      expect(world.getRoom('room-1')?.exits.find(e => e.direction === 'north')?.locked).toBe(false);

      worldSync.revertChange(change, world);
      expect(world.getRoom('room-1')?.exits.find(e => e.direction === 'north')?.locked).toBe(true);
    });
  });

  describe('permanent vs temporary changes', () => {
    it('should track permanent changes in history', () => {
      const permanentChange: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(permanentChange);

      const permanentChanges = worldSync.getPermanentChanges();
      expect(permanentChanges).toHaveLength(1);
    });

    it('should track temporary changes separately', () => {
      const temporaryChange: WorldChange = {
        id: 'change-1',
        type: 'environment',
        roomId: 'room-1',
        data: { effectType: 'light', active: true },
        timestamp: new Date(),
        version: 1,
        permanent: false,
        expiresAt: new Date(Date.now() + 60000) // 1 minute from now
      };

      worldSync.recordChange(temporaryChange);

      const temporaryChanges = worldSync.getTemporaryChanges();
      expect(temporaryChanges).toHaveLength(1);
    });

    it('should expire temporary changes', () => {
      const expiredChange: WorldChange = {
        id: 'change-1',
        type: 'environment',
        roomId: 'room-1',
        data: { effectType: 'light', active: true },
        timestamp: new Date(Date.now() - 120000), // 2 minutes ago
        version: 1,
        permanent: false,
        expiresAt: new Date(Date.now() - 60000) // 1 minute ago
      };

      worldSync.recordChange(expiredChange);

      // Clean up expired
      worldSync.cleanupExpiredChanges();

      const temporaryChanges = worldSync.getTemporaryChanges();
      expect(temporaryChanges).toHaveLength(0);
    });

    it('should persist permanent changes through versioning', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'door_unlock',
        roomId: 'room-1',
        data: { exitDirection: 'north' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.recordChange(change);

      // Simulate reconnection
      const changes = worldSync.getChangesSince(0);
      expect(changes).toHaveLength(1);
      expect(changes[0].permanent).toBe(true);
    });
  });

  describe('versioning', () => {
    it('should start with version 0', () => {
      expect(worldSync.getCurrentVersion()).toBe(0);
    });

    it('should increment version on each change', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: worldSync.getNextVersion(),
        permanent: true
      };

      worldSync.recordChange(change);
      expect(worldSync.getCurrentVersion()).toBe(1);
    });

    it('should assign versions automatically when recording', () => {
      worldSync.recordChange({
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        permanent: true
      });

      worldSync.recordChange({
        id: 'change-2',
        type: 'item_pickup',
        roomId: 'room-1',
        data: { itemId: 'sword-1' },
        timestamp: new Date(),
        permanent: true
      });

      const changes = worldSync.getChangesSince(0);
      expect(changes[0].version).toBe(1);
      expect(changes[1].version).toBe(2);
    });
  });

  describe('multiple clients receive same change', () => {
    it('should broadcast to multiple clients', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      const clients = ['player-1', 'player-2', 'player-3'];
      worldSync.broadcastChange(change, clients);

      expect(mockBroadcaster.broadcast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'world_change',
          change: change
        }),
        clients
      );
    });

    it('should use room-based broadcasting', () => {
      const change: WorldChange = {
        id: 'change-1',
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        timestamp: new Date(),
        version: 1,
        permanent: true
      };

      worldSync.broadcastChangeToRoom(change, 'room-1');

      expect(mockBroadcaster.broadcastToRoom).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'world_change',
          change: change
        }),
        'room-1'
      );
    });
  });

  describe('createChange helper', () => {
    it('should create a change with auto-generated id and version', () => {
      const change = worldSync.createChange({
        type: 'npc_death',
        roomId: 'room-1',
        data: { npcId: 'goblin-1' },
        permanent: true
      });

      expect(change.id).toBeDefined();
      expect(change.id).toMatch(/^change-/);
      expect(change.version).toBe(1);
      expect(change.timestamp).toBeInstanceOf(Date);
    });

    it('should create a temporary change with expiration', () => {
      const change = worldSync.createChange({
        type: 'environment',
        roomId: 'room-1',
        data: { effectType: 'light' },
        permanent: false,
        durationMs: 60000
      });

      expect(change.permanent).toBe(false);
      expect(change.expiresAt).toBeInstanceOf(Date);
      expect(change.expiresAt!.getTime()).toBeGreaterThan(Date.now());
    });
  });
});