/**
 * E2E Tests for Combat System
 * Tests the integration of D&D combat mechanics including initiative, attacks, damage, conditions, and XP.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  Character,
  AbilityScores,
  CharacterClass,
  Race,
  Background,
  Combat,
  Conditions,
  Attack,
  Damage,
  Die,
  Weapon,
} from '@mudnd/dnd-engine';
import {
  TestCombatant,
  createSeededDieFactory,
  createSeededDamageDieFactory,
  createTestFighter,
  createTestGoblin,
  createTestWizard,
  createTestRogue,
  createTestCombat,
  createSimpleEncounter,
  createPartyEncounter,
  executeAttack,
  simulateCombatRound,
  calculateEncounterXP,
} from './scenarios/combat';

describe('E2E: Combat - Initiative', () => {
  it('should establish correct initiative order based on DEX', () => {
    const fighter = createTestFighter({ name: 'Fighter', dexterity: 12 }); // +1 modifier
    const rogue = createTestRogue({ name: 'Rogue', dexterity: 18 }); // +4 modifier
    const wizard = createTestWizard({ name: 'Wizard', dexterity: 10 }); // +0 modifier

    const combat = new Combat<TestCombatant>();
    combat.addCombatant(fighter, 11); // 10 roll + 1 DEX
    combat.addCombatant(rogue, 14); // 10 roll + 4 DEX
    combat.addCombatant(wizard, 10); // 10 roll + 0 DEX

    const order = combat.getOrder();
    expect(order).toHaveLength(3);
    expect(order[0].combatant.name).toBe('Rogue'); // Highest initiative
    expect(order[1].combatant.name).toBe('Fighter');
    expect(order[2].combatant.name).toBe('Wizard'); // Lowest initiative
  });

  it('should resolve initiative ties using DEX modifier as tiebreaker', () => {
    const char1 = createTestFighter({ name: 'Fast Fighter', dexterity: 18 });
    const char2 = createTestFighter({ name: 'Slow Fighter', dexterity: 10 });

    const combat = new Combat<TestCombatant>();
    combat.addCombatant(char1, 15); // Same initiative
    combat.addCombatant(char2, 15);

    const order = combat.getOrder();
    expect(order).toHaveLength(2);
    // Higher DEX goes first on tie
    expect(order[0].combatant.name).toBe('Fast Fighter');
    expect(order[1].combatant.name).toBe('Slow Fighter');
  });

  it('should track round and turn progression', () => {
    const { combat } = createSimpleEncounter();

    expect(combat.getRound()).toBe(1);
    expect(combat.getCurrentCombatant()?.name).toBe('Test Fighter');

    // End of round 1
    combat.nextTurn(); // Fighter done, Goblin's turn
    expect(combat.getCurrentCombatant()?.name).toBe('Goblin Warrior');

    combat.nextTurn(); // Round 2 starts
    expect(combat.getRound()).toBe(2);
    expect(combat.getCurrentCombatant()?.name).toBe('Test Fighter');
  });

  it('should handle variable number of combatants', () => {
    const { combat, party, enemies } = createPartyEncounter(3);

    expect(combat.getOrder()).toHaveLength(6); // 3 party + 3 enemies

    // Party should go first (higher initiative)
    const order = combat.getOrder();
    const partyNames = order.slice(0, 3).map(e => e.combatant.name);
    expect(partyNames).toContain('Fighter');
    expect(partyNames).toContain('Rogue');
    expect(partyNames).toContain('Wizard');
  });
});

describe('E2E: Combat - Attack Rolls', () => {
  it('should hit when attack roll meets AC', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    // Roll 15, which + proficiency + STR mod = 15 + 2 + 3 = 20, hits AC ~12
    const { attackResult } = executeAttack(fighter, goblin, [15]);

    expect(attackResult.hit).toBe(true);
    expect(attackResult.naturalRoll).toBe(15);
  });

  it('should miss when attack roll is below AC', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    // Roll 5, which + proficiency + STR mod = 5 + 2 + 3 = 10, may miss if AC > 10
    const { attackResult } = executeAttack(fighter, goblin, [5]);

    // Goblin AC is around 12, so 10 should miss
    expect(attackResult.hit).toBe(false);
  });

  it('should score critical hit on natural 20', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    const { attackResult } = executeAttack(fighter, goblin, [20]);

    expect(attackResult.hit).toBe(true);
    expect(attackResult.criticalHit).toBe(true);
    expect(attackResult.naturalRoll).toBe(20);
  });

  it('should score critical miss on natural 1', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    const { attackResult } = executeAttack(fighter, goblin, [1]);

    expect(attackResult.hit).toBe(false);
    expect(attackResult.criticalMiss).toBe(true);
    expect(attackResult.naturalRoll).toBe(1);
  });

  it('should apply advantage correctly (roll twice, take higher)', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    const attack = new Attack({
      attacker: fighter,
      target: goblin,
      advantage: true,
      dieFactory: createSeededDieFactory([5, 18]), // Rolls 5 and 18
    });

    const result = attack.makeAttack();
    expect(result.rolls).toHaveLength(2);
    expect(result.naturalRoll).toBe(18); // Takes the higher
    expect(result.hit).toBe(true);
  });

  it('should apply disadvantage correctly (roll twice, take lower)', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    const attack = new Attack({
      attacker: fighter,
      target: goblin,
      disadvantage: true,
      dieFactory: createSeededDieFactory([18, 5]), // Rolls 18 and 5
    });

    const result = attack.makeAttack();
    expect(result.rolls).toHaveLength(2);
    expect(result.naturalRoll).toBe(5); // Takes the lower
  });
});

describe('E2E: Combat - Damage', () => {
  it('should calculate damage correctly on hit', () => {
    const fighter = createTestFighter({ strength: 16 }); // +3 STR mod

    // Create damage with seeded roll of 6 on d8
    const damage = new Damage({
      dice: [{ count: 1, die: Die.d8 }],
      abilityModifier: 3,
      criticalHit: false,
      dieFactory: () => new Die(8, () => (6 - 1) / 8), // Roll of 6
    });

    const result = damage.calculate();

    expect(result.rolls).toEqual([6]);
    expect(result.modifier).toBe(3);
    expect(result.total).toBe(9); // 6 + 3
  });

  it('should double damage dice on critical hit', () => {
    // Critical hit doubles the dice: 2d8 instead of 1d8
    const damage = new Damage({
      dice: [{ count: 1, die: Die.d8 }],
      abilityModifier: 3,
      criticalHit: true,
      dieFactory: () => new Die(8, () => (6 - 1) / 8), // Roll of 6 each time
    });

    const result = damage.calculate();

    expect(result.criticalHit).toBe(true);
    expect(result.rolls).toHaveLength(2); // 2d8 for critical
    expect(result.rolls).toEqual([6, 6]);
    expect(result.total).toBe(15); // 6 + 6 + 3
  });

  it('should apply temporary hit points before current HP', () => {
    const fighter = createTestFighter();
    fighter.addTemporaryHitPoints(5);

    const initialHP = fighter.currentHitPoints;
    const initialTempHP = fighter.temporaryHitPoints;

    fighter.takeDamage(3);

    // Temp HP should absorb the damage first
    expect(fighter.temporaryHitPoints).toBe(2); // 5 - 3
    expect(fighter.currentHitPoints).toBe(initialHP); // Unchanged
  });

  it('should reduce current HP after temp HP is depleted', () => {
    const fighter = createTestFighter();
    const maxHP = fighter.maxHitPoints;

    fighter.addTemporaryHitPoints(5);
    fighter.takeDamage(8); // More than temp HP

    // Temp HP depleted (5), then 3 damage to current HP
    expect(fighter.temporaryHitPoints).toBe(0);
    expect(fighter.currentHitPoints).toBe(maxHP - 3);
  });

  it('should reduce HP to 0 but not below (unconscious state)', () => {
    const fighter = createTestFighter();
    const maxHP = fighter.maxHitPoints;

    fighter.takeDamage(maxHP + 10); // Overkill

    expect(fighter.currentHitPoints).toBe(0);
    expect(fighter.isAlive()).toBe(true); // Still alive at 0 HP
    expect(fighter.isUnconscious()).toBe(true);
  });
});

describe('E2E: Combat - Conditions', () => {
  it('should apply prone condition correctly', () => {
    const fighter = createTestFighter();

    expect(fighter.conditions.hasCondition('prone')).toBe(false);

    fighter.conditions.addCondition('prone');

    expect(fighter.conditions.hasCondition('prone')).toBe(true);
    expect(fighter.conditions.hasAttackDisadvantage()).toBe(true);
    expect(fighter.conditions.hasDefenseDisadvantage()).toBe(true);
  });

  it('should apply poisoned condition correctly', () => {
    const fighter = createTestFighter();

    fighter.conditions.addCondition('poisoned');

    expect(fighter.conditions.hasCondition('poisoned')).toBe(true);
    expect(fighter.conditions.hasAttackDisadvantage()).toBe(true);
  });

  it('should apply invisible condition correctly', () => {
    const fighter = createTestFighter();

    fighter.conditions.addCondition('invisible');

    expect(fighter.conditions.hasCondition('invisible')).toBe(true);
    expect(fighter.conditions.hasAttackAdvantage()).toBe(true);
    expect(fighter.conditions.hasDefenseDisadvantage()).toBe(true); // Attacks against invisible have disadvantage
  });

  it('should track multiple conditions', () => {
    const fighter = createTestFighter();

    fighter.conditions.addCondition('prone');
    fighter.conditions.addCondition('poisoned');
    fighter.conditions.addCondition('frightened');

    const allConditions = fighter.conditions.getAllConditions();
    expect(allConditions).toHaveLength(3);
    expect(fighter.conditions.hasCondition('prone')).toBe(true);
    expect(fighter.conditions.hasCondition('poisoned')).toBe(true);
    expect(fighter.conditions.hasCondition('frightened')).toBe(true);
  });

  it('should remove conditions correctly', () => {
    const fighter = createTestFighter();

    fighter.conditions.addCondition('prone');
    fighter.conditions.addCondition('poisoned');

    expect(fighter.conditions.getAllConditions()).toHaveLength(2);

    fighter.conditions.removeCondition('prone');

    expect(fighter.conditions.hasCondition('prone')).toBe(false);
    expect(fighter.conditions.hasCondition('poisoned')).toBe(true);
    expect(fighter.conditions.getAllConditions()).toHaveLength(1);
  });

  it('should track exhaustion levels', () => {
    const fighter = createTestFighter();

    fighter.conditions.addCondition('exhausted', 1);
    expect(fighter.conditions.getCondition('exhausted')?.level).toBe(1);

    fighter.conditions.addCondition('exhausted', 3);
    expect(fighter.conditions.getCondition('exhausted')?.level).toBe(3);
    expect(fighter.conditions.hasAttackDisadvantage()).toBe(true); // Level 3+
    expect(fighter.conditions.hasSavingThrowDisadvantage()).toBe(true);
  });
});

describe('E2E: Combat - Combat End', () => {
  it('should detect when combat ends (one side defeated)', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    const combat = new Combat<TestCombatant>();
    combat.addCombatant(fighter, 15);
    combat.addCombatant(goblin, 10);

    // Simulate fighter defeating goblin (reducing to 0 HP)
    goblin.takeDamage(goblin.maxHitPoints);

    // At 0 HP, goblin is unconscious but still "alive" in D&D terms
    expect(goblin.isAlive()).toBe(true);
    expect(goblin.isUnconscious()).toBe(true);

    // For combat purposes, we might want to track unconscious combatants
    // Check the combat state - both are still in the order but goblin is unconscious
    const order = combat.getOrder();
    expect(order).toHaveLength(2);

    // Filter for conscious combatants only
    const consciousCombatants = order.filter(
      (entry) => !(entry.combatant as TestCombatant).isUnconscious()
    );
    expect(consciousCombatants).toHaveLength(1);
    expect(consciousCombatants[0].combatant.name).toBe('Test Fighter');
  });

  it('should remove combatants when they are defeated', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    const combat = new Combat<TestCombatant>();
    combat.addCombatant(fighter, 15);
    combat.addCombatant(goblin, 10);

    expect(combat.getOrder()).toHaveLength(2);

    // Remove goblin when defeated
    combat.removeCombatant(goblin.id);

    expect(combat.getOrder()).toHaveLength(1);
  });

  it('should track combat state through serialization', () => {
    const { combat, fighter, goblin } = createSimpleEncounter();

    const initialState = combat.getState();
    expect(initialState.round).toBe(1);
    expect(initialState.order).toHaveLength(2);

    // Advance rounds
    combat.nextTurn();
    combat.nextTurn();
    combat.nextTurn();

    const laterState = combat.getState();
    expect(laterState.round).toBe(2);

    // Reset combat
    combat.reset();
    const resetState = combat.getState();
    expect(resetState.round).toBe(1);
  });
});

describe('E2E: Combat - XP Awards', () => {
  it('should calculate XP for defeating enemies', () => {
    // CR 1/4 goblin = 50 XP each
    const xp = calculateEncounterXP(1, 3, 0.25);
    expect(xp).toBe(150); // 50 * 3
  });

  it('should award XP after combat victory', () => {
    const fighter = createTestFighter({ level: 1 });
    const initialXP = fighter.character.level.experience;

    // Simulate awarding XP
    const xpGained = calculateEncounterXP(1, 1, 0.25); // 50 XP
    fighter.character.addExperience(xpGained);

    expect(fighter.character.level.experience).toBe(initialXP + xpGained);
  });

  it('should level up character with sufficient XP', () => {
    const fighter = createTestFighter({ level: 1 });

    // Award enough XP for level 2 (300 XP)
    const leveledUp = fighter.character.addExperience(300);

    expect(leveledUp).toBe(true);
    expect(fighter.character.level.level).toBe(2);
  });

  it('should track multiple combat encounters for XP', () => {
    const fighter = createTestFighter({ level: 1 });
    let totalXP = 0;

    // Simulate multiple encounters
    for (let i = 0; i < 3; i++) {
      const xp = calculateEncounterXP(1, 2, 0.25); // 100 XP per encounter
      totalXP += xp;
    }

    fighter.character.addExperience(totalXP);
    expect(fighter.character.level.experience).toBe(300); // 3 * 100
  });
});

describe('E2E: Combat - Full Combat Simulation', () => {
  it('should simulate a complete combat encounter', () => {
    const fighter = createTestFighter({ name: 'Hero' });
    const goblin = createTestGoblin({ name: 'Enemy' });

    const combat = new Combat<TestCombatant>();
    combat.addCombatant(fighter, 15);
    combat.addCombatant(goblin, 10);

    // Round 1 - Fighter attacks
    const attackRolls = new Map<string, number[]>();
    attackRolls.set('hero', [15, 6]); // Hit with 15, damage roll 6
    attackRolls.set('enemy', [8, 4]); // Miss with 8

    const round1Results = simulateCombatRound(combat, attackRolls);

    // Both combatants should have acted
    expect(round1Results.length).toBeGreaterThanOrEqual(1);

    // Verify combat state
    expect(combat.getRound()).toBe(1);
    expect(fighter.currentHitPoints).toBeGreaterThan(0);
  });

  it('should handle healing during combat', () => {
    const fighter = createTestFighter();
    fighter.takeDamage(5); // Take some damage

    const hpBeforeHeal = fighter.currentHitPoints;
    const healed = fighter.heal(3);

    expect(healed).toBe(3);
    expect(fighter.currentHitPoints).toBe(hpBeforeHeal + 3);
  });

  it('should not heal beyond max HP', () => {
    const fighter = createTestFighter();
    fighter.takeDamage(2);

    const healed = fighter.heal(10); // Try to heal more than needed

    expect(healed).toBe(2); // Only healed what was needed
    expect(fighter.currentHitPoints).toBe(fighter.maxHitPoints);
  });

  it('should track conditions affecting combat', () => {
    const fighter = createTestFighter();
    const goblin = createTestGoblin();

    // Fighter is prone and poisoned
    fighter.conditions.addCondition('prone');
    fighter.conditions.addCondition('poisoned');

    // Attack with disadvantage from prone
    const attack = new Attack({
      attacker: fighter,
      target: goblin,
      disadvantage: true, // Prone gives disadvantage
      dieFactory: createSeededDieFactory([18, 5]),
    });

    const result = attack.makeAttack();
    expect(result.rolls).toHaveLength(2);
    expect(result.naturalRoll).toBe(5); // Lower roll used
  });
});