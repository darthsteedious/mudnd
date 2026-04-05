import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CombatSync, Combatant, CombatAction, CombatEventType, CombatEvent } from './CombatSync';

// Test fixtures
function createCombatant(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: overrides.id ?? 'player-1',
    name: overrides.name ?? 'Test Player',
    initiative: overrides.initiative ?? 10,
    isPlayer: overrides.isPlayer ?? true,
    dexterityModifier: overrides.dexterityModifier ?? 0
  };
}

function createCombatAction(overrides: Partial<CombatAction> = {}): CombatAction {
  return {
    type: overrides.type ?? 'attack',
    target: overrides.target,
    data: overrides.data
  };
}

describe('CombatSync', () => {
  let combatSync: CombatSync;
  let eventHandler: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    combatSync = new CombatSync();
    eventHandler = vi.fn();
  });

  afterEach(() => {
    combatSync.removeAllListeners();
    vi.clearAllMocks();
  });

  describe('startCombat', () => {
    it('should start combat with participants', () => {
      const participants = [
        createCombatant({ id: 'player-1', name: 'Fighter', initiative: 18 }),
        createCombatant({ id: 'player-2', name: 'Wizard', initiative: 12 }),
        createCombatant({ id: 'npc-1', name: 'Goblin', initiative: 8, isPlayer: false })
      ];

      combatSync.startCombat('encounter-1', participants);

      const state = combatSync.getCombatState('encounter-1');
      expect(state).toBeDefined();
      expect(state?.participants).toHaveLength(3);
      expect(state?.isActive).toBe(true);
    });

    it('should emit combat:start event', () => {
      const handler = vi.fn();
      combatSync.on('combat:start', handler);

      const participants = [createCombatant()];
      combatSync.startCombat('encounter-1', participants);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        participants: expect.arrayContaining([
          expect.objectContaining({ id: 'player-1' })
        ])
      }));
    });

    it('should sort participants by initiative descending', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 10 }),
        createCombatant({ id: 'p2', initiative: 20 }),
        createCombatant({ id: 'p3', initiative: 15 })
      ];

      combatSync.startCombat('encounter-1', participants);

      const state = combatSync.getCombatState('encounter-1');
      const order = state?.turnOrder;
      expect(order).toBeDefined();
      expect(order?.[0]).toBe('p2');
      expect(order?.[1]).toBe('p3');
      expect(order?.[2]).toBe('p1');
    });

    it('should set first participant as active turn', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];

      combatSync.startCombat('encounter-1', participants);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p1');
    });

    it('should initialize round to 1', () => {
      const participants = [createCombatant()];
      combatSync.startCombat('encounter-1', participants);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.round).toBe(1);
    });

    it('should throw if combat already exists for same encounter', () => {
      const participants = [createCombatant()];
      combatSync.startCombat('encounter-1', participants);

      expect(() => {
        combatSync.startCombat('encounter-1', participants);
      }).toThrow(/combat already exists/i);
    });
  });

  describe('endCombat', () => {
    it('should end combat and clear state', () => {
      const participants = [createCombatant()];
      combatSync.startCombat('encounter-1', participants);

      combatSync.endCombat('encounter-1');

      const state = combatSync.getCombatState('encounter-1');
      expect(state).toBeUndefined();
    });

    it('should emit combat:end event', () => {
      const handler = vi.fn();
      combatSync.on('combat:end', handler);

      const participants = [createCombatant()];
      combatSync.startCombat('encounter-1', participants);
      combatSync.endCombat('encounter-1');

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1'
      }));
    });

    it('should clear turn timer', () => {
      const participants = [createCombatant()];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 30000 });

      combatSync.endCombat('encounter-1');

      // Timer should be cleared - verify no error thrown
      expect(() => combatSync.endCombat('encounter-1')).not.toThrow();
    });

    it('should not throw when ending non-existent combat', () => {
      expect(() => combatSync.endCombat('non-existent')).not.toThrow();
    });
  });

  describe('submitAction', () => {
    it('should submit valid action from active player', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction({ type: 'attack', target: 'npc-1' });
      combatSync.submitAction('encounter-1', 'p1', action);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.pendingActions).toHaveLength(1);
      expect(state?.pendingActions[0]).toMatchObject({
        playerId: 'p1',
        action
      });
    });

    it('should emit combat:action event', () => {
      const handler = vi.fn();
      combatSync.on('combat:action', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction({ type: 'attack', target: 'goblin' });
      combatSync.submitAction('encounter-1', 'p1', action);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        playerId: 'p1',
        action
      }));
    });

    it('should reject action from wrong player', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction();
      expect(() => {
        combatSync.submitAction('encounter-1', 'p2', action);
      }).toThrow(/not your turn/i);
    });

    it('should reject action for non-existent combat', () => {
      const action = createCombatAction();
      expect(() => {
        combatSync.submitAction('non-existent', 'player-1', action);
      }).toThrow(/combat not found/i);
    });

    it('should reject action from non-participant', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction();
      expect(() => {
        combatSync.submitAction('encounter-1', 'not-in-combat', action);
      }).toThrow(/not a participant/i);
    });

    it('should advance turn after action submitted', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction();
      combatSync.submitAction('encounter-1', 'p1', action, { advanceTurn: true });

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p2');
    });

    it('should emit turn:start event when advancing to next turn', () => {
      const handler = vi.fn();
      combatSync.on('combat:turn', handler);

      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction();
      combatSync.submitAction('encounter-1', 'p1', action, { advanceTurn: true });

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        playerId: 'p2',
        round: 1
      }));
    });
  });

  describe('advanceTurn', () => {
    it('should advance to next player in initiative order', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 }),
        createCombatant({ id: 'p3', initiative: 5 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.advanceTurn('encounter-1');
      let state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p2');

      combatSync.advanceTurn('encounter-1');
      state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p3');
    });

    it('should wrap around to first player after last', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.advanceTurn('encounter-1');
      expect(combatSync.getCombatState('encounter-1')?.activeTurn).toBe('p2');

      combatSync.advanceTurn('encounter-1');
      expect(combatSync.getCombatState('encounter-1')?.activeTurn).toBe('p1');
    });

    it('should increment round when wrapping around', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.advanceTurn('encounter-1');
      combatSync.advanceTurn('encounter-1');

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.round).toBe(2);
      expect(state?.activeTurn).toBe('p1');
    });

    it('should emit turn:start event for next player', () => {
      const handler = vi.fn();
      combatSync.on('combat:turn', handler);

      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.advanceTurn('encounter-1');

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        playerId: 'p2',
        round: 1
      }));
    });

    it('should not advance when no participants', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);
      combatSync.endCombat('encounter-1');

      expect(() => combatSync.advanceTurn('encounter-1')).not.toThrow();
    });
  });

  describe('joinCombat', () => {
    it('should add combatant to ongoing combat', () => {
      const participants = [createCombatant({ id: 'p1', initiative: 15 })];
      combatSync.startCombat('encounter-1', participants);

      const newCombatant = createCombatant({ id: 'p2', initiative: 12 });
      combatSync.joinCombat('encounter-1', newCombatant);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.participants).toHaveLength(2);
      expect(state?.participants.find(p => p.id === 'p2')).toBeDefined();
    });

    it('should insert combatant in correct initiative order', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 20 }),
        createCombatant({ id: 'p2', initiative: 5 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const newCombatant = createCombatant({ id: 'p3', initiative: 10 });
      combatSync.joinCombat('encounter-1', newCombatant);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.turnOrder).toEqual(['p1', 'p3', 'p2']);
    });

    it('should emit combatant:join event', () => {
      const handler = vi.fn();
      combatSync.on('combatant:join', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      const newCombatant = createCombatant({ id: 'p2' });
      combatSync.joinCombat('encounter-1', newCombatant);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        combatant: newCombatant
      }));
    });

    it('should reject joining non-existent combat', () => {
      expect(() => {
        combatSync.joinCombat('non-existent', createCombatant());
      }).toThrow(/combat not found/i);
    });

    it('should reject duplicate participant id', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      expect(() => {
        combatSync.joinCombat('encounter-1', createCombatant({ id: 'p1' }));
      }).toThrow(/already in combat/i);
    });

    it('should not change active turn when joining', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.advanceTurn('encounter-1'); // p2's turn

      const newCombatant = createCombatant({ id: 'p3', initiative: 20 });
      combatSync.joinCombat('encounter-1', newCombatant);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p2'); // Should still be p2
    });
  });

  describe('leaveCombat', () => {
    it('should remove combatant from combat', () => {
      const participants = [
        createCombatant({ id: 'p1' }),
        createCombatant({ id: 'p2' })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.leaveCombat('encounter-1', 'p1');

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.participants).toHaveLength(1);
      expect(state?.participants.find(p => p.id === 'p1')).toBeUndefined();
    });

    it('should emit combatant:leave event', () => {
      const handler = vi.fn();
      combatSync.on('combatant:leave', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      combatSync.leaveCombat('encounter-1', 'p1');

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        playerId: 'p1'
      }));
    });

    it('should skip turn if active player leaves', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.leaveCombat('encounter-1', 'p1');

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p2');
    });

    it('should maintain current turn if inactive player leaves', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 }),
        createCombatant({ id: 'p3', initiative: 5 })
      ];
      combatSync.startCombat('encounter-1', participants);

      combatSync.leaveCombat('encounter-1', 'p2');

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p1');
      expect(state?.turnOrder).toEqual(['p1', 'p3']);
    });

    it('should end combat when last participant leaves', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      combatSync.leaveCombat('encounter-1', 'p1');

      const state = combatSync.getCombatState('encounter-1');
      expect(state).toBeUndefined();
    });

    it('should not throw when leaving non-existent combat', () => {
      expect(() => combatSync.leaveCombat('non-existent', 'p1')).not.toThrow();
    });

    it('should not throw when non-participant leaves', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      expect(() => combatSync.leaveCombat('encounter-1', 'not-in-combat')).not.toThrow();
    });
  });

  describe('turn timer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should start turn timer when combat starts', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 30000 });

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.turnTimerStarted).toBe(true);
    });

    it('should auto-skip turn when timer expires', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 30000 });

      vi.advanceTimersByTime(30000);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p2');
    });

    it('should emit turn:timeout event when timer expires', () => {
      const handler = vi.fn();
      combatSync.on('turn:timeout', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 30000 });

      vi.advanceTimersByTime(30000);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        playerId: 'p1'
      }));
    });

    it('should clear previous timer when advancing turn', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 30000 });

      // Advance turn manually before timer expires
      combatSync.advanceTurn('encounter-1');

      // Let original timer expire (should not affect anything now)
      vi.advanceTimersByTime(30000);

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.activeTurn).toBe('p2'); // Should not have skipped to nowhere
    });

    it('should clear timer when combat ends', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 30000 });

      combatSync.endCombat('encounter-1');

      // Timer should be cleared - let time pass
      vi.advanceTimersByTime(30000);

      // No error should occur
    });

    it('should allow disabling turn timer', () => {
      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants, { turnTimeoutMs: 0 });

      const state = combatSync.getCombatState('encounter-1');
      expect(state?.turnTimerStarted).toBeFalsy();
    });
  });

  describe('broadcast actions', () => {
    it('should broadcast action to all participants', () => {
      const handler = vi.fn();
      combatSync.on('combat:action', handler);

      const participants = [
        createCombatant({ id: 'p1' }),
        createCombatant({ id: 'p2' }),
        createCombatant({ id: 'p3' })
      ];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction({ type: 'attack', target: 'goblin' });
      combatSync.submitAction('encounter-1', 'p1', action);

      // Event should be emitted once for all participants
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        encounterId: 'encounter-1',
        playerId: 'p1',
        action,
        broadcast: true
      }));
    });

    it('should include roll results in action broadcast', () => {
      const handler = vi.fn();
      combatSync.on('combat:action', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction({
        type: 'attack',
        target: 'goblin',
        data: { roll: { result: 18, modifier: 5, total: 23 } }
      });
      combatSync.submitAction('encounter-1', 'p1', action);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        action: expect.objectContaining({
          data: expect.objectContaining({
            roll: expect.objectContaining({
              total: 23
            })
          })
        })
      }));
    });

    it('should broadcast damage/healing updates', () => {
      const handler = vi.fn();
      combatSync.on('combat:action', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction({
        type: 'attack',
        target: 'goblin',
        data: { damage: 12, targetHP: 8 }
      });
      combatSync.submitAction('encounter-1', 'p1', action);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        action: expect.objectContaining({
          data: expect.objectContaining({
            damage: 12,
            targetHP: 8
          })
        })
      }));
    });

    it('should broadcast condition changes', () => {
      const handler = vi.fn();
      combatSync.on('combat:action', handler);

      const participants = [createCombatant({ id: 'p1' })];
      combatSync.startCombat('encounter-1', participants);

      const action = createCombatAction({
        type: 'cast',
        target: 'goblin',
        data: { condition: 'poisoned', applied: true, duration: 3 }
      });
      combatSync.submitAction('encounter-1', 'p1', action);

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        action: expect.objectContaining({
          data: expect.objectContaining({
            condition: 'poisoned',
            applied: true
          })
        })
      }));
    });
  });

  describe('getActiveCombatant', () => {
    it('should return the combatant whose turn it is', () => {
      const participants = [
        createCombatant({ id: 'p1', name: 'Fighter', initiative: 15 }),
        createCombatant({ id: 'p2', name: 'Wizard', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const active = combatSync.getActiveCombatant('encounter-1');
      expect(active).toBeDefined();
      expect(active?.id).toBe('p1');
      expect(active?.name).toBe('Fighter');
    });

    it('should return undefined when no active combat', () => {
      const active = combatSync.getActiveCombatant('non-existent');
      expect(active).toBeUndefined();
    });
  });

  describe('isPlayerTurn', () => {
    it('should return true when it is the player turn', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      expect(combatSync.isPlayerTurn('encounter-1', 'p1')).toBe(true);
      expect(combatSync.isPlayerTurn('encounter-1', 'p2')).toBe(false);
    });

    it('should return false when combat does not exist', () => {
      expect(combatSync.isPlayerTurn('non-existent', 'p1')).toBe(false);
    });
  });

  describe('getCombatState', () => {
    it('should return full combat state', () => {
      const participants = [
        createCombatant({ id: 'p1', initiative: 15 }),
        createCombatant({ id: 'p2', initiative: 10 })
      ];
      combatSync.startCombat('encounter-1', participants);

      const state = combatSync.getCombatState('encounter-1');

      expect(state).toMatchObject({
        encounterId: 'encounter-1',
        isActive: true,
        round: 1,
        participants: expect.arrayContaining([
          expect.objectContaining({ id: 'p1' }),
          expect.objectContaining({ id: 'p2' })
        ]),
        turnOrder: ['p1', 'p2'],
        activeTurn: 'p1'
      });
    });

    it('should return undefined for non-existent combat', () => {
      const state = combatSync.getCombatState('non-existent');
      expect(state).toBeUndefined();
    });
  });

  describe('multiple combats', () => {
    it('should manage multiple concurrent combats independently', () => {
      const participants1 = [
        createCombatant({ id: 'a1', initiative: 15 }),
        createCombatant({ id: 'a2', initiative: 10 })
      ];
      const participants2 = [
        createCombatant({ id: 'b1', initiative: 20 }),
        createCombatant({ id: 'b2', initiative: 5 })
      ];

      combatSync.startCombat('combat-1', participants1);
      combatSync.startCombat('combat-2', participants2);

      // Advance turn in combat-1
      combatSync.advanceTurn('combat-1');

      const state1 = combatSync.getCombatState('combat-1');
      const state2 = combatSync.getCombatState('combat-2');

      expect(state1?.activeTurn).toBe('a2');
      expect(state2?.activeTurn).toBe('b1'); // Should not be affected
    });

    it('should end one combat without affecting others', () => {
      const participants1 = [createCombatant({ id: 'a1' })];
      const participants2 = [createCombatant({ id: 'b1' })];

      combatSync.startCombat('combat-1', participants1);
      combatSync.startCombat('combat-2', participants2);

      combatSync.endCombat('combat-1');

      expect(combatSync.getCombatState('combat-1')).toBeUndefined();
      expect(combatSync.getCombatState('combat-2')).toBeDefined();
    });
  });
});