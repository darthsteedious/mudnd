import { describe, it, expect, vi } from 'vitest';
import { Damage, DamageResult, DamageOptions, DamageType } from './Damage';
import { Die } from '../dice/Die';

describe('Damage', () => {
  describe('basic damage calculation', () => {
    it('should roll weapon dice and add ability modifier', () => {
      // Create a seeded d8 that always rolls 5
      const seededRandom = () => 0.5; // floor(0.5 * 8) + 1 = 5
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // 5 (roll) + 3 (modifier) = 8
      expect(result.rolls).toEqual([5]);
      expect(result.modifier).toBe(3);
      expect(result.total).toBe(8);
      expect(result.criticalHit).toBe(false);
    });

    it('should support multiple dice', () => {
      // Create seeded dice
      let rollCount = 0;
      const rollValues = [4, 6]; // Two d6 rolls
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 6;
        rollCount++;
        return value;
      };
      const d6 = new Die(6, seededRandom);

      const damage = new Damage({
        dice: [{ count: 2, die: d6 }],
        abilityModifier: 2,
        dieFactory: () => d6
      });

      const result = damage.calculate();

      // 4 + 6 (rolls) + 2 (modifier) = 12
      expect(result.rolls).toEqual([4, 6]);
      expect(result.total).toBe(12);
    });

    it('should handle negative ability modifiers', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: -1,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // 5 (roll) + (-1) (modifier) = 4
      expect(result.total).toBe(4);
    });

    it('should return minimum of 1 damage', () => {
      const seededRandom = () => 0; // rolls 1 on d4
      const d4 = new Die(4, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d4 }],
        abilityModifier: -5,
        dieFactory: () => d4
      });

      const result = damage.calculate();

      // 1 (roll) + (-5) (modifier) = -4, but minimum is 1
      expect(result.total).toBe(1);
    });
  });

  describe('critical hits', () => {
    it('should double the dice (not the modifier) on critical hit', () => {
      // Create seeded dice
      let rollCount = 0;
      const rollValues = [5, 3]; // Two d8 rolls for critical hit
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 8;
        rollCount++;
        return value;
      };
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        criticalHit: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // Critical hit: 2d8 + 3
      // Rolls: 5 + 3 = 8, modifier: 3, total: 11
      expect(result.rolls).toEqual([5, 3]);
      expect(result.total).toBe(11);
      expect(result.criticalHit).toBe(true);
    });

    it('should double multiple dice on critical hit', () => {
      let rollCount = 0;
      const rollValues = [6, 6, 4, 4]; // 4 d6 rolls for critical hit (2d6 -> 4d6)
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 6;
        rollCount++;
        return value;
      };
      const d6 = new Die(6, seededRandom);

      const damage = new Damage({
        dice: [{ count: 2, die: d6 }],
        abilityModifier: 4,
        criticalHit: true,
        dieFactory: () => d6
      });

      const result = damage.calculate();

      // Critical hit: 4d6 + 4
      // Rolls: 6 + 6 + 4 + 4 = 20, modifier: 4, total: 24
      expect(result.rolls).toEqual([6, 6, 4, 4]);
      expect(result.total).toBe(24);
    });

    it('should not double modifier on critical hit', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage1 = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 5,
        criticalHit: false,
        dieFactory: () => d8
      });

      const damage2 = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 5,
        criticalHit: true,
        dieFactory: () => d8
      });

      const normalResult = damage1.calculate();
      const criticalResult = damage2.calculate();

      // Normal: 1d8 + 5 = 5 + 5 = 10
      // Critical: 2d8 + 5 = 5 + 5 + 5 = 15
      // The difference should be the dice (5), not the modifier (5)
      expect(normalResult.rolls).toHaveLength(1);
      expect(criticalResult.rolls).toHaveLength(2);
      // Both have same modifier
      expect(normalResult.modifier).toBe(5);
      expect(criticalResult.modifier).toBe(5);
    });
  });

  describe('resistance and vulnerability', () => {
    it('should halve damage with resistance', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        resistance: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // 5 + 3 = 8, halved = 4
      expect(result.total).toBe(4);
      expect(result.resistance).toBe(true);
    });

    it('should round down halved damage', () => {
      const seededRandom = () => 0.375; // rolls 4 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        resistance: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // 4 + 3 = 7, halved = 3.5, rounded down = 3
      expect(result.total).toBe(3);
    });

    it('should double damage with vulnerability', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        vulnerability: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // 5 + 3 = 8, doubled = 16
      expect(result.total).toBe(16);
      expect(result.vulnerability).toBe(true);
    });

    it('should apply vulnerability after critical hit', () => {
      let rollCount = 0;
      const rollValues = [5, 3]; // Two d8 rolls for critical
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 8;
        rollCount++;
        return value;
      };
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        criticalHit: true,
        vulnerability: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // Critical: 5 + 3 = 8, + 3 (modifier) = 11
      // Vulnerability doubles: 11 * 2 = 22
      expect(result.total).toBe(22);
    });

    it('should apply resistance after critical hit', () => {
      let rollCount = 0;
      const rollValues = [6, 6]; // Two d8 rolls for critical
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 8;
        rollCount++;
        return value;
      };
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 2,
        criticalHit: true,
        resistance: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      // Critical: 6 + 6 = 12, + 2 (modifier) = 14
      // Resistance halves: 14 / 2 = 7
      expect(result.total).toBe(7);
    });
  });

  describe('immunity', () => {
    it('should result in 0 damage with immunity', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        immunity: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      expect(result.total).toBe(0);
      expect(result.immunity).toBe(true);
    });

    it('should result in 0 damage even on critical hit with immunity', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 5,
        criticalHit: true,
        immunity: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      expect(result.total).toBe(0);
    });
  });

  describe('damage types', () => {
    it('should track single damage type', () => {
      const seededRandom = () => 0.5;
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        damageType: 'slashing',
        dieFactory: () => d8
      });

      const result = damage.calculate();

      expect(result.damageType).toBe('slashing');
    });

    it('should support various damage types', () => {
      const damageTypes: DamageType[] = [
        'slashing', 'piercing', 'bludgeoning',
        'fire', 'cold', 'lightning', 'thunder',
        'acid', 'poison', 'psychic', 'necrotic',
        'radiant', 'force'
      ];

      for (const type of damageTypes) {
        const damage = new Damage({
          dice: [{ count: 1, die: Die.d6 }],
          damageType: type
        });
        expect(damage.damageType).toBe(type);
      }
    });
  });

  describe('combined modifiers', () => {
    it('should throw error if both resistance and vulnerability are set', () => {
      expect(() => new Damage({
        dice: [{ count: 1, die: Die.d6 }],
        resistance: true,
        vulnerability: true
      })).toThrow('Cannot have both resistance and vulnerability');
    });

    it('should throw error if immunity is combined with resistance', () => {
      expect(() => new Damage({
        dice: [{ count: 1, die: Die.d6 }],
        immunity: true,
        resistance: true
      })).toThrow('Immunity overrides resistance and vulnerability');
    });

    it('should throw error if immunity is combined with vulnerability', () => {
      expect(() => new Damage({
        dice: [{ count: 1, die: Die.d6 }],
        immunity: true,
        vulnerability: true
      })).toThrow('Immunity overrides resistance and vulnerability');
    });
  });

  describe('result breakdown', () => {
    it('should provide detailed breakdown of damage calculation', () => {
      let rollCount = 0;
      const rollValues = [5, 3]; // Two d8 rolls for critical
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 8;
        rollCount++;
        return value;
      };
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        criticalHit: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      expect(result.breakdown).toBeDefined();
      expect(result.breakdown.diceRolls).toEqual([5, 3]);
      expect(result.breakdown.diceTotal).toBe(8);
      expect(result.breakdown.modifier).toBe(3);
      expect(result.breakdown.subtotal).toBe(11);
      expect(result.breakdown.resistance).toBe(false);
      expect(result.breakdown.vulnerability).toBe(false);
      expect(result.breakdown.finalTotal).toBe(11);
    });

    it('should show resistance in breakdown', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        resistance: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      expect(result.breakdown.diceTotal).toBe(5);
      expect(result.breakdown.subtotal).toBe(8);
      expect(result.breakdown.resistance).toBe(true);
      expect(result.breakdown.finalTotal).toBe(4);
    });

    it('should show vulnerability in breakdown', () => {
      const seededRandom = () => 0.5; // rolls 5 on d8
      const d8 = new Die(8, seededRandom);

      const damage = new Damage({
        dice: [{ count: 1, die: d8 }],
        abilityModifier: 3,
        vulnerability: true,
        dieFactory: () => d8
      });

      const result = damage.calculate();

      expect(result.breakdown.diceTotal).toBe(5);
      expect(result.breakdown.subtotal).toBe(8);
      expect(result.breakdown.vulnerability).toBe(true);
      expect(result.breakdown.finalTotal).toBe(16);
    });
  });
});