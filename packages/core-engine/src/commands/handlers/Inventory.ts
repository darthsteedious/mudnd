import type { CommandResult } from '@mudnd/shared';
import { Player } from '../../player/Player';

export class InventoryHandler {
  constructor(private readonly player: Player) {}

  execute(): CommandResult {
    const items = this.player.inventory.items;

    if (items.length === 0) {
      return {
        success: true,
        message: 'Your inventory is empty.',
        stateChanges: []
      };
    }

    const lines: string[] = ['**Inventory:**', ''];

    for (const item of items) {
      lines.push(`- ${item.name}: ${item.description}`);
    }

    lines.push('');
    lines.push(`Capacity: ${this.player.inventory.capacity}`);

    return {
      success: true,
      message: lines.join('\n'),
      stateChanges: []
    };
  }
}