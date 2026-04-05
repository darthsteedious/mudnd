import { describe, it, expect, beforeEach } from 'vitest';
import { ExamineHandler } from './Examine';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('ExamineHandler', () => {
  let world: World;
  let player: Player;
  let handler: ExamineHandler;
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
    player.addItemToInventory({ id: 'potion-1', name: 'Health Potion', description: 'A red healing potion.', takeable: true });

    handler = new ExamineHandler(world, player);
  });

  describe('execute', () => {
    it('should examine an item in inventory', () => {
      const result = handler.execute('Health Potion');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Health Potion');
      expect(result.message).toContain('red healing potion');
      expect(result.message).toContain('inventory');
    });

    it('should examine an item in the room', () => {
      room.addItem({
        id: 'sword-1',
        name: 'Rusty Sword',
        description: 'A rusty iron sword. It looks old.',
        takeable: true,
        weight: 5,
        value: 10,
      });

      const result = handler.execute('Rusty Sword');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Rusty Sword');
      expect(result.message).toContain('rusty iron sword');
      expect(result.message).toContain('Weight: 5 lbs');
      expect(result.message).toContain('Value: 10 gp');
      expect(result.message).toContain('room');
    });

    it('should examine an NPC in the room', () => {
      room.addNPC({
        id: 'goblin-1',
        name: 'Goblin Guard',
        description: 'A small green goblin with a rusty spear.',
        hostile: true,
      });

      const result = handler.execute('Goblin Guard');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Goblin Guard');
      expect(result.message).toContain('small green goblin');
      expect(result.message).toContain('hostile');
    });

    it('should prefer inventory items over room items', () => {
      // Add same item name to both inventory and room
      player.inventory.items.push({
        id: 'key-1',
        name: 'Iron Key',
        description: 'A key from your inventory.',
        takeable: true,
      });

      room.addItem({
        id: 'key-2',
        name: 'Iron Key',
        description: 'A key on the ground.',
        takeable: true,
      });

      const result = handler.execute('Iron Key');

      expect(result.success).toBe(true);
      expect(result.message).toContain('inventory');
    });

    it('should find items with partial name match', () => {
      room.addItem({
        id: 'sword-1',
        name: 'Enchanted Longsword of Fire',
        description: 'A powerful blade.',
        takeable: true,
      });

      const result = handler.execute('longsword');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Enchanted Longsword of Fire');
    });

    it('should find NPCs with partial name match', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Elder Thorne',
        description: 'An old wise man.',
      });

      const result = handler.execute('elder');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Elder Thorne');
    });

    it('should indicate non-takeable items', () => {
      room.addItem({
        id: 'statue-1',
        name: 'Stone Statue',
        description: 'A heavy stone statue.',
        takeable: false,
      });

      const result = handler.execute('statue');

      expect(result.success).toBe(true);
      expect(result.message).toContain('cannot be taken');
    });

    it('should suggest talking to NPCs with dialogue', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Shopkeeper',
        description: 'A friendly merchant.',
        dialogue: ['Hello!', 'What would you like to buy?'],
      });

      const result = handler.execute('shopkeeper');

      expect(result.success).toBe(true);
      expect(result.message).toContain('talk');
    });

    it('should fail if target not found', () => {
      const result = handler.execute('nonexistent');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't see any");
    });

    it('should fail if player has no room', () => {
      player.currentRoomId = null;

      const result = handler.execute('anything');

      expect(result.success).toBe(false);
    });
  });
});