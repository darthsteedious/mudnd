/**
 * Action Executor for AI Player Agent
 *
 * Converts high-level agent actions to game commands
 * and executes them via the Game interface.
 */

import type { Game } from '@mudnd/core-engine';
import type { CommandResult } from '@mudnd/shared';
import type { AgentAction, AgentActionResult, StateChange } from './ActionTypes';

/**
 * Options for action executor
 */
export interface ActionExecutorOptions {
  /** Maximum retries for failed actions */
  maxRetries?: number;
  /** Delay between retries (ms) */
  retryDelay?: number;
  /** Whether to log actions */
  verbose?: boolean;
}

/**
 * ActionExecutor - Executes agent actions as game commands
 *
 * @example
 * ```typescript
 * const executor = new ActionExecutor(game);
 *
 * // Execute a move action
 * const result = await executor.execute({ type: 'move', direction: 'north' });
 * console.log(result.success, result.message);
 *
 * // Execute with retry
 * const result = await executor.executeWithRetry(
 *   { type: 'take', item: 'sword' },
 *   3
 * );
 * ```
 */
export class ActionExecutor {
  private game: Game;
  private options: ActionExecutorOptions;
  private actionLog: AgentActionResult[] = [];

  constructor(game: Game, options?: ActionExecutorOptions) {
    this.game = game;
    this.options = {
      maxRetries: 3,
      retryDelay: 100,
      verbose: false,
      ...options,
    };
  }

  /**
   * Execute an agent action
   */
  async execute(action: AgentAction): Promise<AgentActionResult> {
    const startTime = Date.now();
    const command = this.actionToCommand(action);

    try {
      const result = this.game.processCommand(command);

      const actionResult: AgentActionResult = {
        success: result.success,
        message: result.message,
        action,
        command,
        stateChanges: result.stateChanges || [],
        error: result.error,
        duration: Date.now() - startTime,
      };

      this.actionLog.push(actionResult);
      return actionResult;
    } catch (error) {
      const actionResult: AgentActionResult = {
        success: false,
        message: '',
        action,
        command,
        stateChanges: [],
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime,
      };

      this.actionLog.push(actionResult);
      return actionResult;
    }
  }

  /**
   * Execute with retry logic
   */
  async executeWithRetry(
    action: AgentAction,
    maxRetries?: number
  ): Promise<AgentActionResult> {
    const retries = maxRetries ?? this.options.maxRetries ?? 3;
    let lastResult: AgentActionResult | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      lastResult = await this.execute(action);

      if (lastResult.success) {
        return lastResult;
      }

      // Don't retry on last attempt
      if (attempt < retries && this.options.retryDelay) {
        await this.sleep(this.options.retryDelay);
      }
    }

    return lastResult!;
  }

  /**
   * Convert agent action to game command string
   */
  actionToCommand(action: AgentAction): string {
    switch (action.type) {
      case 'move':
        return action.direction; // Direction shortcuts work as commands

      case 'look':
        return action.target ? `look ${action.target}` : 'look';

      case 'take':
        return `take ${action.item}`;

      case 'drop':
        return `drop ${action.item}`;

      case 'talk':
        return action.topic
          ? `talk ${action.npc} ${action.topic}`
          : `talk ${action.npc}`;

      case 'attack':
        return `attack ${action.target}`;

      case 'use':
        return action.target
          ? `use ${action.item} ${action.target}`
          : `use ${action.item}`;

      case 'wait':
        return 'wait';

      case 'examine':
        return `examine ${action.target}`;

      case 'inventory':
        return 'inventory';

      case 'help':
        return 'help';

      case 'say':
        return `say ${action.message}`;

      default:
        throw new Error(`Unknown action type: ${(action as AgentAction).type}`);
    }
  }

  /**
   * Get available actions for current game state
   */
  getAvailableActions(): AgentAction[] {
    const actions: AgentAction[] = [];

    // Always can look and check inventory
    actions.push({ type: 'look' });
    actions.push({ type: 'inventory' });
    actions.push({ type: 'help' });

    // Get player's current room
    const roomId = this.game.player.currentRoomId;
    if (!roomId) return actions;

    const room = this.game.world.getRoom(roomId);
    if (!room) return actions;

    // Available exits
    for (const exit of room.exits) {
      actions.push({ type: 'move', direction: exit.direction });
    }

    // Available items to take
    for (const item of room.items) {
      actions.push({ type: 'take', item: item.name.toLowerCase() });
    }

    // Available NPCs to talk to
    for (const npc of room.npcs) {
      actions.push({ type: 'talk', npc: npc.name.toLowerCase() });
    }

    return actions;
  }

  /**
   * Get action history
   */
  getActionLog(): AgentActionResult[] {
    return [...this.actionLog];
  }

  /**
   * Clear action history
   */
  clearActionLog(): void {
    this.actionLog = [];
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default ActionExecutor;