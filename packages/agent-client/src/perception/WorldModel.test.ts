/**
 * Tests for WorldModel
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { WorldModel } from './WorldModel';

describe('WorldModel', () => {
  let worldModel: WorldModel;

  beforeEach(() => {
    worldModel = new WorldModel();
  });

  describe('room tracking', () => {
    it('should visit a room', () => {
      const room = worldModel.visitRoom('room-1', 'Dark Cave', 'A dark and ominous cave.');

      expect(room.id).toBe('room-1');
      expect(room.name).toBe('Dark Cave');
      expect(room.visitCount).toBe(1);
    });

    it('should increment visit count on repeated visits', () => {
      worldModel.visitRoom('room-1', 'Dark Cave', 'A dark and ominous cave.');
      worldModel.visitRoom('room-1', 'Dark Cave', 'A dark and ominous cave.');

      const room = worldModel.getRoom('room-1');
      expect(room?.visitCount).toBe(2);
    });

    it('should track first and last visit times', () => {
      const room1 = worldModel.visitRoom('room-1', 'Test', 'Test');
      expect(room1.firstVisitedAt).toBeDefined();
      expect(room1.lastVisitedAt).toBeDefined();

      // Wait a tiny bit
      const firstVisit = room1.firstVisitedAt;

      worldModel.visitRoom('room-1', 'Test', 'Test');
      const room2 = worldModel.getRoom('room-1');

      expect(room2?.firstVisitedAt).toBe(firstVisit);
      expect(room2?.lastVisitedAt).toBeGreaterThanOrEqual(firstVisit!);
    });

    it('should get all rooms', () => {
      worldModel.visitRoom('room-1', 'Room 1', 'Description 1');
      worldModel.visitRoom('room-2', 'Room 2', 'Description 2');

      const rooms = worldModel.getAllRooms();
      expect(rooms).toHaveLength(2);
    });

    it('should mark room as explored', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.markRoomExplored('room-1');

      const room = worldModel.getRoom('room-1');
      expect(room?.fullyExplored).toBe(true);
    });

    it('should get current room ID', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      expect(worldModel.getCurrentRoomId()).toBe('room-1');
    });
  });

  describe('exit tracking', () => {
    it('should record an exit', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordExit('room-1', 'north', 'room-2');

      const unexplored = worldModel.getUnexploredExits('room-1');
      expect(unexplored).toHaveLength(1);
      expect(unexplored[0].direction).toBe('north');
    });

    it('should mark exit as used', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordExit('room-1', 'north', 'room-2');
      worldModel.markExitUsed('room-1', 'north', 'room-2');

      const unexplored = worldModel.getUnexploredExits('room-1');
      expect(unexplored).toHaveLength(0);
    });

    it('should get all unexplored exits', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordExit('room-1', 'north', 'room-2');
      worldModel.recordExit('room-1', 'south', 'room-3');

      worldModel.visitRoom('room-2', 'Test', 'Test');
      worldModel.recordExit('room-2', 'east', 'room-4');

      const allUnexplored = worldModel.getAllUnexploredExits();
      expect(allUnexplored).toHaveLength(3);
    });
  });

  describe('item tracking', () => {
    it('should record an item', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordItem('item-1', 'Sword', 'room-1');

      const uncollected = worldModel.getUncollectedItems('room-1');
      expect(uncollected).toHaveLength(1);
      expect(uncollected[0].name).toBe('Sword');
    });

    it('should mark item as collected', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordItem('item-1', 'Sword', 'room-1');
      worldModel.markItemCollected('item-1');

      const uncollected = worldModel.getUncollectedItems('room-1');
      expect(uncollected).toHaveLength(0);
    });

    it('should track item options', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordItem('item-1', 'Sword', 'room-1', {
        description: 'A sharp sword',
        takeable: true,
      });

      const uncollected = worldModel.getUncollectedItems('room-1');
      expect(uncollected[0].description).toBe('A sharp sword');
      expect(uncollected[0].takeable).toBe(true);
    });
  });

  describe('NPC tracking', () => {
    it('should record an NPC', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordNPC('npc-1', 'Guard', 'room-1');

      const untalked = worldModel.getUntalkedNPCs('room-1');
      expect(untalked).toHaveLength(1);
      expect(untalked[0].name).toBe('Guard');
    });

    it('should mark NPC as talked to', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordNPC('npc-1', 'Guard', 'room-1');
      worldModel.markNPCTalked('npc-1', 'quest');

      const untalked = worldModel.getUntalkedNPCs('room-1');
      expect(untalked).toHaveLength(0);

      // Check topic was recorded
      const stats = worldModel.getStats();
      expect(stats.npcsTalkedTo).toBe(1);
    });

    it('should track NPC options', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordNPC('npc-1', 'Guard', 'room-1', {
        description: 'A town guard',
        hostile: false,
      });

      const untalked = worldModel.getUntalkedNPCs('room-1');
      expect(untalked[0].description).toBe('A town guard');
      expect(untalked[0].hostile).toBe(false);
    });
  });

  describe('summary and statistics', () => {
    it('should get world knowledge summary', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordExit('room-1', 'north', 'room-2');
      worldModel.recordItem('item-1', 'Sword', 'room-1');
      worldModel.recordNPC('npc-1', 'Guard', 'room-1');

      const summary = worldModel.getSummary();

      expect(summary.roomsDiscovered).toBe(1);
      expect(summary.itemsFound).toBe(1);
      expect(summary.npcsMet).toBe(1);
    });

    it('should get statistics', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordExit('room-1', 'north', 'room-2');
      worldModel.recordExit('room-1', 'south', 'room-3');
      worldModel.markExitUsed('room-1', 'north', 'room-2');

      worldModel.recordItem('item-1', 'Sword', 'room-1');
      worldModel.recordItem('item-2', 'Shield', 'room-1');
      worldModel.markItemCollected('item-1');

      worldModel.recordNPC('npc-1', 'Guard', 'room-1');
      worldModel.markNPCTalked('npc-1');

      const stats = worldModel.getStats();

      expect(stats.roomsVisited).toBe(1);
      expect(stats.exitsDiscovered).toBe(2);
      expect(stats.exitsUsed).toBe(1);
      expect(stats.itemsFound).toBe(2);
      expect(stats.itemsCollected).toBe(1);
      expect(stats.npcsMet).toBe(1);
      expect(stats.npcsTalkedTo).toBe(1);
    });
  });

  describe('clear and persistence', () => {
    it('should clear all knowledge', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordItem('item-1', 'Sword', 'room-1');
      worldModel.recordNPC('npc-1', 'Guard', 'room-1');

      worldModel.clear();

      expect(worldModel.getAllRooms()).toHaveLength(0);
      expect(worldModel.getStats().itemsFound).toBe(0);
      expect(worldModel.getStats().npcsMet).toBe(0);
    });

    it('should export to JSON', () => {
      worldModel.visitRoom('room-1', 'Test', 'Test');
      worldModel.recordExit('room-1', 'north', 'room-2');
      worldModel.recordItem('item-1', 'Sword', 'room-1');
      worldModel.recordNPC('npc-1', 'Guard', 'room-1');

      const json = worldModel.toJSON() as any;

      expect(json.rooms).toHaveLength(1);
      expect(json.items).toHaveLength(1);
      expect(json.npcs).toHaveLength(1);
      expect(json.currentRoomId).toBe('room-1');
    });
  });
});