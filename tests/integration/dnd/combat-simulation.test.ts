import { describe, it, expect } from 'vitest';
import {
  Character,
  AbilityScores,
  CharacterClass,
  Race,
  Background,
  Combat,
  Combatant,
  Conditions,
  Attack,
  Damage,
  Die,
  Weapon,
  Initiative,
} from '@mudnd/dnd-engine';

/**
 * Combatant wrapper for a Character in combat.
 * Implements the Combatant interface with conditions tracking.
 */
class CharacterCombatant implements Combatant {
  id: string;
  name: string;
  character: Character;
  conditions: Conditions;
  private _currentHitPoints: number;
  private _temporaryHitPoints: number = 0;

  constructor(character: Character) {
    this.id = character.name.toLowerCase().replace(/\s+/g, '-');
    this.name = character.name;
    this.character = character;
    this.conditions = new Conditions();
    this._currentHitPoints = character.maxHitPoints;
  }

  get dexterityModifier(): number {
    // Prone condition gives disadvantage but doesn't affect initiative modifier
    return this.character.initiative;
  }

  get armorClass(): number {
    let ac = this.character.armorClass;
    // Conditions could affect AC here if needed
    return ac;
  }

  get proficiencyBonus(): number {
    return this.character.proficiencyBonus;
  }

  get attackAbilityModifier(): number {
    // Use strength for melee attacks by default
    return this.character.getAbilityModifier('strength');
  }

  get maxHitPoints(): number {
    return this.character.maxHitPoints;
  }

  get currentHitPoints(): number {
    return this._currentHitPoints;
  }

  get temporaryHitPoints(): number {
    return this._temporaryHitPoints;
  }

  takeDamage(amount: number): number {
    let damage = amount;

    // Apply temporary HP first
    if (this._temporaryHitPoints > 0) {
      if (damage >= this._temporaryHitPoints) {
        damage -= this._temporaryHitPoints;
        this._temporaryHitPoints = 0;
      } else {
        this._temporaryHitPoints -= damage;
        return 0;
      }
    }

    this._currentHitPoints = Math.max(0, this._currentHitPoints - damage);
    return damage;
  }

  heal(amount: number): number {
    const healed = Math.min(amount, this.maxHitPoints - this._currentHitPoints);
    this._currentHitPoints += healed;
    return healed;
  }

  isAlive(): boolean {
    // In D&D 5e, at 0 HP you're unconscious but not dead
    // Death occurs at negative max HP (death saves not implemented here)
    return this._currentHitPoints >= 0;
  }

  isUnconscious(): boolean {
    return this._currentHitPoints === 0;
  }
}

/**
 * Creates a seeded die factory for deterministic testing.
 */
function createSeededDieFactory(rolls: number[]): () => Die {
  let index = 0;
  return () => {
    const die = new Die(20, () => {
      const roll = rolls[index % rolls.length];
      index++;
      return (roll - 1) / 20; // Convert roll to random value
    });
    return die;
  };
}

/**
 * Creates a seeded damage die factory for deterministic testing.
 */
function createSeededDamageDieFactory(rolls: number[]): () => Die {
  let index = 0;
  return (sides: number) => {
    const die = new Die(sides, () => {
      const roll = rolls[index % rolls.length];
      index++;
      return (roll - 1) / sides;
    });
    return die;
  };
}

describe('Combat Simulation Integration', () => {
  describe('Initiative and Turn Order', () => {
    it('should roll initiative and determine turn order', () => {
      // Create a level 5 Fighter
      const fighterScores = new AbilityScores({
        strength: 18,
        dexterity: 14,
        constitution: 16,
        intelligence: 10,
        wisdom: 12,
        charisma: 8,
      });

      const fighter = new Character({
        name: 'Thorin',
        class: CharacterClass.FIGHTER,
        race: Race.DWARF,
        background: Background.SOLDIER,
        abilityScores: fighterScores,
        level: 5,
      });

      // Create a Goblin
      const goblinScores = new AbilityScores({
        strength: 10,
        dexterity: 14,
        constitution: 12,
        intelligence: 10,
        wisdom: 10,
        charisma: 8,
      });

      const goblin = new Character({
        name: 'Goblin Warrior',
        class: CharacterClass.FIGHTER,
        race: Race.GOBLIN || Race.HALFLING, // Use HALFLING if GOBLIN doesn't exist
        background: Background.OUTLANDER,
        abilityScores: goblinScores,
        level: 1,
      });

      // Create combatants
      const fighterCombatant = new CharacterCombatant(fighter);
      const goblinCombatant = new CharacterCombatant(goblin);

      // Create combat encounter
      const combat = new Combat<CharacterCombatant>();

      // Add combatants with fixed initiative for deterministic testing
      combat.addCombatant(fighterCombatant, 15);
      combat.addCombatant(goblinCombatant, 12);

      // Check initiative order
      const order = combat.getOrder();
      expect(order).toHaveLength(2);
      expect(order[0].combatant.name).toBe('Thorin'); // Higher initiative
      expect(order[1].combatant.name).toBe('Goblin Warrior');
    });

    it('should handle initiative ties using dexterity modifier as tiebreaker', () => {
      const char1 = new Character({
        name: 'Fast Character',
        class: CharacterClass.ROGUE,
        race: Race.ELF,
        background: Background.CRIMINAL,
        abilityScores: new AbilityScores({ dexterity: 18 }), // +4 modifier
      });

      const char2 = new Character({
        name: 'Slow Character',
        class: CharacterClass.FIGHTER,
        race: Race.DWARF,
        background: Background.SOLDIER,
        abilityScores: new AbilityScores({ dexterity: 10 }), // +0 modifier
      });

      const combatant1 = new CharacterCombatant(char1);
      const combatant2 = new CharacterCombatant(char2);

      const combat = new Combat<CharacterCombatant>();

      // Same initiative, different DEX modifiers
      combat.addCombatant(combatant1, 15);
      combat.addCombatant(combatant2, 15);

      const order = combat.getOrder();
      expect(order[0].combatant.name).toBe('Fast Character'); // Higher DEX goes first
    });
  });

  describe('Attack Rolls', () => {
    it('should resolve attack roll vs AC correctly', () => {
      const attacker = new CharacterCombatant(
        new Character({
          name: 'Fighter',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores({ strength: 16 }), // +3 mod
          level: 5, // +3 proficiency
        })
      );

      const defender = new CharacterCombatant(
        new Character({
          name: 'Goblin',
          class: CharacterClass.FIGHTER,
          race: Race.HALFLING,
          background: Background.OUTLANDER,
          abilityScores: new AbilityScores({ dexterity: 14 }), // AC 12
        })
      );

      // Create attack with seeded die (rolls 15)
      const attack = new Attack({
        attacker,
        target: defender,
        weapon: 'Longsword',
        dieFactory: createSeededDieFactory([15]),
      });

      const result = attack.makeAttack();

      // Attack: 15 + 3 (prof) + 3 (STR) = 21 vs AC 12 = hit
      expect(result.naturalRoll).toBe(15);
      expect(result.roll).toBe(21);
      expect(result.hit).toBe(true);
    });

    it('should handle critical hits correctly', () => {
      const attacker = new CharacterCombatant(
        new Character({
          name: 'Fighter',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores({ strength: 16 }),
          level: 5,
        })
      );

      const defender = new CharacterCombatant(
        new Character({
          name: 'Dragon',
          class: CharacterClass.FIGHTER,
          race: Race.DRAGONBORN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores({ dexterity: 20 }), // High AC
          level: 10,
        })
      );

      // Roll a natural 20
      const attack = new Attack({
        attacker,
        target: defender,
        dieFactory: createSeededDieFactory([20]),
      });

      const result = attack.makeAttack();

      expect(result.naturalRoll).toBe(20);
      expect(result.criticalHit).toBe(true);
      expect(result.hit).toBe(true); // Natural 20 always hits
    });

    it('should handle critical misses correctly', () => {
      const attacker = new CharacterCombatant(
        new Character({
          name: 'Fighter',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores({ strength: 20 }),
          level: 20, // +6 proficiency
        })
      );

      const defender = new CharacterCombatant(
        new Character({
          name: 'Goblin',
          class: CharacterClass.FIGHTER,
          race: Race.HALFLING,
          background: Background.OUTLANDER,
          abilityScores: new AbilityScores({ dexterity: 8 }), // Low AC
        })
      );

      // Roll a natural 1
      const attack = new Attack({
        attacker,
        target: defender,
        dieFactory: createSeededDieFactory([1]),
      });

      const result = attack.makeAttack();

      expect(result.naturalRoll).toBe(1);
      expect(result.criticalMiss).toBe(true);
      expect(result.hit).toBe(false); // Natural 1 always misses
    });

    it('should apply advantage and disadvantage correctly', () => {
      const attacker = new CharacterCombatant(
        new Character({
          name: 'Fighter',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores({ strength: 16 }),
          level: 5,
        })
      );

      const defender = new CharacterCombatant(
        new Character({
          name: 'Target',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores(),
        })
      );

      // Advantage: roll twice, take higher (rolls 5 and 18)
      const attackAdvantage = new Attack({
        attacker,
        target: defender,
        advantage: true,
        dieFactory: createSeededDieFactory([5, 18]),
      });

      const resultAdvantage = attackAdvantage.makeAttack();
      expect(resultAdvantage.rolls).toHaveLength(2);
      expect(resultAdvantage.naturalRoll).toBe(18); // Higher roll used

      // Disadvantage: roll twice, take lower (rolls 18 and 5)
      const attackDisadvantage = new Attack({
        attacker,
        target: defender,
        disadvantage: true,
        dieFactory: createSeededDieFactory([18, 5]),
      });

      const resultDisadvantage = attackDisadvantage.makeAttack();
      expect(resultDisadvantage.rolls).toHaveLength(2);
      expect(resultDisadvantage.naturalRoll).toBe(5); // Lower roll used
    });
  });

  describe('Damage Rolls', () => {
    it('should calculate damage correctly', () => {
      // 1d8+3 damage (longsword with +3 STR)
      const damage = new Damage({
        dice: [{ count: 1, die: Die.d8 }],
        abilityModifier: 3,
        dieFactory: () => new Die(8, () => (5 - 1) / 8), // Roll a 5
      });

      const result = damage.calculate();

      expect(result.rolls).toEqual([5]);
      expect(result.modifier).toBe(3);
      expect(result.total).toBe(8); // 5 + 3
      expect(result.criticalHit).toBe(false);
    });

    it('should double dice on critical hit', () => {
      // 2d6+3 damage (greatsword with +3 STR), critical hit
      const damage = new Damage({
        dice: [{ count: 2, die: Die.d6 }],
        abilityModifier: 3,
        criticalHit: true,
        dieFactory: () => new Die(6, () => (4 - 1) / 6), // Always roll 4
      });

      const result = damage.calculate();

      // Critical doubles dice: 2d6 * 2 = 4d6
      expect(result.rolls).toHaveLength(4);
      expect(result.rolls).toEqual([4, 4, 4, 4]);
      expect(result.breakdown.diceTotal).toBe(16);
      expect(result.modifier).toBe(3);
      expect(result.total).toBe(19); // 16 + 3
      expect(result.criticalHit).toBe(true);
    });

    it('should apply resistance correctly', () => {
      const damage = new Damage({
        dice: [{ count: 1, die: Die.d8 }],
        abilityModifier: 3,
        resistance: true,
        dieFactory: () => new Die(8, () => (6 - 1) / 8), // Roll 6
      });

      const result = damage.calculate();

      // 6 + 3 = 9, halved = 4 (rounded down)
      expect(result.breakdown.subtotal).toBe(9);
      expect(result.resistance).toBe(true);
      expect(result.total).toBe(4);
    });

    it('should apply vulnerability correctly', () => {
      const damage = new Damage({
        dice: [{ count: 1, die: Die.d8 }],
        abilityModifier: 3,
        vulnerability: true,
        dieFactory: () => new Die(8, () => (6 - 1) / 8), // Roll 6
      });

      const result = damage.calculate();

      // 6 + 3 = 9, doubled = 18
      expect(result.breakdown.subtotal).toBe(9);
      expect(result.vulnerability).toBe(true);
      expect(result.total).toBe(18);
    });

    it('should apply immunity correctly', () => {
      const damage = new Damage({
        dice: [{ count: 1, die: Die.d8 }],
        abilityModifier: 3,
        immunity: true,
        dieFactory: () => new Die(8, () => (6 - 1) / 8), // Roll 6
      });

      const result = damage.calculate();

      expect(result.rolls).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.immunity).toBe(true);
    });
  });

  describe('Conditions', () => {
    it('should apply condition effects on attack rolls', () => {
      const combatant = new CharacterCombatant(
        new Character({
          name: 'Test',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores({ strength: 16 }),
        })
      );

      // No conditions
      expect(combatant.conditions.hasAttackDisadvantage()).toBe(false);
      expect(combatant.conditions.hasAttackAdvantage()).toBe(false);

      // Apply poisoned condition
      combatant.conditions.addCondition('poisoned');
      expect(combatant.conditions.hasAttackDisadvantage()).toBe(true);

      // Apply invisible condition (gives advantage)
      combatant.conditions.addCondition('invisible');
      expect(combatant.conditions.hasAttackAdvantage()).toBe(true);
    });

    it('should apply condition effects on defense', () => {
      const combatant = new CharacterCombatant(
        new Character({
          name: 'Test',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores(),
        })
      );

      // Prone gives disadvantage to attacks against (per implementation)
      // and disadvantage on own attacks
      combatant.conditions.addCondition('prone');
      expect(combatant.conditions.hasDefenseDisadvantage()).toBe(true);
      expect(combatant.conditions.hasAttackDisadvantage()).toBe(true);

      // Invisible gives disadvantage to attacks against
      combatant.conditions.addCondition('invisible');
      expect(combatant.conditions.hasDefenseDisadvantage()).toBe(true);
      expect(combatant.conditions.hasAttackAdvantage()).toBe(true); // Invisible gives advantage on attacks
    });

    it('should track multiple conditions', () => {
      const combatant = new CharacterCombatant(
        new Character({
          name: 'Test',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores(),
        })
      );

      combatant.conditions.addCondition('prone');
      combatant.conditions.addCondition('poisoned');
      combatant.conditions.addCondition('frightened');

      const allConditions = combatant.conditions.getAllConditions();
      expect(allConditions).toHaveLength(3);
      expect(combatant.conditions.hasCondition('prone')).toBe(true);
      expect(combatant.conditions.hasCondition('poisoned')).toBe(true);
      expect(combatant.conditions.hasCondition('frightened')).toBe(true);

      // Remove a condition
      combatant.conditions.removeCondition('poisoned');
      expect(combatant.conditions.hasCondition('poisoned')).toBe(false);
      expect(combatant.conditions.getAllConditions()).toHaveLength(2);
    });

    it('should handle exhaustion levels', () => {
      const combatant = new CharacterCombatant(
        new Character({
          name: 'Test',
          class: CharacterClass.FIGHTER,
          race: Race.HUMAN,
          background: Background.SOLDIER,
          abilityScores: new AbilityScores(),
        })
      );

      // Exhaustion level 1
      combatant.conditions.addCondition('exhausted', 1);
      const exhausted = combatant.conditions.getCondition('exhausted');
      expect(exhausted?.level).toBe(1);

      // Increase exhaustion
      combatant.conditions.addCondition('exhausted', 3);
      expect(combatant.conditions.getCondition('exhausted')?.level).toBe(3);
      expect(combatant.conditions.hasAttackDisadvantage()).toBe(true); // Level 3+
      expect(combatant.conditions.hasSavingThrowDisadvantage()).toBe(true);

      // Exhaustion level 6 = death
      combatant.conditions.addCondition('exhausted', 6);
      expect(combatant.conditions.getCondition('exhausted')?.isDead).toBe(true);
    });
  });

  describe('Full Combat Simulation', () => {
    it('should simulate a complete combat encounter', () => {
      // Create a level 5 Fighter
      const fighter = new Character({
        name: 'Thorin Ironforge',
        class: CharacterClass.FIGHTER,
        race: Race.DWARF,
        background: Background.SOLDIER,
        abilityScores: new AbilityScores({
          strength: 18, // +4 modifier (16+2 from Dwarf not applicable, wait - Dwarf gives CON bonus)
          dexterity: 14,
          constitution: 16,
          intelligence: 10,
          wisdom: 12,
          charisma: 8,
        }),
        level: 5,
      });

      // Create a Goblin
      const goblin = new Character({
        name: 'Goblin Scout',
        class: CharacterClass.ROGUE,
        race: Race.HALFLING, // Using HALFLING as proxy for Goblin
        background: Background.CRIMINAL,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 16, // +3 modifier
          constitution: 12,
          intelligence: 10,
          wisdom: 10,
          charisma: 8,
        }),
        level: 1,
      });

      // Create combatants
      const fighterCombatant = new CharacterCombatant(fighter);
      const goblinCombatant = new CharacterCombatant(goblin);

      // Fighter: STR 18 = +4, proficiency +3, attack modifier = +7
      // Goblin: DEX 16 = +3, Halfling gives +2 DEX, so DEX 18 = +4 modifier
      // AC = 10 + 4 = 14 (unarmored)

      expect(fighterCombatant.proficiencyBonus).toBe(3); // Level 5
      expect(fighterCombatant.attackAbilityModifier).toBe(4); // STR 18

      // Verify Goblin AC
      // HALFLING gives +2 DEX, so total DEX = 18, modifier = +4
      // AC = 10 + 4 = 14
      expect(goblinCombatant.armorClass).toBe(14);

      // Create combat
      const combat = new Combat<CharacterCombatant>();
      combat.addCombatant(fighterCombatant, 18); // Fixed initiative
      combat.addCombatant(goblinCombatant, 14);

      // Verify initiative order
      const order = combat.getOrder();
      expect(order[0].combatant.name).toBe('Thorin Ironforge');
      expect(order[1].combatant.name).toBe('Goblin Scout');

      // Verify starting state
      expect(combat.getRound()).toBe(1);
      expect(combat.getCurrentCombatant()?.name).toBe('Thorin Ironforge');

      // Fighter attacks Goblin (rolls 15, which hits AC 14)
      const attack = new Attack({
        attacker: fighterCombatant,
        target: goblinCombatant,
        weapon: 'Longsword',
        dieFactory: createSeededDieFactory([15]),
      });

      const attackResult = attack.makeAttack();
      expect(attackResult.hit).toBe(true);

      // Calculate damage (1d8+4, roll 6)
      const damage = new Damage({
        dice: [{ count: 1, die: Die.d8 }],
        abilityModifier: 4,
        dieFactory: () => new Die(8, () => (6 - 1) / 8),
      });

      const damageResult = damage.calculate();
      expect(damageResult.total).toBe(10); // 6 + 4

      // Apply damage to Goblin
      goblinCombatant.takeDamage(damageResult.total);
      // Goblin HP is 8 (d8) + 1 (CON mod) = 9, after 10 damage = 0 (clamped)
      expect(goblinCombatant.currentHitPoints).toBe(0);

      // Advance turn
      combat.nextTurn();
      expect(combat.getCurrentCombatant()?.name).toBe('Goblin Scout');

      // Goblin attacks Fighter (rolls 8, which misses)
      // Fighter AC with DEX 14: 10 + 2 = 12 (assuming no armor)
      // But Fighter might have better AC - let's check
      // Dwarf: CON bonus, no DEX bonus, AC = 10 + 2 (DEX) = 12

      // Continue combat simulation...
      // Advance round
      combat.nextTurn();
      expect(combat.getRound()).toBe(2);
      expect(combat.getCurrentCombatant()?.name).toBe('Thorin Ironforge');
    });

    it('should track HP and conditions throughout combat', () => {
      const character = new Character({
        name: 'Test Hero',
        class: CharacterClass.FIGHTER,
        race: Race.HUMAN,
        background: Background.SOLDIER,
        abilityScores: new AbilityScores({ constitution: 14 }),
        level: 1,
      });

      const combatant = new CharacterCombatant(character);

      // Verify initial state
      expect(combatant.maxHitPoints).toBe(12); // 10 + 2 CON mod
      expect(combatant.currentHitPoints).toBe(12);
      expect(combatant.isAlive()).toBe(true);

      // Take damage
      combatant.takeDamage(5);
      expect(combatant.currentHitPoints).toBe(7);
      expect(combatant.isAlive()).toBe(true);

      // Take more damage, going to 0 HP
      combatant.takeDamage(7);
      expect(combatant.currentHitPoints).toBe(0);
      expect(combatant.isAlive()).toBe(true); // Still alive at 0 HP (unconscious)
      expect(combatant.isUnconscious()).toBe(true);

      // Heal
      combatant.heal(4);
      expect(combatant.currentHitPoints).toBe(4);
      expect(combatant.isUnconscious()).toBe(false);

      // Apply condition
      combatant.conditions.addCondition('prone');
      expect(combatant.conditions.hasCondition('prone')).toBe(true);
    });
  });

  describe('Combat State Serialization', () => {
    it('should serialize and restore combat state', () => {
      const char1 = new Character({
        name: 'Hero',
        class: CharacterClass.FIGHTER,
        race: Race.HUMAN,
        background: Background.SOLDIER,
        abilityScores: new AbilityScores({ dexterity: 14 }),
      });

      const char2 = new Character({
        name: 'Villain',
        class: CharacterClass.ROGUE,
        race: Race.HALFLING,
        background: Background.CRIMINAL,
        abilityScores: new AbilityScores({ dexterity: 16 }),
      });

      const combatant1 = new CharacterCombatant(char1);
      const combatant2 = new CharacterCombatant(char2);

      const combat = new Combat<CharacterCombatant>();
      combat.addCombatant(combatant1, 15);
      combat.addCombatant(combatant2, 12);

      // Get initial state
      const initialState = combat.getState();
      expect(initialState.round).toBe(1);
      expect(initialState.order).toHaveLength(2);

      // Advance combat
      combat.nextTurn();
      combat.nextTurn();

      // Check state after advancement
      const advancedState = combat.getState();
      expect(advancedState.round).toBe(2);

      // Reset and verify
      combat.reset();
      const resetState = combat.getState();
      expect(resetState.round).toBe(1);
    });
  });

  describe('Weapons and Equipment Integration', () => {
    it('should use weapon properties in combat', () => {
      // Verify weapon properties exist
      expect(Weapon.LONGSWORD.isFinesse()).toBe(false);
      expect(Weapon.LONGSWORD.hasProperty('versatile')).toBe(true);
      expect(Weapon.RAPIER.isFinesse()).toBe(true);
      expect(Weapon.GREATSWORD.isTwoHanded()).toBe(true);

      // Verify weapon damage
      expect(Weapon.LONGSWORD.damage.dice).toBe('1d8');
      expect(Weapon.LONGSWORD.damage.type).toBe('slashing');
      expect(Weapon.GREATSWORD.damage.dice).toBe('2d6');
    });

    it('should calculate damage with different weapons', () => {
      // Longsword one-handed: 1d8+3
      const longswordDamage = new Damage({
        dice: [{ count: 1, die: Die.d8 }],
        abilityModifier: 3,
        dieFactory: () => new Die(8, () => (5 - 1) / 8),
      });
      expect(longswordDamage.calculate().total).toBe(8); // 5 + 3

      // Greatsword two-handed: 2d6+3
      const greatswordDamage = new Damage({
        dice: [{ count: 2, die: Die.d6 }],
        abilityModifier: 3,
        dieFactory: () => new Die(6, () => (4 - 1) / 6),
      });
      const greatswordResult = greatswordDamage.calculate();
      expect(greatswordResult.rolls).toHaveLength(2);
      expect(greatswordResult.rolls).toEqual([4, 4]);
      expect(greatswordResult.total).toBe(11); // 4+4 + 3
    });
  });
});