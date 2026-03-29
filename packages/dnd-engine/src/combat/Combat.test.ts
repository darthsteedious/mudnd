import { describe, it, expect } from 'vitest';
import { Combat, Combatant, CombatantState, CombatState } from './Combat';
import { Initiative } from './Initiative';
import { Conditions } from './Conditions';

// Mock combatant for testing
class TestCombatant implements Combatant {
  id: string;
  name: string;
  dexterityModifier: number;
  conditions: Conditions;

  constructor(id: string, name: string, dexMod: number = 0) {
    this.id = id;
    this.name = name;
    this.dexterityModifier = dexMod;
    this.conditions = new Conditions();
  }
}

describe('Combat', () => {
  describe('addCombatant', () => {
    it('should add a combatant to the encounter', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);

      expect(combat.getCombatant('1')).toBe(fighter);
    });

    it('should add combatant to initiative order', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);

      const state = combat.getState();
      expect(state.order).toHaveLength(1);
      expect(state.order[0].id).toBe('1');
      expect(state.order[0].initiative).toBe(15);
    });

    it('should support adding combatants mid-combat', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);
      combat.nextTurn();

      const rogue = new TestCombatant('2', 'Rogue', 3);
      combat.addCombatant(rogue, 18);

      expect(combat.getCombatant('2')).toBe(rogue);
    });
  });

  describe('removeCombatant', () => {
    it('should remove a combatant from the encounter', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);
      combat.removeCombatant('1');

      expect(combat.getCombatant('1')).toBeUndefined();
    });

    it('should remove combatant from initiative order', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);
      combat.removeCombatant('1');

      const state = combat.getState();
      expect(state.order).toHaveLength(0);
    });
  });

  describe('getCombatant', () => {
    it('should return undefined for non-existent combatant', () => {
      const combat = new Combat<TestCombatant>();

      expect(combat.getCombatant('non-existent')).toBeUndefined();
    });
  });

  describe('nextTurn', () => {
    it('should advance to next combatant in initiative order', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);

      // Current should be Rogue (higher initiative)
      expect(combat.getState().currentCombatantId).toBe('2');

      combat.nextTurn();
      expect(combat.getState().currentCombatantId).toBe('1');
    });

    it('should increment round after all combatants have acted', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);

      expect(combat.getState().round).toBe(1);
      combat.nextTurn();
      expect(combat.getState().round).toBe(2);
    });

    it('should return the next combatant', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);

      const next = combat.nextTurn();
      expect(next?.id).toBe('1');
    });

    it('should return undefined if no combatants', () => {
      const combat = new Combat<TestCombatant>();

      const result = combat.nextTurn();
      expect(result).toBeUndefined();
    });
  });

  describe('getCurrentCombatant', () => {
    it('should return undefined when no combatants', () => {
      const combat = new Combat<TestCombatant>();

      expect(combat.getCurrentCombatant()).toBeUndefined();
    });

    it('should return first combatant in initiative order', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);

      expect(combat.getCurrentCombatant()?.id).toBe('2'); // Rogue has higher initiative
    });
  });

  describe('getState', () => {
    it('should return current combat state', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);

      const state = combat.getState();

      expect(state.round).toBe(1);
      expect(state.currentCombatantId).toBe('2');
      expect(state.order).toHaveLength(2);
      expect(state.order[0].id).toBe('2'); // Rogue first (18 initiative)
      expect(state.order[1].id).toBe('1'); // Fighter second (10 initiative)
    });

    it('should include initiative values in state', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);

      const state = combat.getState();
      expect(state.order[0].initiative).toBe(15);
    });
  });

  describe('getOrder', () => {
    it('should return combatants in initiative order', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);
      const wizard = new TestCombatant('3', 'Wizard', -1);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);
      combat.addCombatant(wizard, 12);

      const order = combat.getOrder();

      expect(order[0].combatant.id).toBe('2'); // Rogue (18)
      expect(order[1].combatant.id).toBe('3'); // Wizard (12)
      expect(order[2].combatant.id).toBe('1'); // Fighter (10)
    });
  });

  describe('round tracking', () => {
    it('should start at round 1', () => {
      const combat = new Combat<TestCombatant>();

      expect(combat.getState().round).toBe(1);
    });

    it('should increment round after all combatants have gone', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);

      expect(combat.getState().round).toBe(1);

      combat.nextTurn(); // Fighter's turn
      combat.nextTurn(); // Back to Rogue

      expect(combat.getState().round).toBe(2);
    });
  });

  describe('conditions on combatants', () => {
    it('should track conditions on combatants', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);

      fighter.conditions.addCondition('blinded');

      expect(fighter.conditions.hasCondition('blinded')).toBe(true);
    });

    it('should have conditions available through getCombatant', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);
      fighter.conditions.addCondition('poisoned');

      const retrieved = combat.getCombatant('1');
      expect(retrieved?.conditions.hasCondition('poisoned')).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset combat to initial state', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);
      const rogue = new TestCombatant('2', 'Rogue', 3);

      combat.addCombatant(fighter, 10);
      combat.addCombatant(rogue, 18);

      combat.nextTurn();
      combat.nextTurn();

      expect(combat.getState().round).toBe(2);

      combat.reset();

      expect(combat.getState().round).toBe(1);
      expect(combat.getState().currentCombatantId).toBe('2'); // Rogue still has highest initiative
    });

    it('should not remove combatants on reset', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);
      combat.reset();

      expect(combat.getCombatant('1')).toBeDefined();
    });
  });

  describe('getRound', () => {
    it('should return current round number', () => {
      const combat = new Combat<TestCombatant>();
      const fighter = new TestCombatant('1', 'Fighter', 1);

      combat.addCombatant(fighter, 15);

      expect(combat.getRound()).toBe(1);
      combat.nextTurn();
      expect(combat.getRound()).toBe(2);
    });
  });
});

describe('CombatState', () => {
  it('should serialize combat state', () => {
    const combat = new Combat<TestCombatant>();
    const fighter = new TestCombatant('1', 'Fighter', 1);

    combat.addCombatant(fighter, 15);

    const state = combat.getState();

    expect(state.round).toBe(1);
    expect(state.currentCombatantId).toBe('1');
    expect(state.order).toHaveLength(1);
    expect(state.order[0].id).toBe('1');
    expect(state.order[0].initiative).toBe(15);
  });
});

describe('Combatant interface', () => {
  it('should require id, dexterityModifier, and conditions', () => {
    const fighter = new TestCombatant('1', 'Fighter', 2);

    expect(fighter.id).toBe('1');
    expect(fighter.dexterityModifier).toBe(2);
    expect(fighter.conditions).toBeInstanceOf(Conditions);
  });
});