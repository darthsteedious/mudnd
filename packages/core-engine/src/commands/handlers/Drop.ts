/**
 * Drop Handler - Drops items from inventory to the room
 */

import type { CommandResult } from '@mudnd/shared';
import type { World } from '../../world/World';
import type { Player } from '../../player/Player';

export class DropHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  /**
   * Execute the drop command
   * @param itemName - Name or partial name of the item to drop
   */
  execute(itemName: string): CommandResult {
    const currentRoomId = this.player.currentRoomId;

    if (!currentRoomId) {
      return {
        success: false,
        message: 'You are nowhere.',
        stateChanges: []
      };
    }

    const room = this.world.getRoom(currentRoomId);

    if (!room) {
      return {
        success: false,
        message: `Room ${currentRoomId} does not exist.`,
        stateChanges: []
      };
    }

    // Find item in inventory (fuzzy match)
    const itemIndex = this.findItemInInventory(itemName);

    if (itemIndex === -1) {
      return {
        success: false,
        message: `You don't have any ${itemName}.`,
        stateChanges: []
      };
    }

    const item = this.player.inventory.items[itemIndex];

    // Remove from inventory
    this.player.inventory.items.splice(itemIndex, 1);

    // Add to room
    room.addItem(item);

    return {
      success: true,
      message: `You drop the ${item.name}.`,
      stateChanges: [
        { type: 'item:dropped', payload: { itemId: item.id, itemName: item.name, roomId: currentRoomId } }
      ]
    };
  }

  /**
   * Find an item in inventory by name (fuzzy match)
   * @returns Index of the item, or -1 if not found
   */
  private findItemInInventory(itemName: string): number {
    const searchName = itemName.toLowerCase().trim();

    // Exact match first
    let index = this.player.inventory.items.findIndex(
      (i) => i.name.toLowerCase() === searchName
    );
    if (index !== -1) return index;

    // Partial match (item name contains search term)
    index = this.player.inventory.items.findIndex(
      (i) => i.name.toLowerCase().includes(searchName) ||
             searchName.includes(i.name.toLowerCase())
    );
    if (index !== -1) return index;

    // Word match (any word in item name)
    const searchWords = searchName.split(/\s+/);
    for (const word of searchWords) {
      index = this.player.inventory.items.findIndex(
        (i) => i.name.toLowerCase().split(/\s+/).includes(word)
      );
      if (index !== -1) return index;
    }

    return -1;
  }
}