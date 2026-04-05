/**
 * Examine Handler - Examines items and NPCs in detail
 */

import type { CommandResult } from '@mudnd/shared';
import type { World } from '../../world/World';
import type { Player } from '../../player/Player';

export class ExamineHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  /**
   * Execute the examine command
   * @param targetName - Name or partial name of the target to examine
   */
  execute(targetName: string): CommandResult {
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

    // Try to find target in this order:
    // 1. Items in inventory
    // 2. Items in room
    // 3. NPCs in room

    // Check inventory first
    const inventoryItem = this.findInInventory(targetName);
    if (inventoryItem) {
      return this.examineItem(inventoryItem, 'inventory');
    }

    // Check room items
    const roomItem = this.findInRoomItems(room, targetName);
    if (roomItem) {
      return this.examineItem(roomItem, 'room');
    }

    // Check room NPCs
    const npc = this.findNPC(room, targetName);
    if (npc) {
      return this.examineNPC(npc);
    }

    return {
      success: false,
      message: `You don't see any ${targetName} here.`,
      stateChanges: []
    };
  }

  /**
   * Find an item in player's inventory
   */
  private findInInventory(targetName: string): any | null {
    const searchName = targetName.toLowerCase().trim();

    // Exact match
    let found = this.player.inventory.items.find(
      (i) => i.name.toLowerCase() === searchName
    );
    if (found) return found;

    // Partial match
    found = this.player.inventory.items.find(
      (i) => i.name.toLowerCase().includes(searchName)
    );

    return found || null;
  }

  /**
   * Find an item in the room
   */
  private findInRoomItems(room: any, targetName: string): any | null {
    const searchName = targetName.toLowerCase().trim();

    // Exact match
    let found = room.items.find((i: any) => i.name.toLowerCase() === searchName);
    if (found) return found;

    // Partial match
    found = room.items.find((i: any) => i.name.toLowerCase().includes(searchName));

    return found || null;
  }

  /**
   * Find an NPC in the room
   */
  private findNPC(room: any, targetName: string): any | null {
    const searchName = targetName.toLowerCase().trim();

    // Exact match
    let found = room.npcs.find((n: any) => n.name.toLowerCase() === searchName);
    if (found) return found;

    // Partial match
    found = room.npcs.find((n: any) => n.name.toLowerCase().includes(searchName));

    return found || null;
  }

  /**
   * Examine an item and return detailed description
   */
  private examineItem(item: any, location: 'inventory' | 'room'): CommandResult {
    const lines: string[] = [];

    lines.push(`**${item.name}**`);
    lines.push('');

    // Description
    if (item.description) {
      lines.push(item.description);
      lines.push('');
    }

    // Properties
    if (item.takeable === false) {
      lines.push('This item cannot be taken.');
    }

    if (item.weight !== undefined) {
      lines.push(`Weight: ${item.weight} lbs`);
    }

    if (item.value !== undefined) {
      lines.push(`Value: ${item.value} gp`);
    }

    lines.push(`(From your ${location === 'inventory' ? 'inventory' : 'the room'})`);

    return {
      success: true,
      message: lines.join('\n'),
      stateChanges: []
    };
  }

  /**
   * Examine an NPC and return detailed description
   */
  private examineNPC(npc: any): CommandResult {
    const lines: string[] = [];

    lines.push(`**${npc.name}**`);
    lines.push('');

    // Description
    if (npc.description) {
      lines.push(npc.description);
      lines.push('');
    }

    // Hostility warning
    if (npc.hostile) {
      lines.push('*This creature appears hostile.*');
    }

    // Dialogue hint
    if (npc.dialogue && npc.dialogue.length > 0) {
      lines.push('You could try talking to them.');
    }

    return {
      success: true,
      message: lines.join('\n'),
      stateChanges: []
    };
  }
}