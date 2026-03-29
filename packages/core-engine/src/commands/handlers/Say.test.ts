import { describe, it, expect } from 'vitest';
import { SayHandler } from './Say';
import { Player } from '../../player/Player';

describe('SayHandler', () => {
  it('should format player speech', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const handler = new SayHandler(player);

    const result = handler.execute('Hello everyone!');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Aragorn says');
    expect(result.message).toContain('Hello everyone!');
  });

  it('should handle empty message', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const handler = new SayHandler(player);

    const result = handler.execute('');

    expect(result.success).toBe(false);
    expect(result.message).toContain('say something');
  });
});