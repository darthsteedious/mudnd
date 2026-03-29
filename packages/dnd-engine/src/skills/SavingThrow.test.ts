import { describe, it, expect, vi } from 'vitest';
import { SavingThrow } from './SavingThrow';
import { Character } from '../character/Character';
import { CharacterClass } from '../character/Class';
import { Race } from '../character/Race';
import { Background } from '../character/Background';
import { AbilityScores } from '../character/AbilityScores';
import { Die } from '../dice/Die';

describe('SavingThrow', () => {
  const createTestCharacter = () => new Character({
    name: 'Fighter',
    class: CharacterClass.FIGHTER,
    race: Race.HUMAN,
    background: Background.SOLDIER,
    abilityScores: new AbilityScores({ strength: 16, constitution: 14 })
  });

  it('should create a saving throw with DC', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 15);

    expect(save.ability).toBe('strength');
    expect(save.dc).toBe(15);
  });

  it('should roll and return result', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 15);

    const result = save.execute();

    expect(result.rolled).toBeGreaterThanOrEqual(1);
    expect(result.rolled).toBeLessThanOrEqual(20);
    // Human +1 STR, base 16 = 17 (+3), proficiency +2 = +5
    expect(result.modifier).toBe(5);
  });

  it('should use proficiency for class saves', () => {
    const char = createTestCharacter();

    // Fighter has STR and CON saves
    const strResult = new SavingThrow(char, 'strength', 10).execute();
    const conResult = new SavingThrow(char, 'constitution', 10).execute();

    // STR save: +3 mod (17 after Human +1) + 2 prof = +5
    expect(strResult.modifier).toBe(5);
    // CON save: +2 mod (15 after Human +1) + 2 prof = +4
    expect(conResult.modifier).toBe(4);
  });

  it('should determine success or failure', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 10);

    vi.spyOn(Die.d20, 'roll').mockReturnValue(15);
    const result = save.execute();

    expect(result.success).toBe(true); // 15 + 5 >= 10

    vi.restoreAllMocks();
  });

  it('should handle natural 20 as automatic success', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 30);

    vi.spyOn(Die.d20, 'roll').mockReturnValue(20);
    const result = save.execute();

    expect(result.isCriticalSuccess).toBe(true);
    expect(result.success).toBe(true);

    vi.restoreAllMocks();
  });

  it('should handle natural 1 as automatic failure', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 1);

    vi.spyOn(Die.d20, 'roll').mockReturnValue(1);
    const result = save.execute();

    expect(result.isCriticalFailure).toBe(true);
    expect(result.success).toBe(false);

    vi.restoreAllMocks();
  });

  it('should support advantage', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 15, { advantage: true });

    const result = save.execute();
    expect(result.rolls).toHaveLength(2);
    expect(result.rolled).toBe(Math.max(...result.rolls));
  });

  it('should support disadvantage', () => {
    const char = createTestCharacter();
    const save = new SavingThrow(char, 'strength', 15, { disadvantage: true });

    const result = save.execute();
    expect(result.rolls).toHaveLength(2);
    expect(result.rolled).toBe(Math.min(...result.rolls));
  });
});