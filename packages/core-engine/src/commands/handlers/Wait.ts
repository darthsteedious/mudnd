/**
 * Wait Handler - Passes a turn without taking action
 */

import type { CommandResult } from '@mudnd/shared';

export class WaitHandler {
  execute(): CommandResult {
    return {
      success: true,
      message: 'You wait...',
      stateChanges: [{ type: 'player:wait', payload: { turns: 1 } }]
    };
  }
}