import { describe, it, expect } from 'vitest';
import { WebSession } from './WebSession';
import { Game, World, Room, Player } from '@mudnd/core-engine';

describe('WebSession', () => {
  it('should create session with game', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const game = new Game(world, player);

    const session = new WebSession('session-1', game);

    expect(session.id).toBe('session-1');
    expect(session.game).toBe(game);
  });

  it('should handle command and return result', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: 'A cozy place' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const game = new Game(world, player);

    const session = new WebSession('session-1', game);
    const result = session.handleCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Tavern');
  });

  it('should track connected state', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const game = new Game(world, player);

    const session = new WebSession('session-1', game);

    expect(session.connected).toBe(true);

    session.disconnect();

    expect(session.connected).toBe(false);
  });
});