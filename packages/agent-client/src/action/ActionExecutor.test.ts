/**
 * Tests for ActionExecutor
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ActionExecutor } from './ActionExecutor';
import type { AgentAction } from './ActionTypes';

describe('ActionExecutor', () => {
  describe('actionToCommand', () => {
    let executor: ActionExecutor;

    beforeEach(() => {
      // Create a mock game
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => ({
            id: 'test-room',
            name: 'Test Room',
            description: 'A test room',
            exits: [],
            items: [],
            npcs: [],
          }),
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      executor = new ActionExecutor(mockGame);
    });

    it('should convert move action to direction command', () => {
      const action: AgentAction = { type: 'move', direction: 'north' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('north');
    });

    it('should convert look action without target', () => {
      const action: AgentAction = { type: 'look' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('look');
    });

    it('should convert look action with target', () => {
      const action: AgentAction = { type: 'look', target: 'sword' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('look sword');
    });

    it('should convert take action', () => {
      const action: AgentAction = { type: 'take', item: 'sword' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('take sword');
    });

    it('should convert drop action', () => {
      const action: AgentAction = { type: 'drop', item: 'sword' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('drop sword');
    });

    it('should convert talk action without topic', () => {
      const action: AgentAction = { type: 'talk', npc: 'guard' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('talk guard');
    });

    it('should convert talk action with topic', () => {
      const action: AgentAction = { type: 'talk', npc: 'guard', topic: 'quest' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('talk guard quest');
    });

    it('should convert attack action', () => {
      const action: AgentAction = { type: 'attack', target: 'goblin' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('attack goblin');
    });

    it('should convert use action without target', () => {
      const action: AgentAction = { type: 'use', item: 'potion' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('use potion');
    });

    it('should convert use action with target', () => {
      const action: AgentAction = { type: 'use', item: 'key', target: 'door' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('use key door');
    });

    it('should convert wait action', () => {
      const action: AgentAction = { type: 'wait' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('wait');
    });

    it('should convert examine action', () => {
      const action: AgentAction = { type: 'examine', target: 'sword' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('examine sword');
    });

    it('should convert inventory action', () => {
      const action: AgentAction = { type: 'inventory' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('inventory');
    });

    it('should convert help action', () => {
      const action: AgentAction = { type: 'help' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('help');
    });

    it('should convert say action', () => {
      const action: AgentAction = { type: 'say', message: 'hello there' };
      const command = executor.actionToCommand(action);
      expect(command).toBe('say hello there');
    });
  });

  describe('getAvailableActions', () => {
    it('should return basic actions when no room', () => {
      const mockGame = {
        player: {
          currentRoomId: null,
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => null,
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      const executor = new ActionExecutor(mockGame);
      const actions = executor.getAvailableActions();

      expect(actions).toContainEqual({ type: 'look' });
      expect(actions).toContainEqual({ type: 'inventory' });
      expect(actions).toContainEqual({ type: 'help' });
    });

    it('should include exits from room', () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => ({
            id: 'test-room',
            name: 'Test Room',
            description: 'A test room',
            exits: [
              { direction: 'north', targetRoomId: 'room-2' },
              { direction: 'south', targetRoomId: 'room-3' },
            ],
            items: [],
            npcs: [],
          }),
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      const executor = new ActionExecutor(mockGame);
      const actions = executor.getAvailableActions();

      const moveActions = actions.filter(a => a.type === 'move');
      expect(moveActions).toHaveLength(2);
    });

    it('should include items from room', () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => ({
            id: 'test-room',
            name: 'Test Room',
            description: 'A test room',
            exits: [],
            items: [
              { id: 'item-1', name: 'Sword', description: 'A sharp sword', takeable: true },
            ],
            npcs: [],
          }),
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      const executor = new ActionExecutor(mockGame);
      const actions = executor.getAvailableActions();

      expect(actions).toContainEqual({ type: 'take', item: 'sword' });
    });

    it('should include NPCs from room', () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => ({
            id: 'test-room',
            name: 'Test Room',
            description: 'A test room',
            exits: [],
            items: [],
            npcs: [
              { id: 'npc-1', name: 'Guard', description: 'A town guard' },
            ],
          }),
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      const executor = new ActionExecutor(mockGame);
      const actions = executor.getAvailableActions();

      expect(actions).toContainEqual({ type: 'talk', npc: 'guard' });
    });
  });

  describe('execute', () => {
    it('should execute action and return result', async () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => null,
        },
        processCommand: () => ({
          success: true,
          message: 'You look around.',
          stateChanges: [{ type: 'player:look' }],
        }),
      } as any;

      const executor = new ActionExecutor(mockGame);
      const result = await executor.execute({ type: 'look' });

      expect(result.success).toBe(true);
      expect(result.message).toBe('You look around.');
      expect(result.action).toEqual({ type: 'look' });
      expect(result.command).toBe('look');
      expect(result.duration).toBeGreaterThanOrEqual(0);
    });

    it('should handle execution errors', async () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => null,
        },
        processCommand: () => {
          throw new Error('Game error');
        },
      } as any;

      const executor = new ActionExecutor(mockGame);
      const result = await executor.execute({ type: 'look' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Game error');
    });
  });

  describe('action log', () => {
    it('should track actions in log', async () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => null,
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      const executor = new ActionExecutor(mockGame);

      await executor.execute({ type: 'look' });
      await executor.execute({ type: 'inventory' });

      const log = executor.getActionLog();
      expect(log).toHaveLength(2);
      expect(log[0].action).toEqual({ type: 'look' });
      expect(log[1].action).toEqual({ type: 'inventory' });
    });

    it('should clear action log', async () => {
      const mockGame = {
        player: {
          currentRoomId: 'test-room',
          inventory: { items: [], capacity: 10 },
        },
        world: {
          getRoom: () => null,
        },
        processCommand: () => ({ success: true, message: 'OK', stateChanges: [] }),
      } as any;

      const executor = new ActionExecutor(mockGame);

      await executor.execute({ type: 'look' });
      expect(executor.getActionLog()).toHaveLength(1);

      executor.clearActionLog();
      expect(executor.getActionLog()).toHaveLength(0);
    });
  });
});