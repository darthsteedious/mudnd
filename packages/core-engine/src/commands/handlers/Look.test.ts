import { describe, it, expect } from 'vitest';
import { LookHandler } from './Look';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('LookHandler', () => {
  it('should describe current room', () => {
    const room = new Room({
      id: 'room-1',
      name: 'The Rusty Sword Tavern',
      description: 'A warm tavern filled with the smell of ale.'
    });
    const world = new World('world-1', 'Test World', [room]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const handler = new LookHandler(world, player);

    const result = handler.execute();

    expect(result.success).toBe(true);
    expect(result.message).toContain('The Rusty Sword Tavern');
    expect(result.message).toContain('A warm tavern');
  });

  it('should list exits', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    room.addExit({ direction: 'north', targetRoomId: 'room-2' });
    room.addExit({ direction: 'east', targetRoomId: 'room-3' });
    const world = new World('world-1', 'Test World', [room]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const handler = new LookHandler(world, player);

    const result = handler.execute();

    expect(result.message).toContain('Exits: north, east');
  });

  it('should list items in room', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    room.addItem({ id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true });
    const world = new World('world-1', 'Test World', [room]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const handler = new LookHandler(world, player);

    const result = handler.execute();

    expect(result.message).toContain('You see: Sword');
  });

  it('should return error when player has no room', () => {
    const world = new World('world-1', 'Test World', []);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const handler = new LookHandler(world, player);

    const result = handler.execute();

    expect(result.success).toBe(false);
    expect(result.message).toContain('nowhere');
  });
});