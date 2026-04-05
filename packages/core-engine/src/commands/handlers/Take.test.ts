import { describe, it, expect, beforeEach } from 'vitest';
import { TakeHandler } from './Take';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';
import type { Item } from '@mudnd/shared';

describe('TakeHandler', () => {
  let world: World;
  let player: Player;
  let handler: TakeHandler;
  let room: Room;

  beforeEach(() => {
    room = new Room({
      id: 'test-room',
      name: 'Test Room',
      description: 'A test room with items.',
    });

    world = new World();
    world.addRoom(room);

    player = new Player({
      id: 'player-1',
      name: 'Test Player',
      currentRoomId: 'test-room',
      inventoryCapacity: 10,
    });

    handler = new TakeHandler(world, player);
  });

  describe('execute', () => {
    it('should pick up a takeable item from the room', () => {
      // Add item to room
      room.addItem({
        id: 'sword-1',
        name: 'Rusty Sword',
        description: 'A rusty iron sword.',
        takeable: true,
      });

      const result = handler.execute('Rusty Sword');

      expect(result.success).toBe(true);
      expect(result.message).toContain('pick up');
      expect(room.items).toHaveLength(0);
      expect(player.inventory.items).toHaveLength(1);
      expect(player.inventory.items[0].name).toBe('Rusty Sword');
      expect(result.stateChanges).toContainEqual(
        expect.objectContaining({ type: 'item:taken' })
      );
    });

    it('should find item with partial name match', () => {
      room.addItem({
        id: 'sword-1',
        name: 'Rusty Iron Sword',
        description: 'A rusty iron sword.',
        takeable: true,
      });

      const result = handler.execute('rusty');

      expect(result.success).toBe(true);
      expect(player.inventory.items[0].name).toBe('Rusty Iron Sword');
    });

    it('should find item with case-insensitive match', () => {
      room.addItem({
        id: 'sword-1',
        name: 'Rusty Sword',
        description: 'A rusty iron sword.',
        takeable: true,
      });

      const result = handler.execute('RUSTY SWORD');

      expect(result.success).toBe(true);
      expect(player.inventory.items[0].name).toBe('Rusty Sword');
    });

    it('should fail if item is not takeable', () => {
      room.addItem({
        id: 'statue-1',
        name: 'Heavy Statue',
        description: 'A heavy stone statue.',
        takeable: false,
      });

      const result = handler.execute('Heavy Statue');

      expect(result.success).toBe(false);
      expect(result.message).toContain("can't take");
      expect(room.items).toHaveLength(1);
      expect(player.inventory.items).toHaveLength(0);
    });

    it('should fail if item is not in room', () => {
      const result = handler.execute('Nonexistent Item');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't see any");
    });

    it('should fail if inventory is full', () => {
      // Fill inventory to capacity
      for (let i = 0; i < 10; i++) {
        player.inventory.items.push({
          id: `item-${i}`,
          name: `Item ${i}`,
          description: `Item ${i}`,
          takeable: true,
        });
      }

      room.addItem({
        id: 'sword-1',
        name: 'Sword',
        description: 'A sword.',
        takeable: true,
      });

      const result = handler.execute('Sword');

      expect(result.success).toBe(false);
      expect(result.message).toContain('inventory is full');
      expect(room.items).toHaveLength(1);
    });

    it('should fail if player has no room', () => {
      player.currentRoomId = null;

      const result = handler.execute('Sword');

      expect(result.success).toBe(false);
      expect(result.message).toContain('nowhere');
    });

    it('should fail if room does not exist', () => {
      player.currentRoomId = 'nonexistent-room';

      const result = handler.execute('Sword');

      expect(result.success).toBe(false);
      expect(result.message).toContain('does not exist');
    });

    it('should handle multiple items with similar names', () => {
      room.addItem({
        id: 'sword-1',
        name: 'Iron Sword',
        description: 'A iron sword.',
        takeable: true,
      });

      room.addItem({
        id: 'sword-2',
        name: 'Steel Sword',
        description: 'A steel sword.',
        takeable: true,
      });

      // Should pick the first matching item
      const result = handler.execute('sword');

      expect(result.success).toBe(true);
      expect(player.inventory.items).toHaveLength(1);
      expect(room.items).toHaveLength(1);
    });
  });
});