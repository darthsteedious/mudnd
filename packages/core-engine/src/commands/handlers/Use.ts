/**
 * Use Handler - Uses items from inventory
 */

import type { CommandResult, Item } from '@mudnd/shared';
import type { World } from '../../world/World';
import type { Player } from '../../player/Player';

export class UseHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  /**
   * Execute the use command
   * @param itemName - Name or partial name of the item to use
   * @param targetName - Optional target to use the item on
   */
  execute(itemName: string, targetName?: string): CommandResult {
    const currentRoomId = this.player.currentRoomId;

    if (!currentRoomId) {
      return {
        success: false,
        message: 'You are nowhere.',
        stateChanges: []
      };
    }

    // Find item in inventory
    const item = this.findItemInInventory(itemName);

    if (!item) {
      return {
        success: false,
        message: `You don't have any ${itemName}.`,
        stateChanges: []
      };
    }

    // Handle different item types
    // For now, we handle basic consumables (potions)
    // Future: keys for doors, quest items, equippable items

    if (this.isPotion(item)) {
      return this.usePotion(item);
    }

    if (this.isKey(item)) {
      return this.useKey(item, targetName);
    }

    if (this.isQuestItem(item)) {
      return this.useQuestItem(item, targetName);
    }

    // Default: item cannot be used
    return {
      success: false,
      message: `You can't figure out how to use ${item.name}.`,
      stateChanges: []
    };
  }

  /**
   * Find an item in player's inventory by name (fuzzy match)
   */
  private findItemInInventory(itemName: string): Item | null {
    const searchName = itemName.toLowerCase().trim();

    // Exact match
    let found = this.player.inventory.items.find(
      (i) => i.name.toLowerCase() === searchName
    );
    if (found) return found;

    // Partial match (item name contains search term)
    found = this.player.inventory.items.find(
      (i) => i.name.toLowerCase().includes(searchName)
    );
    if (found) return found;

    // Word match (any word in item name)
    const searchWords = searchName.split(/\s+/);
    for (const word of searchWords) {
      found = this.player.inventory.items.find(
        (i) => i.name.toLowerCase().split(/\s+/).includes(word)
      );
      if (found) return found;
    }

    return null;
  }

  /**
   * Check if item is a potion/consumable
   */
  private isPotion(item: Item): boolean {
    const name = item.name.toLowerCase();
    return name.includes('potion') ||
           name.includes('elixir') ||
           name.includes('tonic') ||
           item.id.includes('potion') ||
           item.id.includes('heal');
  }

  /**
   * Check if item is a key
   */
  private isKey(item: Item): boolean {
    const name = item.name.toLowerCase();
    return name.includes('key') || item.id.includes('key');
  }

  /**
   * Check if item is a quest item
   */
  private isQuestItem(item: Item): boolean {
    // Quest items might have specific IDs or properties
    // For now, check for quest-related naming
    const name = item.name.toLowerCase();
    return name.includes('quest') ||
           name.includes('artifact') ||
           name.includes('relic') ||
           item.id.includes('quest');
  }

  /**
   * Use a potion item
   */
  private usePotion(item: Item): CommandResult {
    // Remove from inventory (consumed)
    const index = this.player.inventory.items.findIndex(i => i.id === item.id);
    if (index === -1) {
      return {
        success: false,
        message: `You don't have ${item.name}.`,
        stateChanges: []
      };
    }

    this.player.inventory.items.splice(index, 1);

    // Determine effect based on item properties
    const effect = item.description?.toLowerCase().includes('heal') ? 'health restored' : 'effect applied';

    return {
      success: true,
      message: `You drink ${item.name}. You feel ${effect}.`,
      stateChanges: [
        { type: 'item:used', payload: { itemId: item.id, itemName: item.name, effect } }
      ]
    };
  }

  /**
   * Use a key item (on a target like a door)
   */
  private useKey(item: Item, targetName?: string): CommandResult {
    if (!targetName) {
      return {
        success: false,
        message: `You need to specify what to use ${item.name} on.`,
        stateChanges: []
      };
    }

    // Future: Check if target exists in room and can be unlocked
    // For now, return a placeholder message
    return {
      success: true,
      message: `You use ${item.name} on ${targetName}.`,
      stateChanges: [
        { type: 'item:used', payload: { itemId: item.id, itemName: item.name, target: targetName } }
      ]
    };
  }

  /**
   * Use a quest item
   */
  private useQuestItem(item: Item, targetName?: string): CommandResult {
    // Quest items typically trigger events when used at specific locations
    return {
      success: true,
      message: targetName
        ? `You use ${item.name} on ${targetName}.`
        : `You use ${item.name}.`,
      stateChanges: [
        { type: 'quest:item-used', payload: { itemId: item.id, itemName: item.name, target: targetName } }
      ]
    };
  }
}