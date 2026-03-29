import { describe, it, expect } from 'vitest';
import { Game } from './Game';
import { World } from '../world/World';
import { Room } from '../world/Room';
import { Player } from '../player/Player';

describe('Game', () => {
  it('should create a game with world and player', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: 'A cozy place' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });

    const game = new Game(world, player);

    expect(game.world).toBe(world);
    expect(game.player).toBe(player);
    expect(game.state).toBe('playing');
  });

  it('should process look command', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: 'A cozy place' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');

    const game = new Game(world, player);
    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Tavern');
  });

  it('should process move command', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const street = new Room({ id: 'room-2', name: 'Street', description: '' });
    const world = new World('world-1', 'Test World', [tavern, street]);
    world.connectRooms('room-1', 'north', 'room-2');

    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');

    const game = new Game(world, player);
    const result = game.processCommand('go north');

    expect(result.success).toBe(true);
    expect(player.currentRoomId).toBe('room-2');
  });

  it('should handle unknown commands', () => {
    const world = new World('world-1', 'Test World', []);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });

    const game = new Game(world, player);
    const result = game.processCommand('dance');

    expect(result.success).toBe(false);
    expect(result.message.toLowerCase()).toContain('unknown');
  });

  it('should track command history', () => {
    const world = new World('world-1', 'Test World', []);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });

    const game = new Game(world, player);
    game.processCommand('look');
    game.processCommand('help');

    expect(game.commandHistory).toHaveLength(2);
    expect(game.commandHistory[0]).toBe('look');
    expect(game.commandHistory[1]).toBe('help');
  });

  it('should pause and resume game state', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const game = new Game(world, player);

    expect(game.state).toBe('playing');

    game.pause();
    expect(game.state).toBe('menu');

    game.resume();
    expect(game.state).toBe('playing');
  });

  it('should set state to menu on quit command', () => {
    const world = new World('world-1', 'Test World', []);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const game = new Game(world, player);

    const result = game.processCommand('quit');

    expect(result.success).toBe(true);
    expect(result.message).toBe('Goodbye!');
    expect(game.state).toBe('menu');
  });

  it('should restart game with start method', () => {
    const world = new World('world-1', 'Test World', []);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const game = new Game(world, player);

    game.pause();
    expect(game.state).toBe('menu');

    game.start();
    expect(game.state).toBe('playing');
  });
});