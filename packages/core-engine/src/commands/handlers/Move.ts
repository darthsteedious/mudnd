import type { CommandResult, StateChange } from '@mudnd/shared';
import { World } from '../../world/World';
import { Player } from '../../player/Player';

export class MoveHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  execute(direction: string): CommandResult {
    const currentRoomId = this.player.currentRoomId;

    if (!currentRoomId) {
      return {
        success: false,
        message: 'You are nowhere. You cannot move.',
        stateChanges: []
      };
    }

    const currentRoom = this.world.getRoom(currentRoomId);

    if (!currentRoom) {
      return {
        success: false,
        message: `Room ${currentRoomId} does not exist.`,
        stateChanges: []
      };
    }

    const exit = currentRoom.getExit(direction);

    if (!exit) {
      return {
        success: false,
        message: `You can't go ${direction}.`,
        stateChanges: []
      };
    }

    if (exit.locked) {
      return {
        success: false,
        message: `The way ${direction} is locked.`,
        stateChanges: []
      };
    }

    const targetRoom = this.world.getRoom(exit.targetRoomId);

    if (!targetRoom) {
      return {
        success: false,
        message: `The ${direction}ern passage leads nowhere.`,
        stateChanges: []
      };
    }

    // Update player location
    this.player.setCurrentRoom(targetRoom.id);

    const stateChanges: StateChange[] = [
      { type: 'player:moved', payload: { from: currentRoomId, to: targetRoom.id } }
    ];

    const lines: string[] = [];
    lines.push(`You go ${direction}.`);
    lines.push('');
    lines.push(`**${targetRoom.name}**`);
    lines.push(targetRoom.description);

    return {
      success: true,
      message: lines.join('\n'),
      stateChanges
    };
  }
}