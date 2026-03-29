import { describe, it, expect } from 'vitest';
import { createEvent, EventHandler } from './events';

describe('Event Types', () => {
  it('should create GameEvent with createEvent', () => {
    const event = createEvent('player:move', { direction: 'north' });
    expect(event.type).toBe('player:move');
    expect(event.payload.direction).toBe('north');
    expect(event.timestamp).toBeInstanceOf(Date);
    expect(event.id).toBeDefined();
  });

  it('should allow EventHandler to return void', () => {
    const handler: EventHandler<{ direction: string }> = (event) => {
      console.log(event.payload.direction);
    };
    expect(handler).toBeDefined();
  });
});