/**
 * Take Handler - Picks up items from the room
 */

import type { CommandResult } from '@mudnd/shared';
import type { World } from '../../world/World';
import type { Player } from '../../player/Player';

export class TakeHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  /**
   * Execute the take command
   * @param itemName - Name or partial name of the item to take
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

    // Find item in room (fuzzy match)
    const item = this.findItemInRoom(room, itemName);

    if (!item) {
      return {
        success: false,
        message: `You don't see any ${itemName} here.`,
        stateChanges: []
      };
    }

    // Check if item is takeable
    if (item.takeable === false) {
      return {
        success: false,
        message: `You can't take the ${item.name}.`,
        stateChanges: []
      };
    }

    // Check inventory capacity
    if (this.player.inventory.items.length >= this.player.inventory.capacity) {
      return {
        success: false,
        message: 'Your inventory is full.',
        stateChanges: []
      };
    }

    // Remove from room and add to inventory
    const removedItem = room.removeItem(item.id);

    if (!removedItem) {
      return {
        success: false,
        message: `Failed to pick up ${item.name}.`,
        stateChanges: []
      };
    }

    this.player.inventory.items.push(removedItem);

    return {
      success: true,
      message: `You pick up the ${item.name}.`,
      stateChanges: [
        { type: 'item:taken', payload: { itemId: item.id, itemName: item.name, roomId: currentRoomId } }
      ]
    };
  }

  /**
   * Find an item in the room by name (fuzzy match)
   */
  private findItemInRoom(room: any, itemName: string): any | null {
    const searchName = itemName.toLowerCase().trim();

    // Exact match first
    let found = room.items.find((i: any) => i.name.toLowerCase() === searchName);
    if (found) return found;

    // Partial match (item name contains search term)
    found = room.items.find((i: any) =>
      i.name.toLowerCase().includes(searchName) ||
      searchName.includes(i.name.toLowerCase())
    );
    if (found) return found;

    // Word match (any word in item name)
    const searchWords = searchName.split(/\s+/);
    for (const word of searchWords) {
      found = room.items.find((i: any) =>
        i.name.toLowerCase().split(/\s+/).includes(word)
      );
      if (found) return found;
    }

    return null;
  }
}