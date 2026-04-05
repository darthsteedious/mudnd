import { describe, it, expect, beforeEach } from 'vitest';
import { DropHandler } from './Drop';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('DropHandler', () => {
  let world: World;
  let player: Player;
  let handler: DropHandler;
  let room: Room;

  beforeEach(() => {
    room = new Room({
      id: 'test-room',
      name: 'Test Room',
      description: 'A test room.',
    });

    world = new World();
    world.addRoom(room);

    player = new Player({
      id: 'player-1',
      name: 'Test Player',
      currentRoomId: 'test-room',
      inventoryCapacity: 10,
    });

    // Add items to inventory after creation
    player.addItemToInventory({ id: 'sword-1', name: 'Iron Sword', description: 'A iron sword.', takeable: true });
    player.addItemToInventory({ id: 'potion-1', name: 'Health Potion', description: 'A healing potion.', takeable: true });

    handler = new DropHandler(world, player);
  });

  describe('execute', () => {
    it('should drop an item from inventory to the room', () => {
      const result = handler.execute('Iron Sword');

      expect(result.success).toBe(true);
      expect(result.message).toContain('drop');
      expect(player.inventory.items).toHaveLength(1);
      expect(room.items).toHaveLength(1);
      expect(room.items[0].name).toBe('Iron Sword');
      expect(result.stateChanges).toContainEqual(
        expect.objectContaining({ type: 'item:dropped' })
      );
    });

    it('should find item with partial name match', () => {
      const result = handler.execute('potion');

      expect(result.success).toBe(true);
      expect(player.inventory.items).toHaveLength(1);
      expect(room.items[0].name).toBe('Health Potion');
    });

    it('should find item with case-insensitive match', () => {
      const result = handler.execute('IRON SWORD');

      expect(result.success).toBe(true);
      expect(player.inventory.items[0].name).toBe('Health Potion');
    });

    it('should fail if item is not in inventory', () => {
      const result = handler.execute('Nonexistent Item');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't have any");
      expect(player.inventory.items).toHaveLength(2);
      expect(room.items).toHaveLength(0);
    });

    it('should fail if player has no room', () => {
      player.currentRoomId = null;

      const result = handler.execute('Iron Sword');

      expect(result.success).toBe(false);
      expect(result.message).toContain('nowhere');
    });

    it('should fail if room does not exist', () => {
      player.currentRoomId = 'nonexistent-room';

      const result = handler.execute('Iron Sword');

      expect(result.success).toBe(false);
      expect(result.message).toContain('does not exist');
    });

    it('should handle dropping from empty inventory', () => {
      player.inventory.items = [];

      const result = handler.execute('anything');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't have any");
    });

    it('should handle multiple items with similar names', () => {
      player.inventory.items.push(
        { id: 'sword-2', name: 'Steel Sword', description: 'A steel sword.', takeable: true }
      );

      // Should drop the first matching item
      const result = handler.execute('sword');

      expect(result.success).toBe(true);
      expect(room.items[0].name).toBe('Iron Sword');
    });
  });
});