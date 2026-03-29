import { describe, it, expect } from 'vitest';
import { Conditions, ConditionType, Condition } from './Conditions';

describe('Conditions', () => {
  describe('addCondition', () => {
    it('should add a condition to a character', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');

      expect(conditions.hasCondition('blinded')).toBe(true);
    });

    it('should store condition with effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('poisoned');

      const condition = conditions.getCondition('poisoned');
      expect(condition).toBeDefined();
      expect(condition?.type).toBe('poisoned');
      expect(condition?.attackDisadvantage).toBe(true);
    });

    it('should support adding multiple conditions', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      conditions.addCondition('poisoned');

      expect(conditions.hasCondition('blinded')).toBe(true);
      expect(conditions.hasCondition('poisoned')).toBe(true);
      expect(conditions.getAllConditions()).toHaveLength(2);
    });

    it('should not add duplicate conditions', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      conditions.addCondition('blinded');

      expect(conditions.getAllConditions()).toHaveLength(1);
    });
  });

  describe('removeCondition', () => {
    it('should remove a condition', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      conditions.removeCondition('blinded');

      expect(conditions.hasCondition('blinded')).toBe(false);
    });

    it('should not throw when removing non-existent condition', () => {
      const conditions = new Conditions();

      expect(() => conditions.removeCondition('blinded')).not.toThrow();
    });
  });

  describe('hasCondition', () => {
    it('should return false when condition is not present', () => {
      const conditions = new Conditions();

      expect(conditions.hasCondition('blinded')).toBe(false);
    });
  });

  describe('getAllConditions', () => {
    it('should return empty array when no conditions', () => {
      const conditions = new Conditions();

      expect(conditions.getAllConditions()).toEqual([]);
    });

    it('should return all active conditions', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      conditions.addCondition('prone');

      const all = conditions.getAllConditions();
      expect(all).toHaveLength(2);
      expect(all.map(c => c.type)).toContain('blinded');
      expect(all.map(c => c.type)).toContain('prone');
    });
  });

  describe('getCondition', () => {
    it('should return undefined for non-existent condition', () => {
      const conditions = new Conditions();

      expect(conditions.getCondition('blinded')).toBeUndefined();
    });
  });

  describe('clear', () => {
    it('should remove all conditions', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      conditions.addCondition('poisoned');
      conditions.clear();

      expect(conditions.getAllConditions()).toHaveLength(0);
    });
  });

  describe('condition effects', () => {
    it('blinded condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      const condition = conditions.getCondition('blinded');

      expect(condition?.attackDisadvantage).toBe(true);
      expect(condition?.defenseAdvantage).toBe(true); // Attacks against have advantage
      expect(condition?.savingThrowDisadvantage).toBe(false);
      expect(condition?.defenseDisadvantage).toBe(false);
    });

    it('poisoned condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('poisoned');
      const condition = conditions.getCondition('poisoned');

      expect(condition?.attackDisadvantage).toBe(true);
      expect(condition?.savingThrowDisadvantage).toBe(true);
      expect(condition?.defenseAdvantage).toBe(false);
    });

    it('prone condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('prone');
      const condition = conditions.getCondition('prone');

      expect(condition?.attackDisadvantage).toBe(true); // For melee attacks from beyond 5ft
      expect(condition?.defenseDisadvantage).toBe(true); // Attacks against have advantage if within 5ft
    });

    it('restrained condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('restrained');
      const condition = conditions.getCondition('restrained');

      expect(condition?.attackDisadvantage).toBe(true);
      expect(condition?.defenseDisadvantage).toBe(true);
      expect(condition?.speedZero).toBe(true);
    });

    it('invisible condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('invisible');
      const condition = conditions.getCondition('invisible');

      // Per PHB: Invisible creatures have advantage on attacks
      expect(condition?.attackAdvantage).toBe(true);
      // Per PHB: Attacks against invisible creatures have disadvantage
      expect(condition?.defenseDisadvantage).toBe(true);
      expect(condition?.defenseAdvantage).toBe(false);
    });

    it('paralyzed condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('paralyzed');
      const condition = conditions.getCondition('paralyzed');

      expect(condition?.defenseAdvantage).toBe(true); // Attacks against have advantage
      expect(condition?.cantTakeActions).toBe(true);
      expect(condition?.cantMove).toBe(true); // Per PHB: can't move
      expect(condition?.cantTakeReactions).toBe(true);
    });

    it('petrified condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('petrified');
      const condition = conditions.getCondition('petrified');

      expect(condition?.defenseAdvantage).toBe(true); // Attacks against have advantage
      expect(condition?.cantTakeActions).toBe(true);
      expect(condition?.cantMove).toBe(true); // Per PHB: can't move
      expect(condition?.cantSpeak).toBe(true); // Per PHB: can't speak
      expect(condition?.cantTakeReactions).toBe(true);
    });

    it('stunned condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('stunned');
      const condition = conditions.getCondition('stunned');

      expect(condition?.defenseAdvantage).toBe(true); // Attacks against have advantage
      expect(condition?.cantTakeActions).toBe(true);
      expect(condition?.cantMove).toBe(true); // Per PHB: can't move
      expect(condition?.cantTakeReactions).toBe(true);
    });

    it('unconscious condition should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('unconscious');
      const condition = conditions.getCondition('unconscious');

      expect(condition?.defenseAdvantage).toBe(true); // Attacks against have advantage
      expect(condition?.cantTakeActions).toBe(true);
      expect(condition?.cantMove).toBe(true); // Per PHB: can't move
      expect(condition?.cantSpeak).toBe(true); // Per PHB: can't speak
      expect(condition?.cantTakeReactions).toBe(true);
    });

    it('exhaustion should track level', () => {
      const conditions = new Conditions();

      conditions.addCondition('exhausted', 3);
      const condition = conditions.getCondition('exhausted');

      expect(condition?.type).toBe('exhausted');
      expect(condition?.level).toBe(3);
    });

    it('exhaustion level 1 should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('exhausted', 1);
      const condition = conditions.getCondition('exhausted');

      // Level 1: Disadvantage on ability checks (not directly modeled in Condition)
      // Level 1 does not give attack disadvantage or saving throw disadvantage
      expect(condition?.attackDisadvantage).toBe(false);
      expect(condition?.savingThrowDisadvantage).toBe(false);
      expect(condition?.level).toBe(1);
    });

    it('exhaustion level 3 should have correct effects', () => {
      const conditions = new Conditions();

      conditions.addCondition('exhausted', 3);
      const condition = conditions.getCondition('exhausted');

      expect(condition?.attackDisadvantage).toBe(true); // Disadvantage on attacks at level 3
      expect(condition?.savingThrowDisadvantage).toBe(true);
    });

    it('exhaustion level 6 should be death', () => {
      const conditions = new Conditions();

      conditions.addCondition('exhausted', 6);
      const condition = conditions.getCondition('exhausted');

      expect(condition?.isDead).toBe(true);
    });
  });

  describe('hasAttackDisadvantage', () => {
    it('should return true if any condition causes attack disadvantage', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      expect(conditions.hasAttackDisadvantage()).toBe(true);
    });

    it('should return false if no condition causes attack disadvantage', () => {
      const conditions = new Conditions();

      conditions.addCondition('invisible');
      expect(conditions.hasAttackDisadvantage()).toBe(false);
    });
  });

  describe('hasDefenseAdvantage', () => {
    it('should return true if any condition grants defense advantage', () => {
      const conditions = new Conditions();

      conditions.addCondition('paralyzed');
      expect(conditions.hasDefenseAdvantage()).toBe(true);
    });

    it('should return true if blinded causes attackers to have advantage', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      expect(conditions.hasDefenseAdvantage()).toBe(true);
    });
  });

  describe('hasDefenseDisadvantage', () => {
    it('should return true if any condition grants defense disadvantage', () => {
      const conditions = new Conditions();

      conditions.addCondition('prone');
      expect(conditions.hasDefenseDisadvantage()).toBe(true);
    });

    it('should return true for invisible condition', () => {
      const conditions = new Conditions();

      conditions.addCondition('invisible');
      expect(conditions.hasDefenseDisadvantage()).toBe(true);
    });
  });

  describe('hasSavingThrowDisadvantage', () => {
    it('should return true if any condition causes saving throw disadvantage', () => {
      const conditions = new Conditions();

      conditions.addCondition('poisoned');
      expect(conditions.hasSavingThrowDisadvantage()).toBe(true);
    });
  });

  describe('serialization', () => {
    it('should serialize to JSON', () => {
      const conditions = new Conditions();

      conditions.addCondition('blinded');
      conditions.addCondition('poisoned');

      const json = conditions.toJSON();

      expect(json).toHaveLength(2);
      expect(json.map(c => c.type)).toContain('blinded');
      expect(json.map(c => c.type)).toContain('poisoned');
    });

    it('should restore from JSON', () => {
      const data = [
        { type: 'blinded' as ConditionType },
        { type: 'poisoned' as ConditionType },
        { type: 'exhausted' as ConditionType, level: 2 }
      ];

      const conditions = Conditions.fromJSON(data);

      expect(conditions.hasCondition('blinded')).toBe(true);
      expect(conditions.hasCondition('poisoned')).toBe(true);
      expect(conditions.hasCondition('exhausted')).toBe(true);
      expect(conditions.getCondition('exhausted')?.level).toBe(2);
    });
  });
});

describe('Condition', () => {
  describe('condition types', () => {
    it('should support all D&D 5e conditions', () => {
      const allConditions: ConditionType[] = [
        'blinded', 'charmed', 'deafened', 'exhausted',
        'frightened', 'grappled', 'incapacitated', 'invisible',
        'paralyzed', 'petrified', 'poisoned', 'prone',
        'restrained', 'stunned', 'unconscious'
      ];

      const conditions = new Conditions();

      allConditions.forEach(c => {
        expect(() => conditions.addCondition(c)).not.toThrow();
      });

      expect(conditions.getAllConditions()).toHaveLength(allConditions.length);
    });
  });
});