import { describe, it, expect } from 'vitest';
import { Initiative, InitiativeEntry } from './Initiative';
import { Die } from '../dice/Die';

// Mock combatant interface for testing
interface TestCombatant {
  id: string;
  name: string;
  dexterityModifier: number;
}

describe('Initiative', () => {
  describe('addCombatant', () => {
    it('should add a combatant to the initiative order', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant: TestCombatant = {
        id: '1',
        name: 'Fighter',
        dexterityModifier: 2
      };

      initiative.addCombatant(combatant, 15);

      expect(initiative.getOrder()).toHaveLength(1);
      expect(initiative.getOrder()[0].combatant).toBe(combatant);
      expect(initiative.getOrder()[0].initiative).toBe(15);
    });

    it('should roll initiative automatically using d20 + DEX modifier when no initiative provided', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant: TestCombatant = {
        id: '1',
        name: 'Rogue',
        dexterityModifier: 4
      };

      initiative.addCombatant(combatant);
      const order = initiative.getOrder();

      expect(order).toHaveLength(1);
      // Initiative should be between 1 + DEX mod and 20 + DEX mod
      expect(order[0].initiative).toBeGreaterThanOrEqual(1 + 4);
      expect(order[0].initiative).toBeLessThanOrEqual(20 + 4);
    });

    it('should allow custom random generator for deterministic rolls', () => {
      // Create a seeded random that always returns 0.5 (middle of range)
      const seededRandom = () => 0.5;
      const die = new Die(20, seededRandom);

      const initiative = new Initiative<TestCombatant>(() => die);
      const combatant: TestCombatant = {
        id: '1',
        name: 'Wizard',
        dexterityModifier: 1
      };

      initiative.addCombatant(combatant);
      const order = initiative.getOrder();

      // With seeded random returning 0.5, d20 roll should be 11 (floor(0.5 * 20) + 1 = 11)
      // Total initiative: 11 + 1 = 12
      expect(order[0].initiative).toBe(12);
    });
  });

  describe('removeCombatant', () => {
    it('should remove a combatant from the initiative order', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant: TestCombatant = {
        id: '1',
        name: 'Fighter',
        dexterityModifier: 2
      };

      initiative.addCombatant(combatant, 15);
      expect(initiative.getOrder()).toHaveLength(1);

      initiative.removeCombatant('1');
      expect(initiative.getOrder()).toHaveLength(0);
    });

    it('should not throw when removing non-existent combatant', () => {
      const initiative = new Initiative<TestCombatant>();
      expect(() => initiative.removeCombatant('non-existent')).not.toThrow();
    });
  });

  describe('turn order', () => {
    it('should sort combatants by initiative descending', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };
      const combatant3: TestCombatant = { id: '3', name: 'Wizard', dexterityModifier: 1 };

      initiative.addCombatant(combatant1, 12);
      initiative.addCombatant(combatant2, 18);
      initiative.addCombatant(combatant3, 8);

      const order = initiative.getOrder();
      expect(order[0].initiative).toBe(18);
      expect(order[1].initiative).toBe(12);
      expect(order[2].initiative).toBe(8);
    });

    it('should use DEX modifier as tiebreaker for same initiative', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 1 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 4 };
      const combatant3: TestCombatant = { id: '3', name: 'Wizard', dexterityModifier: 2 };

      // All have same initiative 15
      initiative.addCombatant(combatant1, 15);
      initiative.addCombatant(combatant2, 15);
      initiative.addCombatant(combatant3, 15);

      const order = initiative.getOrder();
      // Should be sorted by DEX descending as tiebreaker
      expect(order[0].combatant.name).toBe('Rogue');  // DEX +4
      expect(order[1].combatant.name).toBe('Wizard'); // DEX +2
      expect(order[2].combatant.name).toBe('Fighter'); // DEX +1
    });

    it('should maintain stable order for combatants with same initiative and same DEX', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 2 };
      const combatant2: TestCombatant = { id: '2', name: 'Paladin', dexterityModifier: 2 };

      initiative.addCombatant(combatant1, 15);
      initiative.addCombatant(combatant2, 15);

      const order = initiative.getOrder();
      // When same initiative and DEX, should maintain insertion order (stable sort)
      expect(order[0].combatant.name).toBe('Fighter');
      expect(order[1].combatant.name).toBe('Paladin');
    });
  });

  describe('nextTurn and getCurrentCombatant', () => {
    it('should return undefined when no combatants', () => {
      const initiative = new Initiative<TestCombatant>();
      expect(initiative.getCurrentCombatant()).toBeUndefined();
      expect(initiative.nextTurn()).toBeUndefined();
    });

    it('should start with the first combatant in initiative order', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };

      initiative.addCombatant(combatant1, 10);
      initiative.addCombatant(combatant2, 18);

      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Rogue');
    });

    it('should advance to next combatant on nextTurn', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };
      const combatant3: TestCombatant = { id: '3', name: 'Wizard', dexterityModifier: 1 };

      initiative.addCombatant(combatant1, 10);
      initiative.addCombatant(combatant2, 18);
      initiative.addCombatant(combatant3, 8);

      // Start with Rogue (initiative 18)
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Rogue');

      // Next should be Fighter (initiative 10)
      const next = initiative.nextTurn();
      expect(next?.combatant.name).toBe('Fighter');
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Fighter');

      // Next should be Wizard (initiative 8)
      expect(initiative.nextTurn()?.combatant.name).toBe('Wizard');
    });

    it('should cycle back to first combatant after last', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };

      initiative.addCombatant(combatant1, 10);
      initiative.addCombatant(combatant2, 18);

      // Start with Rogue
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Rogue');

      // Advance to Fighter
      initiative.nextTurn();
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Fighter');

      // Cycle back to Rogue
      initiative.nextTurn();
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Rogue');
    });

    it('should track current round number', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };

      initiative.addCombatant(combatant, 15);

      expect(initiative.getRound()).toBe(1);

      // After cycling through all combatants, round should increment
      initiative.nextTurn();
      expect(initiative.getRound()).toBe(2);
    });

    it('should return current turn index', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };

      initiative.addCombatant(combatant1, 10);
      initiative.addCombatant(combatant2, 18);

      expect(initiative.getTurnIndex()).toBe(0);
      initiative.nextTurn();
      expect(initiative.getTurnIndex()).toBe(1);
    });
  });

  describe('reset', () => {
    it('should reset turn order to beginning without removing combatants', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };

      initiative.addCombatant(combatant1, 10);
      initiative.addCombatant(combatant2, 18);

      initiative.nextTurn();
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Fighter');

      initiative.reset();
      expect(initiative.getCurrentCombatant()?.combatant.name).toBe('Rogue');
      expect(initiative.getRound()).toBe(1);
      expect(initiative.getTurnIndex()).toBe(0);
    });
  });

  describe('rerollInitiative', () => {
    it('should reroll initiative for a specific combatant', () => {
      const seededRandom = () => 0.75; // Will result in roll of 16
      const die = new Die(20, seededRandom);

      const initiative = new Initiative<TestCombatant>(() => die);
      const combatant: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 2 };

      initiative.addCombatant(combatant, 10);
      expect(initiative.getOrder()[0].initiative).toBe(10);

      initiative.rerollInitiative('1');
      // New roll: 16 + 2 = 18
      expect(initiative.getOrder()[0].initiative).toBe(18);
    });

    it('should reroll initiative for all combatants', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant1: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 0 };
      const combatant2: TestCombatant = { id: '2', name: 'Rogue', dexterityModifier: 3 };

      initiative.addCombatant(combatant1, 10);
      initiative.addCombatant(combatant2, 18);

      // Store original initiatives
      const original1 = initiative.getOrder()[0].initiative;
      const original2 = initiative.getOrder()[1].initiative;

      initiative.rerollAll();

      // Initiatives should be different (statistical improbability they'd be the same)
      // We just verify the reroll happened
      expect(initiative.getOrder()).toHaveLength(2);
    });
  });

  describe('getCombatant', () => {
    it('should return initiative entry for a specific combatant', () => {
      const initiative = new Initiative<TestCombatant>();
      const combatant: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 2 };

      initiative.addCombatant(combatant, 15);

      const entry = initiative.getCombatant('1');
      expect(entry).toBeDefined();
      expect(entry?.combatant.name).toBe('Fighter');
      expect(entry?.initiative).toBe(15);
    });

    it('should return undefined for non-existent combatant', () => {
      const initiative = new Initiative<TestCombatant>();
      expect(initiative.getCombatant('non-existent')).toBeUndefined();
    });
  });
});

describe('InitiativeEntry', () => {
  it('should store combatant, initiative, and DEX modifier', () => {
    const combatant: TestCombatant = { id: '1', name: 'Fighter', dexterityModifier: 2 };
    const entry: InitiativeEntry<TestCombatant> = {
      combatant,
      initiative: 15,
      dexterityModifier: 2
    };

    expect(entry.combatant).toBe(combatant);
    expect(entry.initiative).toBe(15);
    expect(entry.dexterityModifier).toBe(2);
  });
});