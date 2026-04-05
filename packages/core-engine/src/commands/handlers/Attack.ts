/**
 * Attack Handler - Initiates combat with NPCs
 */

import type { CommandResult } from '@mudnd/shared';
import type { World } from '../../world/World';
import type { Player } from '../../player/Player';

export class AttackHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  /**
   * Execute the attack command
   * @param targetName - Name or partial name of the target to attack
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

    // Find target NPC in room
    const target = this.findNPC(room, targetName);

    if (!target) {
      return {
        success: false,
        message: `You don't see any ${targetName} here to attack.`,
        stateChanges: []
      };
    }

    // Check if NPC is hostile (if defined)
    if (target.hostile === false) {
      return {
        success: false,
        message: `${target.name} is not hostile. You cannot attack them.`,
        stateChanges: []
      };
    }

    // Initiate combat
    // Note: Full combat system integration with dnd-engine would go here
    // For now, return a combat initiation message

    const targetName_str = target.name;
    const isAlreadyHostile = target.hostile === true;

    return {
      success: true,
      message: isAlreadyHostile
        ? `You engage ${targetName_str} in combat!`
        : `You attack ${targetName_str}! They may retaliate.`,
      stateChanges: [
        { type: 'combat:initiated', payload: { targetId: target.id, targetName: targetName_str, roomId: currentRoomId } }
      ]
    };
  }

  /**
   * Find an NPC in the room by name (fuzzy match)
   */
  private findNPC(room: any, npcName: string): any | null {
    const searchName = npcName.toLowerCase().trim();

    // Exact match
    let found = room.npcs.find((n: any) => n.name.toLowerCase() === searchName);
    if (found) return found;

    // Partial match (NPC name contains search term)
    found = room.npcs.find((n: any) => n.name.toLowerCase().includes(searchName));
    if (found) return found;

    // Word match (any word in NPC name)
    const searchWords = searchName.split(/\s+/);
    for (const word of searchWords) {
      found = room.npcs.find((n: any) =>
        n.name.toLowerCase().split(/\s+/).includes(word)
      );
      if (found) return found;
    }

    return null;
  }
}