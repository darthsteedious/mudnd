import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CLISession } from './CLISession';
import { Game, World, Room, Player } from '@mudnd/core-engine';

describe('CLISession', () => {
  it('should display welcome message on start', async () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: 'A cozy place' });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    player.setCurrentRoom('room-1');
    const game = new Game(world, player);

    const session = new CLISession(game);
    session.start();
    session.stop();

    // Check welcome message appears (should have multiple console.log calls)
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });
});