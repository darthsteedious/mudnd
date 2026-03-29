import { describe, it, expect, vi } from 'vitest';
import { Attack, AttackResult, AttackOptions } from './Attack';
import { Die } from '../dice/Die';

// Mock attacker interface for testing
interface TestAttacker {
  id: string;
  name: string;
  proficiencyBonus: number;
  attackAbilityModifier: number;
}

// Mock target interface for testing
interface TestTarget {
  id: string;
  name: string;
  armorClass: number;
}

describe('Attack', () => {
  describe('attack roll', () => {
    it('should roll d20 + proficiency bonus + ability modifier', () => {
      // Create a seeded d20 that always rolls 10
      const seededRandom = () => 0.475; // floor(0.475 * 20) + 1 = 10
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3 // e.g., Strength modifier
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 15
      };

      const attack = new Attack({
        attacker,
        target,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // Roll: 10 + 2 (proficiency) + 3 (ability) = 15
      expect(result.roll).toBe(15);
      expect(result.naturalRoll).toBe(10);
      expect(result.hit).toBe(true); // 15 >= 15 AC
    });

    it('should hit when attack roll meets or exceeds target AC', () => {
      const seededRandom = () => 0.475; // rolls 10
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 14
      };

      const attack = new Attack({
        attacker,
        target,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // Roll: 10 + 2 + 3 = 15 vs AC 14 = hit
      expect(result.hit).toBe(true);
    });

    it('should miss when attack roll is below target AC', () => {
      const seededRandom = () => 0.475; // rolls 10
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 0
      };

      const target: TestTarget = {
        id: '2',
        name: 'Dragon',
        armorClass: 18
      };

      const attack = new Attack({
        attacker,
        target,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // Roll: 10 + 2 + 0 = 12 vs AC 18 = miss
      expect(result.hit).toBe(false);
    });
  });

  describe('critical hits and misses', () => {
    it('should automatically hit on natural 20 (critical hit)', () => {
      const seededRandom = () => 0.95; // floor(0.95 * 20) + 1 = 20
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 0
      };

      const target: TestTarget = {
        id: '2',
        name: 'Dragon',
        armorClass: 30 // Very high AC
      };

      const attack = new Attack({
        attacker,
        target,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // Even with high AC, natural 20 always hits
      expect(result.naturalRoll).toBe(20);
      expect(result.criticalHit).toBe(true);
      expect(result.hit).toBe(true);
    });

    it('should automatically miss on natural 1 (critical miss)', () => {
      const seededRandom = () => 0; // floor(0 * 20) + 1 = 1
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 5,
        attackAbilityModifier: 5
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 5 // Very low AC
      };

      const attack = new Attack({
        attacker,
        target,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // Even with low AC, natural 1 always misses
      expect(result.naturalRoll).toBe(1);
      expect(result.criticalMiss).toBe(true);
      expect(result.hit).toBe(false);
    });
  });

  describe('advantage and disadvantage', () => {
    it('should roll twice and take higher with advantage', () => {
      // Create a die that tracks rolls
      let rollCount = 0;
      const rollValues = [8, 15]; // First roll 8, second roll 15
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 20;
        rollCount++;
        return value;
      };
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 15
      };

      const attack = new Attack({
        attacker,
        target,
        advantage: true,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // With advantage, should take higher roll (15)
      // Total: 15 + 2 + 3 = 20
      expect(result.rolls).toHaveLength(2);
      expect(result.rolls).toContain(8);
      expect(result.rolls).toContain(15);
      expect(result.naturalRoll).toBe(15);
      expect(result.roll).toBe(20);
    });

    it('should roll twice and take lower with disadvantage', () => {
      let rollCount = 0;
      const rollValues = [15, 8]; // First roll 15, second roll 8
      const seededRandom = () => {
        const value = (rollValues[rollCount] - 1) / 20;
        rollCount++;
        return value;
      };
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 15
      };

      const attack = new Attack({
        attacker,
        target,
        disadvantage: true,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      // With disadvantage, should take lower roll (8)
      // Total: 8 + 2 + 3 = 13
      expect(result.rolls).toHaveLength(2);
      expect(result.naturalRoll).toBe(8);
      expect(result.roll).toBe(13);
    });

    it('should throw error if both advantage and disadvantage are set', () => {
      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 15
      };

      expect(() => new Attack({
        attacker,
        target,
        advantage: true,
        disadvantage: true
      })).toThrow('Cannot have both advantage and disadvantage');
    });
  });

  describe('attacker and weapon tracking', () => {
    it('should track the attacker', () => {
      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 12
      };

      const attack = new Attack({
        attacker,
        target
      });

      expect(attack.attacker).toBe(attacker);
    });

    it('should track the target', () => {
      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 12
      };

      const attack = new Attack({
        attacker,
        target
      });

      expect(attack.target).toBe(target);
    });

    it('should track the weapon used', () => {
      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 12
      };

      const attack = new Attack({
        attacker,
        target,
        weapon: 'Longsword'
      });

      expect(attack.weapon).toBe('Longsword');
    });
  });

  describe('result details', () => {
    it('should include proficiency bonus and ability modifier in result', () => {
      const seededRandom = () => 0.475; // rolls 10
      const die = new Die(20, seededRandom);

      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 3,
        attackAbilityModifier: 4
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 15
      };

      const attack = new Attack({
        attacker,
        target,
        dieFactory: () => die
      });

      const result = attack.makeAttack();

      expect(result.proficiencyBonus).toBe(3);
      expect(result.abilityModifier).toBe(4);
    });

    it('should include target AC in result', () => {
      const attacker: TestAttacker = {
        id: '1',
        name: 'Fighter',
        proficiencyBonus: 2,
        attackAbilityModifier: 3
      };

      const target: TestTarget = {
        id: '2',
        name: 'Goblin',
        armorClass: 15
      };

      const attack = new Attack({
        attacker,
        target
      });

      const result = attack.makeAttack();

      expect(result.targetAC).toBe(15);
    });
  });
});