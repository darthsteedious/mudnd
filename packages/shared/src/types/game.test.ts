import { describe, it, expect } from 'vitest';
import type { Room, Exit, Item, Player, Command, CommandResult } from './game';

describe('Game Types', () => {
  it('should define Room type correctly', () => {
    const room: Room = {
      id: 'room-1',
      name: 'Tavern',
      description: 'A cozy tavern',
      exits: [],
      items: [],
      npcs: []
    };
    expect(room.id).toBe('room-1');
  });

  it('should define Exit type correctly', () => {
    const exit: Exit = {
      direction: 'north',
      targetRoomId: 'room-2',
      description: 'A door to the north'
    };
    expect(exit.direction).toBe('north');
  });

  it('should define CommandResult type correctly', () => {
    const result: CommandResult = {
      success: true,
      message: 'You look around.',
      stateChanges: []
    };
    expect(result.success).toBe(true);
  });
});