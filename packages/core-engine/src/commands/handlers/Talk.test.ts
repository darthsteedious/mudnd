import { describe, it, expect, beforeEach } from 'vitest';
import { TalkHandler } from './Talk';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('TalkHandler', () => {
  let world: World;
  let player: Player;
  let handler: TalkHandler;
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

    handler = new TalkHandler(world, player);
  });

  describe('execute', () => {
    it('should talk to an NPC in the room', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Village Elder',
        description: 'An old wise man.',
        dialogue: ['Welcome, traveler!', 'The forest is dangerous these days.', 'Beware of wolves.'],
      });

      const result = handler.execute('Village Elder');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Village Elder');
      expect(result.message).toContain('Welcome, traveler');
      expect(result.stateChanges).toContainEqual(
        expect.objectContaining({ type: 'npc:talked' })
      );
    });

    it('should find NPC with partial name match', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Elder Thorne',
        description: 'An old wise man.',
        dialogue: ['Greetings.'],
      });

      const result = handler.execute('elder');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Elder Thorne');
    });

    it('should show available topics when NPC has multiple dialogue lines', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Merchant',
        description: 'A traveling merchant.',
        dialogue: ['Hello!', 'I have wares for sale.', 'Looking for something specific?', 'Safe travels!'],
      });

      const result = handler.execute('Merchant');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Hello!');
      expect(result.message).toContain('Topics:');
    });

    it('should discuss specific topic with NPC', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Blacksmith',
        description: 'A burly blacksmith.',
        dialogue: ['Need something forged?', 'My hammer is ready.', 'What can I help you with?'],
      });

      const result = handler.execute('Blacksmith', 'hammer');

      expect(result.success).toBe(true);
      expect(result.message).toContain('Blacksmith');
    });

    it('should fail if NPC is hostile', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Angry Goblin',
        description: 'A mean goblin.',
        dialogue: ['Get out of here!'],
        hostile: true,
      });

      const result = handler.execute('goblin');

      expect(result.success).toBe(false);
      expect(result.message).toContain('hostile');
    });

    it('should fail if NPC has no dialogue', () => {
      room.addNPC({
        id: 'npc-1',
        name: 'Silent Monk',
        description: 'A monk who has taken a vow of silence.',
        dialogue: [],
      });

      const result = handler.execute('monk');

      expect(result.success).toBe(true);
      expect(result.message).toContain('nothing to say');
    });

    it('should fail if NPC not found', () => {
      const result = handler.execute('nonexistent');

      expect(result.success).toBe(false);
      expect(result.message).toContain("don't see any");
    });

    it('should fail if player has no room', () => {
      player.currentRoomId = null;

      const result = handler.execute('anyone');

      expect(result.success).toBe(false);
      expect(result.message).toContain('nowhere');
    });

    it('should fail if room does not exist', () => {
      player.currentRoomId = 'nonexistent-room';

      const result = handler.execute('anyone');

      expect(result.success).toBe(false);
      expect(result.message).toContain('does not exist');
    });
  });
});