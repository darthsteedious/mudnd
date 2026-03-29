import { describe, it, expect } from 'vitest';
import { InventoryHandler } from './Inventory';
import { Player } from '../../player/Player';
import type { Item } from '@mudnd/shared';

describe('InventoryHandler', () => {
  it('should show empty inventory', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const handler = new InventoryHandler(player);

    const result = handler.execute();

    expect(result.success).toBe(true);
    expect(result.message).toContain('empty');
  });

  it('should list items in inventory', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const sword: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };
    const potion: Item = { id: 'item-2', name: 'Potion', description: 'A healing potion', takeable: true };
    player.addItemToInventory(sword);
    player.addItemToInventory(potion);

    const handler = new InventoryHandler(player);
    const result = handler.execute();

    expect(result.success).toBe(true);
    expect(result.message).toContain('Sword');
    expect(result.message).toContain('Potion');
  });

  it('should show item descriptions', () => {
    const player = new Player({ id: 'player-1', name: 'Aragorn' });
    const sword: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };
    player.addItemToInventory(sword);

    const handler = new InventoryHandler(player);
    const result = handler.execute();

    expect(result.message).toContain('A sharp blade');
  });
});