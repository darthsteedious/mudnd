# D&D 5e Rules Implementation

This document describes the D&D 5e rules implemented in the `dnd-engine` package, including simplifications and specific adaptations for the MUD environment.

## Simplified Currency

### GP Only System

The game uses a simplified currency system with Gold Pieces (GP) only:

```typescript
// No copper, silver, electrum, or platinum tracking
interface Currency {
  gold: number;
}
```

**Why:** Currency conversion between CP, SP, EP, GP, and PP adds complexity without meaningful gameplay benefit in a text-based MUD. All prices are expressed in GP.

**Implementation:**
- Items have `value?: number` in GP
- Players track gold only
- Shop transactions use GP directly

## Ability Scores

### Six Core Abilities

```typescript
type Ability = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';

const ABILITIES: Ability[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
```

### Score Range and Modifiers

```typescript
// Scores range from 1 to 30
// Modifier formula: Math.floor((score - 10) / 2)

static modifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

// Example values:
// Score 8 → Modifier -1
// Score 10 → Modifier 0
// Score 14 → Modifier +2
// Score 18 → Modifier +4
// Score 20 → Modifier +5
```

### Score Constraints

```typescript
setScore(ability: Ability, value: number): void {
  if (value < 1) throw new Error('Ability score must be at least 1');
  if (value > 30) throw new Error('Ability score cannot exceed 30');
  this.scores.set(ability, value);
}
```

### Point-Buy System

```typescript
static pointBuyCost(score: number): number {
  if (score < 8) return 0;
  if (score > 15) return (score - 15) * 3 + 9;
  const costs: Record<number, number> = {
    8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9
  };
  return costs[score] ?? 0;
}

// Point-buy total for validation
pointBuyTotal(): number {
  return ABILITIES.reduce((sum, ability) =>
    sum + AbilityScores.pointBuyCost(this.getScore(ability)), 0);
}
```

**Standard Point-Buy Rules:**
- Total budget: 27 points
- Minimum score: 8 (costs 0)
- Maximum score before racial bonuses: 15 (costs 9)

### Standard Array

```typescript
// Alternative to point-buy
const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
// Assign to abilities in any order
```

## Character Creation

### Character Class

```typescript
interface CharacterOptions {
  name: string;
  class: CharacterClass;
  race: Race;
  background: Background;
  abilityScores: AbilityScores;
  level?: number;
  experience?: number;
}
```

### Available Classes

| Class | Hit Die | Primary Ability | Saving Throws | Features |
|-------|---------|-----------------|---------------|----------|
| Barbarian | d12 | Strength | STR, CON | Rage, Unarmored Defense |
| Bard | d8 | Charisma | DEX, CHA | Spellcasting, Bardic Inspiration |
| Cleric | d8 | Wisdom | WIS, CHA | Spellcasting, Channel Divinity |
| Druid | d8 | Wisdom | INT, WIS | Spellcasting, Wild Shape |
| Fighter | d10 | Strength/Dex | STR, CON | Fighting Style, Second Wind |
| Monk | d8 | Dexterity/Wisdom | STR, DEX | Unarmored Defense, Martial Arts |
| Paladin | d10 | Strength | WIS, CHA | Divine Smite, Lay on Hands |
| Ranger | d10 | Dexterity | STR, DEX | Favored Enemy, Natural Explorer |
| Rogue | d8 | Dexterity | DEX, INT | Sneak Attack, Cunning Action |
| Sorcerer | d6 | Charisma | CON, CHA | Spellcasting, Sorcery Points |
| Warlock | d8 | Charisma | WIS, CHA | Pact Magic, Eldritch Invocations |
| Wizard | d6 | Intelligence | INT, WIS | Spellcasting, Arcane Recovery |

### Available Races

| Race | Ability Bonuses | Skill Proficiencies |
|------|-----------------|---------------------|
| Human | +1 to all | Any one |
| Elf (High Elf) | DEX +2, INT +1 | Perception |
| Dwarf | CON +2, WIS +1 | - |
| Halfling | DEX +2, CHA +1 | Lucky |
| Dragonborn | STR +2, CHA +1 | - |
| Gnome | INT +2, CON +1 | - |
| Half-Elf | CHA +2, two +1 | Two skills |
| Half-Orc | STR +2, CON +1 | Intimidation |
| Tiefling | CHA +2, INT +1 | - |

### Available Backgrounds

| Background | Skill Proficiencies | Feature |
|------------|---------------------|---------|
| Acolyte | Insight, Religion | Shelter of the Faithful |
| Criminal | Deception, Stealth | Criminal Contact |
| Folk Hero | Animal Handling, Survival | Rustic Hospitality |
| Noble | History, Persuasion | Position of Privilege |
| Sage | Arcana, History | Researcher |
| Soldier | Athletics, Intimidation | Military Rank |
| Outlander | Survival, Athletics | Wanderer |
| Entertainer | Acrobatics, Performance | By Popular Demand |
| Charlatan | Deception, Sleight of Hand | False Identity |
| Guild Artisan | Insight, Persuasion | Guild Membership |

### Character Creation Flow

1. Choose name
2. Choose race (applies ability bonuses)
3. Choose class (determines hit dice, saving throws, features)
4. Choose background (grants skill proficiencies, feature)
5. Assign ability scores (point-buy or standard array)
6. Calculate derived stats (HP, AC, initiative, speed)

## Proficiency

### Proficiency Bonus

```typescript
static proficiencyBonus(level: number): number {
  return Math.ceil(level / 4) + 1;
}

// Level 1-4: +2
// Level 5-8: +3
// Level 9-12: +4
// Level 13-16: +5
// Level 17-20: +6
```

### Skill Proficiencies

```typescript
// Skill to ability mapping
const SKILL_ABILITIES: Record<string, Ability> = {
  'Acrobatics': 'dexterity',
  'Animal Handling': 'wisdom',
  'Arcana': 'intelligence',
  'Athletics': 'strength',
  'Deception': 'charisma',
  'History': 'intelligence',
  'Insight': 'wisdom',
  'Intimidation': 'charisma',
  'Investigation': 'intelligence',
  'Medicine': 'wisdom',
  'Nature': 'intelligence',
  'Perception': 'wisdom',
  'Performance': 'charisma',
  'Persuasion': 'charisma',
  'Religion': 'intelligence',
  'Sleight of Hand': 'dexterity',
  'Stealth': 'dexterity',
  'Survival': 'wisdom'
};
```

### Skill Modifier Calculation

```typescript
getSkillModifier(skill: string): number {
  const ability = SKILL_ABILITIES[skill] ?? 'intelligence';
  const modifier = this.getAbilityModifier(ability);
  const prof = this.proficiencies.get('skill', skill);

  if (prof) {
    return modifier + (this.proficiencyBonus * prof.bonusMultiplier);
    // Expertise doubles proficiency bonus: bonusMultiplier = 2
  }
  return modifier;
}
```

## Combat Flow

### Initiative

```typescript
class Initiative<T extends InitiativeCombatant> {
  addCombatant(combatant: T, initiative?: number): void {
    // Roll d20 + DEX if no initiative provided
    const roll = initiative ?? new Die(20).roll() + combatant.dexterityModifier;
    // Sort by initiative (descending), then by DEX modifier (descending)
  }

  nextTurn(): InitiativeEntry<T> | undefined {
    // Advances turn order, cycles back at end of round
    // Increments round counter when returning to first combatant
  }
}
```

### Initiative Order

1. Roll d20 + DEX modifier for each combatant
2. Sort by initiative (highest first)
3. Ties broken by DEX modifier (higher wins)
4. Further ties broken by roll-off

### Attack Rolls

```typescript
interface AttackResult {
  attacker: Attacker;
  target: Target;
  weapon?: string;
  rolls: number[];           // Natural die rolls
  naturalRoll: number;        // Die roll used (higher for advantage)
  roll: number;              // Total attack roll
  proficiencyBonus: number;
  abilityModifier: number;
  targetAC: number;
  hit: boolean;
  criticalHit: boolean;       // Natural 20
  criticalMiss: boolean;      // Natural 1
  advantage: boolean;
  disadvantage: boolean;
}
```

### Attack Roll Formula

```
Attack Roll = d20 + Proficiency Bonus + Ability Modifier

Where Ability Modifier depends on weapon type:
- Melee weapons: STR modifier
- Finesse weapons: STR or DEX (player's choice)
- Ranged weapons: DEX modifier
- Thrown weapons: DEX for ranged, STR for melee
```

### Advantage/Disadvantage

```typescript
makeAttack(): AttackResult {
  let rolls: number[];
  let naturalRoll: number;

  if (this.advantage || this.disadvantage) {
    // Roll twice
    const roll1 = die.roll();
    const roll2 = die.roll();
    rolls = [roll1, roll2];
    naturalRoll = this.advantage ? Math.max(roll1, roll2) : Math.min(roll1, roll2);
  } else {
    // Single roll
    naturalRoll = die.roll();
    rolls = [naturalRoll];
  }

  // Check for critical hit/miss on ANY roll (not just the used one)
  const isCriticalHit = rolls.includes(20);
  const isCriticalMiss = rolls.includes(1);

  // Calculate total
  const totalRoll = naturalRoll + this.attacker.proficiencyBonus + this.attacker.attackAbilityModifier;

  // Determine hit/miss
  let hit: boolean;
  if (isCriticalMiss) {
    hit = false;  // Natural 1 always misses
  } else if (isCriticalHit) {
    hit = true;   // Natural 20 always hits
  } else {
    hit = totalRoll >= this.target.armorClass;
  }
}
```

### Critical Hits

```typescript
// Natural 20 on attack roll
// Double the damage dice (not modifiers)
// Example: Longsword (d8) critical = 2d8 + STR modifier
```

### Armor Class

```typescript
get armorClass(): number {
  // Unarmored defense
  if (this.class.name === 'Monk') {
    return 10 + this.getAbilityModifier('dexterity') + this.getAbilityModifier('wisdom');
  }
  if (this.class.name === 'Barbarian') {
    return 10 + this.getAbilityModifier('dexterity') + this.getAbilityModifier('constitution');
  }
  // Default: DEX modifier to base AC
  return 10 + this.getAbilityModifier('dexterity');
}
```

### Hit Points

```typescript
get maxHitPoints(): number {
  const conMod = this.getAbilityModifier('constitution');
  return this.class.hitPointsAtLevel1(conMod);
}

// Level 1: Max hit die + CON modifier
// Each level: Hit die (or average) + CON modifier
```

## Damage

### Damage Types

```typescript
type DamageType =
  | 'bludgeoning' | 'piercing' | 'slashing'  // Physical
  | 'acid' | 'cold' | 'fire' | 'lightning'   // Elemental
  | 'thunder' | 'poison'                     // Energy
  | 'radiant' | 'necrotic'                   // Divine
  | 'psychic' | 'force';                      // Magical
```

### Damage Calculation

```typescript
interface DamageResult {
  total: number;
  rolls: number[];
  modifier: number;
  type: DamageType;
  critical: boolean;
}

// Formula: [Weapon dice] + Ability Modifier
// Critical: Double dice, not modifier
```

### Resistance/Vulnerability

```typescript
// Resistance: Half damage
// Vulnerability: Double damage
// Immunity: No damage

calculateDamage(baseDamage: number, resistance?: boolean, vulnerability?: boolean): number {
  let damage = baseDamage;
  if (resistance) damage = Math.floor(damage / 2);
  if (vulnerability) damage = damage * 2;
  return damage;
}
```

## Conditions

### Available Conditions

```typescript
type Condition =
  | 'blinded'      // Auto-fail sight checks, attacks against have advantage
  | 'charmed'      // Can't attack charmer, charmer has advantage on social checks
  | 'deafened'     // Auto-fail hearing checks
  | 'frightened'   // Disadvantage on attacks while source is in line of sight
  | 'grappled'     // Speed becomes 0, can't move
  | 'incapacitated' // Can't take actions or reactions
  | 'invisible'    // Can't be seen, attacks against have disadvantage
  | 'paralyzed'    // Incapacitated + auto-fail STR/DEX saves, attacks against crit
  | 'petrified'    // Incapacitated + resistant to all damage
  | 'poisoned'     // Disadvantage on attacks and ability checks
  | 'prone'        // Crawling movement, disadvantage on melee attacks
  | 'restrained'   // Speed becomes 0, attacks have disadvantage
  | 'stunned'      // Incapacitated + auto-fail STR/DEX saves
  | 'unconscious'; // Incapacitated + prone + paralyzed
```

### Conditions Class

```typescript
class Conditions {
  private conditions: Map<Condition, { source?: string; duration?: number }>;

  has(condition: Condition): boolean;
  add(condition: Condition, options?: { source?: string; duration?: number }): void;
  remove(condition: Condition): boolean;
  clear(): void;

  // Tick down durations
  tick(): void;
}
```

## Saving Throws

### Saving Throw Formula

```typescript
getSavingThrow(ability: Ability): number {
  const modifier = this.getAbilityModifier(ability);
  const prof = this.proficiencies.get('savingThrow', ability);

  if (prof) {
    return modifier + this.proficiencyBonus;
  }
  return modifier;
}
```

### Difficulty Class (DC)

```typescript
// Standard DC calculation for spells/features
// DC = 8 + Proficiency Bonus + Spellcasting Ability Modifier
const spellDC = 8 + caster.proficiencyBonus + caster.getAbilityModifier(spellcastingAbility);
```

## Spell Slots

### Full Caster Progression

```typescript
// Levels 1-20 spell slots by level
const FULL_CASTER_SLOTS = {
  1: [2, 0, 0, 0, 0, 0, 0, 0, 0],   // Level 1: 2 slots
  3: [4, 2, 0, 0, 0, 0, 0, 0, 0],   // Level 3: 4x 1st, 2x 2nd
  5: [4, 3, 2, 0, 0, 0, 0, 0, 0],   // Level 5: 4x 1st, 3x 2nd, 2x 3rd
  11: [4, 3, 3, 3, 2, 1, 0, 0, 0],  // Level 11: + 6th level
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],  // Level 17: + 7th, 8th, 9th
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1]   // Level 20: Max slots
};
```

### Half Caster Progression

```typescript
// Paladin, Ranger
const HALF_CASTER_SLOTS = {
  2: [2, 0, 0, 0, 0],   // Level 2: 2 slots
  5: [4, 2, 0, 0, 0],   // Level 5: 4x 1st, 2x 2nd
  9: [4, 3, 2, 0, 0],   // Level 9: 4x 1st, 3x 2nd, 2x 3rd
};
```

### Warlock Pact Magic

```typescript
// Warlock has separate progression
const WARLOCK_SLOTS = {
  1: { count: 1, level: 1 },   // 1 slot at 1st level
  3: { count: 2, level: 2 },   // 2 slots at 2nd level
  5: { count: 2, level: 3 },   // 2 slots at 3rd level
  11: { count: 3, level: 5 },  // 3 slots at 5th level
  17: { count: 4, level: 5 },  // 4 slots at 5th level
};

// Warlock slots recharge on short rest (not long rest)
```

### Spell Slot Management

```typescript
class SpellSlots {
  useSlot(spellLevel: number): boolean;
  hasSlotAvailable(spellLevel: number): boolean;
  getAvailableSlots(spellLevel: number): number;
  longRest(): void;   // Restore all slots
  shortRest(): void;  // Warlock only: restore all slots
}
```

## Leveling Up

### Experience Thresholds

```typescript
const XP_THRESHOLDS = [
  0,       // Level 1
  300,     // Level 2
  900,     // Level 3
  2700,    // Level 4
  6500,    // Level 5
  14000,   // Level 6
  23000,   // Level 7
  34000,   // Level 8
  48000,   // Level 9
  64000,   // Level 10
  85000,   // Level 11
  100000,  // Level 12
  120000,  // Level 13
  140000,  // Level 14
  165000,  // Level 15
  195000,  // Level 16
  225000,  // Level 17
  265000,  // Level 18
  320000,  // Level 19
  355000   // Level 20
];
```

### Level-Up Process

```typescript
addExperience(xp: number): boolean {
  this._experience += xp;
  const newLevel = Level.levelFromXP(this._experience);

  if (newLevel > this._level) {
    this._level = Math.min(newLevel, 20);
    return true; // Leveled up!
  }
  return false;
}
```

**On Level Up:**
1. Increase hit points: Hit Die (or average) + CON modifier
2. Increase proficiency bonus (at levels 5, 9, 13, 17)
3. Gain new class features (class-specific)
4. Gain ASI/feat (at levels 4, 8, 12, 16, 19 for most classes)
5. Unlock new spell slots (for casters)

## Skill Checks

### Check Resolution

```typescript
interface SkillCheckResult {
  roll: number;           // d20 roll
  modifier: number;       // Ability + proficiency (if proficient)
  total: number;          // Roll + modifier
  dc: number;             // Difficulty Class
  success: boolean;       // Whether check passed
  criticalSuccess: boolean; // Natural 20
  criticalFailure: boolean;  // Natural 1
}

// Advantage/Disadvantage follows same rules as attacks
```

### Passive Checks

```typescript
// Passive Perception is most common
get passivePerception(): number {
  return 10 + this.getSkillModifier('Perception');
}

// Formula: 10 + Skill Modifier
// Used for noticing things without actively looking
```

## Combat Conditions (Simplified)

### Advantage Situations

- Attacker is unseen by target
- Target is blinded, paralyzed, prone, restrained, or stunned
- Target is under the effect of a spell that grants advantage
- Flanking (optional rule, not implemented)

### Disadvantage Situations

- Target is invisible
- Attacker is blinded, frightened, poisoned, or restrained
- Attacker is under the effect of a spell that grants disadvantage
- Long range attacks

### Canceling Out

If a situation grants both advantage and disadvantage, they cancel out and you roll normally.

## Death and Dying

### Falling to 0 HP

```typescript
// When HP reaches 0:
// - Fall unconscious
// - Start making death saves
// - Gain one level of exhaustion on recovery

// Death Saving Throws:
// DC 10, no modifiers
// Success: 1 success (3 successes = stable)
// Failure: 1 failure (3 failures = dead)
// Natural 1: 2 failures
// Natural 20: Regain 1 HP
```

### Stabilization

```typescript
// Stabilize: DC 10 Medicine check
// Or: Use healing kit, spell, potion

// Stable creatures don't need death saves
// Regain 1 HP after 1d4 hours
```

## Rest and Recovery

### Short Rest

```typescript
// 1 hour minimum
// Spend hit dice to recover HP
// Warlocks regain spell slots
// Some class features recharge
```

### Long Rest

```typescript
// 8 hours minimum (at least 6 hours sleeping)
// Recover all HP
// Recover all spell slots
// Recover all class features
// Recover hit dice (half of level, minimum 1)
```

## House Rules

The following are simplifications from standard D&D 5e:

1. **Currency:** GP only, no CP/SP/EP/PP
2. **Encumbrance:** Simplified weight tracking, no detailed encumbrance rules
3. **Components:** Most material components ignored unless costly/consumed
4. **Cover:** Half cover (+2 AC) and three-quarters cover (+5 AC) only
5. **Flanking:** Not implemented (no advantage for positioning)
6. **Exhaustion:** Simplified, usually just death recovery
7. **Multi-classing:** Not implemented in Phase 1-6

## Testing

The `dnd-engine` package includes comprehensive unit tests for:

- Dice rolling (advantage/disadvantage, criticals)
- Ability score calculations
- Attack roll resolution
- Damage calculation
- Initiative order
- Spell slot management
- Level progression
- Combat turn management