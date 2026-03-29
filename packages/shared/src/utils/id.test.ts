import { describe, it, expect } from 'vitest';
import { generateId, generateRoomId, generatePlayerId } from './id';

describe('ID Utilities', () => {
  it('should generate unique IDs', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });

  it('should generate room IDs with prefix', () => {
    const roomId = generateRoomId();
    expect(roomId).toMatch(/^room-/);
  });

  it('should generate player IDs with prefix', () => {
    const playerId = generatePlayerId();
    expect(playerId).toMatch(/^player-/);
  });
});