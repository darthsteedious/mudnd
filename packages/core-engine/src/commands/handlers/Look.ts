import type { CommandResult } from '@mudnd/shared';
import { World } from '../../world/World';
import { Player } from '../../player/Player';

export class LookHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  execute(): CommandResult {
    const currentRoomId = this.player.currentRoomId;

    if (!currentRoomId) {
      return {
        success: false,
        message: 'You are nowhere. How did you get here?',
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

    const lines: string[] = [];

    // Room name and description
    lines.push(`**${room.name}**`);
    lines.push(room.description);
    lines.push('');

    // Exits
    if (room.exits.length > 0) {
      const exitList = room.exits.map(e => e.direction).join(', ');
      lines.push(`Exits: ${exitList}`);
    } else {
      lines.push('There are no obvious exits.');
    }

    // Items
    if (room.items.length > 0) {
      const itemList = room.items.map(i => i.name).join(', ');
      lines.push(`You see: ${itemList}`);
    }

    // NPCs
    if (room.npcs.length > 0) {
      const npcList = room.npcs.map(n => n.name).join(', ');
      lines.push(`NPCs: ${npcList}`);
    }

    return {
      success: true,
      message: lines.join('\n'),
      stateChanges: []
    };
  }
}