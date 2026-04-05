import { describe, it, expect, beforeEach } from 'vitest';
import { AttackHandler } from './Attack';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('AttackHandler', () => {
  let world: World;
  let player: Player;
  let handler: AttackHandler;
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

    handler = new AttackHandler(world, player);
  });

  describe('execute', () => {
    it('should attack a hostile NPC in the room', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Goblin Guard',
        description: 'A mean-looking goblin.',
        hostile: true,
      });

      const result = handler.execute('Goblin Guard');

      expect(result.success).toBe(true);
      expect(result.message).toContain('combat');
      expect(result.message).toContain('Goblin Guard');
      expect(result.stateChanges).toContainEqual(
        expect.objectContaining({ type: 'combat:initiated' })
      );
    });

    it('should attack an NPC without hostility flag', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Wolf',
        description: 'A wild wolf.',
      });

      const result = handler.execute('Wolf');

      expect(result.success).toBe(true);
      expect(result.message).toContain('attack');
    });

    it('should find NPC with partial name match', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Ancient Red Dragon',
        description: 'A massive dragon.',
        hostile: true,
      });

      const result = handler.execute('dragon');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Dragon');
    });

    it('should find NPC with case-insensitive match', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Orc Warrior',
        description: 'A fierce orc.',
        hostile: true,
      });

      const result = handler.execute('ORC');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Orc Warrior');
    });

    it('should fail if NPC is explicitly non-hostile', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Friendly Merchant',
        description: 'A kind merchant.',
        hostile: false,
      });

      const result = handler.execute('merchant');

      expect(result.success).toBe(false);
      expect(result.message).toContain('not hostile');
    });

    it('should fail if NPC not found', () => {
      const result = handler.execute('nonexistent');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't see any");
    });

    it('should fail if player has no room', () => {
      player.currentRoomId = null;

      const result = handler.execute('anything');

      expect(result.success).toBe(false);
      expect(result.message).toContain('nowhere');
    });

    it('should fail if room does not exist', () => {
      player.currentRoomId = 'nonexistent-room';

      const result = handler.execute('anything');

      expect(result.success).toBe(false);
      expect(result.message).toContain('does not exist');
    });
  });
});