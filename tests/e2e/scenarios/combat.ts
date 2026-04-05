/**
 * Test scenario helpers for Combat E2E tests.
 * Provides utilities for creating test combat encounters, characters, and scenarios.
 */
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
  Initiative,
} from '@mudnd/dnd-engine';

/**
 * Combatant wrapper for a Character in combat.
 * Implements the Combatant interface with conditions tracking.
 */
export class TestCombatant implements Combatant {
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
    return this.character.initiative;
  }

  get armorClass(): number {
    let ac = this.character.armorClass;
    return ac;
  }

  get proficiencyBonus(): number {
    return this.character.proficiencyBonus;
  }

  get attackAbilityModifier(): number {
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

  addTemporaryHitPoints(amount: number): number {
    this._temporaryHitPoints = Math.max(this._temporaryHitPoints, amount);
    return this._temporaryHitPoints;
  }

  isAlive(): boolean {
    return this._currentHitPoints >= 0;
  }

  isUnconscious(): boolean {
    return this._currentHitPoints === 0;
  }

  reset(): void {
    this._currentHitPoints = this.maxHitPoints;
    this._temporaryHitPoints = 0;
    this.conditions = new Conditions();
  }
}

/**
 * Creates a seeded die factory for deterministic testing.
 */
export function createSeededDieFactory(rolls: number[]): () => Die {
  let index = 0;
  return () => {
    const die = new Die(20, () => {
      const roll = rolls[index % rolls.length];
      index++;
      return (roll - 1) / 20;
    });
    return die;
  };
}

/**
 * Creates a seeded damage die factory for deterministic testing.
 */
export function createSeededDamageDieFactory(rolls: number[]): (sides: number) => Die {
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

/**
 * Creates a damage factory for deterministic testing.
 * This returns the Damage class directly with a seeded die factory.
 */
export function createSeededDamage(rolls: number[], abilityModifier: number, criticalHit: boolean = false): Damage {
  const dieFactory = createSeededDamageDieFactory(rolls);
  const diceCount = criticalHit ? 2 : 1;
  return new Damage({
    dice: [{ count: diceCount, die: Die.d8 }],
    abilityModifier,
    criticalHit,
    dieFactory,
  });
}

/**
 * Creates a test Fighter character.
 */
export function createTestFighter(options?: {
  name?: string;
  level?: number;
  strength?: number;
  dexterity?: number;
  constitution?: number;
}): TestCombatant {
  const fighter = new Character({
    name: options?.name ?? 'Test Fighter',
    class: CharacterClass.FIGHTER,
    race: Race.HUMAN,
    background: Background.SOLDIER,
    abilityScores: new AbilityScores({
      strength: options?.strength ?? 16,
      dexterity: options?.dexterity ?? 14,
      constitution: options?.constitution ?? 16,
      intelligence: 10,
      wisdom: 12,
      charisma: 8,
    }),
    level: options?.level ?? 1,
  });

  return new TestCombatant(fighter);
}

/**
 * Creates a test Goblin enemy character.
 */
export function createTestGoblin(options?: {
  name?: string;
  level?: number;
}): TestCombatant {
  const goblin = new Character({
    name: options?.name ?? 'Goblin Warrior',
    class: CharacterClass.FIGHTER,
    race: Race.HALFLING, // Using Halfling as proxy
    background: Background.OUTLANDER,
    abilityScores: new AbilityScores({
      strength: 10,
      dexterity: 14,
      constitution: 12,
      intelligence: 10,
      wisdom: 10,
      charisma: 8,
    }),
    level: options?.level ?? 1,
  });

  return new TestCombatant(goblin);
}

/**
 * Creates a test Wizard character.
 */
export function createTestWizard(options?: {
  name?: string;
  level?: number;
  intelligence?: number;
  constitution?: number;
}): TestCombatant {
  const wizard = new Character({
    name: options?.name ?? 'Test Wizard',
    class: CharacterClass.WIZARD,
    race: Race.ELF,
    background: Background.SAGE,
    abilityScores: new AbilityScores({
      strength: 8,
      dexterity: 14,
      constitution: options?.constitution ?? 14,
      intelligence: options?.intelligence ?? 16,
      wisdom: 12,
      charisma: 10,
    }),
    level: options?.level ?? 1,
  });

  return new TestCombatant(wizard);
}

/**
 * Creates a test Rogue character.
 */
export function createTestRogue(options?: {
  name?: string;
  level?: number;
  dexterity?: number;
}): TestCombatant {
  const rogue = new Character({
    name: options?.name ?? 'Test Rogue',
    class: CharacterClass.ROGUE,
    race: Race.HALFLING,
    background: Background.CRIMINAL,
    abilityScores: new AbilityScores({
      strength: 8,
      dexterity: options?.dexterity ?? 16,
      constitution: 12,
      intelligence: 14,
      wisdom: 12,
      charisma: 10,
    }),
    level: options?.level ?? 1,
  });

  return new TestCombatant(rogue);
}

/**
 * Creates a test combat encounter with specified combatants.
 */
export function createTestCombat(
  combatants: Array<{ combatant: TestCombatant; initiative?: number }>
): Combat<TestCombatant> {
  const combat = new Combat<TestCombatant>();

  for (const { combatant, initiative } of combatants) {
    combat.addCombatant(combatant, initiative);
  }

  return combat;
}

/**
 * Creates a simple test encounter: one Fighter vs one Goblin.
 */
export function createSimpleEncounter(): {
  combat: Combat<TestCombatant>;
  fighter: TestCombatant;
  goblin: TestCombatant;
} {
  const fighter = createTestFighter();
  const goblin = createTestGoblin();

  const combat = new Combat<TestCombatant>();
  combat.addCombatant(fighter, 15);
  combat.addCombatant(goblin, 10);

  return { combat, fighter, goblin };
}

/**
 * Creates a party vs multiple enemies encounter.
 */
export function createPartyEncounter(enemyCount: number = 3): {
  combat: Combat<TestCombatant>;
  party: TestCombatant[];
  enemies: TestCombatant[];
} {
  const party: TestCombatant[] = [
    createTestFighter({ name: 'Fighter' }),
    createTestRogue({ name: 'Rogue' }),
    createTestWizard({ name: 'Wizard' }),
  ];

  const enemies: TestCombatant[] = [];
  for (let i = 0; i < enemyCount; i++) {
    enemies.push(createTestGoblin({ name: `Goblin ${i + 1}` }));
  }

  const combat = new Combat<TestCombatant>();

  // Add party members with fixed initiative
  combat.addCombatant(party[0], 18);
  combat.addCombatant(party[1], 15);
  combat.addCombatant(party[2], 12);

  // Add enemies with fixed initiative
  for (let i = 0; i < enemies.length; i++) {
    combat.addCombatant(enemies[i], 10 - i);
  }

  return { combat, party, enemies };
}

/**
 * Executes an attack and returns the result.
 */
export function executeAttack(
  attacker: TestCombatant,
  target: TestCombatant,
  rolls: number[],
  damageRolls?: number[]
): {
  attackResult: ReturnType<Attack['makeAttack']>;
  damageResult: ReturnType<Damage['calculate']> | null;
  totalDamage: number;
} {
  const attack = new Attack({
    attacker,
    target,
    weapon: 'Longsword',
    dieFactory: createSeededDieFactory(rolls),
  });

  const attackResult = attack.makeAttack();

  let damageResult: ReturnType<Damage['calculate']> | null = null;
  let totalDamage = 0;

  if (attackResult.hit) {
    const damageRollsToUse = damageRolls ?? [6]; // Default damage roll
    const damageDieFactory = createSeededDamageDieFactory(damageRollsToUse);
    const damage = new Damage({
      dice: [{ count: attackResult.criticalHit ? 2 : 1, die: Die.d8 }],
      abilityModifier: attacker.character.getAbilityModifier('strength'),
      criticalHit: attackResult.criticalHit,
      dieFactory: damageDieFactory,
    });

    damageResult = damage.calculate();
    totalDamage = damageResult.total;

    // Apply damage
    target.takeDamage(totalDamage);
  }

  return { attackResult, damageResult, totalDamage };
}

/**
 * Simulates a complete combat round.
 */
export function simulateCombatRound(
  combat: Combat<TestCombatant>,
  attackRolls: Map<string, number[]>
): Array<{
  attackerName: string;
  targetName: string;
  hit: boolean;
  damage: number;
}> {
  const results: Array<{
    attackerName: string;
    targetName: string;
    hit: boolean;
    damage: number;
  }> = [];

  const order = combat.getOrder();

  for (const entry of order) {
    const attacker = entry.combatant as TestCombatant;
    if (!attacker.isAlive()) continue;

    // Find a target (simple AI: attack first alive enemy)
    let target: TestCombatant | null = null;
    for (const targetEntry of order) {
      const potentialTarget = targetEntry.combatant as TestCombatant;
      if (potentialTarget.id !== attacker.id && potentialTarget.isAlive()) {
        target = potentialTarget;
        break;
      }
    }

    if (!target) continue;

    // Get rolls for this attacker
    const rolls = attackRolls.get(attacker.id) ?? [10];
    const { attackResult, totalDamage } = executeAttack(attacker, target, rolls);

    results.push({
      attackerName: attacker.name,
      targetName: target.name,
      hit: attackResult.hit,
      damage: totalDamage,
    });
  }

  return results;
}

/**
 * Awards XP for defeating enemies.
 */
export function calculateEncounterXP(
  partyLevel: number,
  enemyCount: number,
  enemyCR: number = 0.25
): number {
  // Simple XP calculation based on CR
  const crToXP: Record<number, number> = {
    0: 10,
    0.25: 50,
    0.5: 100,
    1: 200,
    2: 450,
    3: 700,
    4: 1100,
    5: 1800,
  };

  const baseXP = crToXP[enemyCR] ?? 50;
  return baseXP * enemyCount;
}