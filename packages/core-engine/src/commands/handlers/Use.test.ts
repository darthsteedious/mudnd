import { describe, it, expect, beforeEach } from 'vitest';
import { UseHandler } from './Use';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('UseHandler', () => {
  let world: World;
  let player: Player;
  let handler: UseHandler;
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

    handler = new UseHandler(world, player);
  });

  describe('execute', () => {
    it('should use a healing potion', () => {
      player.addItemToInventory({
        id: 'potion-1',
        name: 'Health Potion',
        description: 'A red healing potion.',
        takeable: true,
      });

      const result = handler.execute('Health Potion');

      expect(result.success).toBe(true);
      expect(result.message).toContain('drink');
      expect(result.message).toContain('Health Potion');
      expect(player.inventory.items).toHaveLength(0); // Consumed
      expect(result.stateChanges).toContainEqual(
        expect.objectContaining({ type: 'item:used' })
      );
    });

    it('should find potion with partial name match', () => {
      player.addItemToInventory({
        id: 'potion-1',
        name: 'Greater Healing Potion',
        description: 'A powerful healing potion.',
        takeable: true,
      });

      const result = handler.execute('potion');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Greater Healing Potion');
    });

    it('should find potion with case-insensitive match', () => {
      player.addItemToInventory({
        id: 'potion-1',
        name: 'Health Potion',
        description: 'A healing potion.',
        takeable: true,
      });

      const result = handler.execute('HEALTH POTION');

      expect(result.success).toBe(true);
    });

    it('should use an elixir', () => {
      player.addItemToInventory({
        id: 'elixir-1',
        name: 'Elixir of Strength',
        description: 'Grants temporary strength.',
        takeable: true,
      });

      const result = handler.execute('elixir');

      expect(result.success).toBe(true);
      expect(result.message).toContain('drink');
    });

    it('should require target for keys', () => {
      player.addItemToInventory({
        id: 'key-1',
        name: 'Rusty Key',
        description: 'An old key.',
        takeable: true,
      });

      const result = handler.execute('key');

      expect(result.success).toBe(false);
      expect(result.message).toContain('specify what');
    });

    it('should use key on target', () => {
      player.addItemToInventory({
        id: 'key-1',
        name: 'Rusty Key',
        description: 'An old key.',
        takeable: true,
      });

      const result = handler.execute('Rusty Key', 'door');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Rusty Key');
      expect(result.message).toContain('door');
    });

    it('should use quest item', () => {
      player.addItemToInventory({
        id: 'quest-1',
        name: 'Ancient Artifact',
        description: 'A mysterious artifact.',
        takeable: true,
      });

      const result = handler.execute('artifact');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Ancient Artifact');
      expect(result.stateChanges).toContainEqual(
        expect.objectContaining({ type: 'quest:item-used' })
      );
    });

    it('should fail if item not in inventory', () => {
      const result = handler.execute('nonexistent');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't have");
    });

    it('should fail if item cannot be used', () => {
      player.addItemToInventory({
        id: 'item-1',
        name: 'Strange Rock',
        description: 'Just a rock.',
        takeable: true,
      });

      const result = handler.execute('rock');

      expect(result.success).toBe(false);
      expect(result.message).toContain("can't figure out");
    });

    it('should fail if player has no room', () => {
      player.currentRoomId = null;

      const result = handler.execute('anything');

      expect(result.success).toBe(false);
      expect(result.message).toContain('nowhere');
    });
  });
});