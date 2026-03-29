import { describe, it, expect } from 'vitest';
import { MoveHandler } from './Move';
import { World } from '../../world/World';
import { Room } from '../../world/Room';
import { Player } from '../../player/Player';

describe('MoveHandler', () => {
  it('should move player to adjacent room', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const street = new Room({ id: 'room-2', name: 'Street', description: '' });
    const world = new World('world-1', 'Test World', [tavern, street]);
    world.connectRooms('room-1', 'north', 'room-2');

    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');

    const handler = new MoveHandler(world, player);
    const result = handler.execute('north');

    expect(result.success).toBe(true);
    expect(player.currentRoomId).toBe('room-2');
    expect(result.message).toContain('Street');
  });

  it('should fail when no exit in direction', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const world = new World('world-1', 'Test World', [room]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');

    const handler = new MoveHandler(world, player);
    const result = handler.execute('north');

    expect(result.success).toBe(false);
    expect(result.message).toContain("can't go");
    expect(player.currentRoomId).toBe('room-1');
  });

  it('should fail when player has no room', () => {
    const world = new World('world-1', 'Test World', []);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });

    const handler = new MoveHandler(world, player);
    const result = handler.execute('north');

    expect(result.success).toBe(false);
  });
});