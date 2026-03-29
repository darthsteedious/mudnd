import { describe, it, expect } from 'vitest';
import { Session } from './Session';
import { Player } from './Player';

describe('Session', () => {
  it('should create a session with player', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const session = new Session(player);

    expect(session.player).toBe(player);
    expect(session.id).toBeDefined();
    expect(session.startedAt).toBeInstanceOf(Date);
  });

  it('should track command history', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const session = new Session(player);

    session.addCommand('look');
    session.addCommand('go north');

    expect(session.commandHistory).toHaveLength(2);
    expect(session.commandHistory[0]).toBe('look');
    expect(session.commandHistory[1]).toBe('go north');
  });

  it('should get last N commands', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const session = new Session(player);

    for (let i = 0; i < 10; i++) {
      session.addCommand(`command-${i}`);
    }

    const last5 = session.getLastCommands(5);

    expect(last5).toHaveLength(5);
    expect(last5[0]).toBe('command-5');
    expect(last5[4]).toBe('command-9');
  });
});