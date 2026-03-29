import { describe, it, expect } from 'vitest';
import { Player } from './Player';
import type { Item } from '@mudnd/shared';

describe('Player', () => {
  it('should create a player with default values', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });

    expect(player.id).toBe('player-1');
    expect(player.name).toBe('Aragorn');
    expect(player.currentRoomId).toBeNull();
    expect(player.inventory.items).toEqual([]);
    expect(player.inventory.capacity).toBe(100);
  });

  it('should set current room', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });

    player.setCurrentRoom('room-1');

    expect(player.currentRoomId).toBe('room-1');
  });

  it('should add item to inventory', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const item: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };

    player.addItemToInventory(item);

    expect(player.inventory.items).toHaveLength(1);
    expect(player.inventory.items[0]).toEqual(item);
  });

  it('should remove item from inventory', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const item: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };
    player.addItemToInventory(item);

    const removed = player.removeItemFromInventory('item-1');

    expect(removed).toEqual(item);
    expect(player.inventory.items).toHaveLength(0);
  });

  it('should check inventory for item', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const item: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };
    player.addItemToInventory(item);

    expect(player.hasItem('item-1')).toBe(true);
    expect(player.hasItem('item-2')).toBe(false);
  });

  it('should check inventory capacity', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn', inventoryCapacity: 10 });
    const item: Item = { id: 'item-1', name: 'Sword', description: '', takeable: true, weight: 15 };

    const canAdd = player.canAddItem(item);

    expect(canAdd).toBe(false);
  });
});