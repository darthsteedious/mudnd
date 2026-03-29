import type { CommandResult } from '@mudnd/shared';
import { Player } from '../../player/Player';

export class SayHandler {
  constructor(private readonly player: Player) {}

  execute(message: string): CommandResult {
    if (!message || message.trim() === '') {
      return {
        success: false,
        message: 'You need to say something.',
        stateChanges: []
      };
    }

    return {
      success: true,
      message: `${this.player.name} says: "${message}"`,
      stateChanges: [
        { type: 'player:said', payload: { message } }
      ]
    };
  }
}