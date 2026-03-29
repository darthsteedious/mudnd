import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SkillCheck } from './SkillCheck';
import { Character } from '../character/Character';
import { CharacterClass } from '../character/Class';
import { Race } from '../character/Race';
import { Background } from '../character/Background';
import { AbilityScores } from '../character/AbilityScores';
import { Die } from '../dice/Die';

describe('SkillCheck', () => {
  // Use Human (+1 to all stats) so DEX 15 + 1 = 16 (+3 modifier)
  // With proficiency +2 = +5 total
  const createTestCharacter = () => new Character({
    name: 'Test',
    class: CharacterClass.ROGUE,
    race: Race.HUMAN,
    background: Background.CRIMINAL,
    abilityScores: new AbilityScores({ dexterity: 15 })
  });

  it('should create a skill check with DC', () => {
    const char = createTestCharacter();
    const check = new SkillCheck(char, 'Stealth', 15);

    expect(check.skill).toBe('Stealth');
    expect(check.dc).toBe(15);
  });

  it('should roll and return result', () => {
    const char = createTestCharacter();
    char.addProficiency('skill', 'Stealth');
    const check = new SkillCheck(char, 'Stealth', 15);

    const result = check.execute();

    expect(result.rolled).toBeGreaterThanOrEqual(1);
    expect(result.rolled).toBeLessThanOrEqual(20);
    expect(result.modifier).toBe(5); // +3 DEX + 2 proficiency
    expect(result.total).toBe(result.rolled + result.modifier);
  });

  it('should determine success or failure', () => {
    const char = createTestCharacter();
    const check = new SkillCheck(char, 'Stealth', 10);

    // Mock to roll 15
    vi.spyOn(Die.d20, 'roll').mockReturnValue(15);
    const result = check.execute();

    expect(result.rolled).toBe(15);
    expect(result.success).toBe(true); // 15 + modifier >= 10

    vi.restoreAllMocks();
  });

  it('should support advantage', () => {
    const char = createTestCharacter();
    const check = new SkillCheck(char, 'Stealth', 15, { advantage: true });

    const result = check.execute();
    expect(result.rolls).toHaveLength(2);
    expect(result.rolled).toBe(Math.max(...result.rolls));
  });

  it('should support disadvantage', () => {
    const char = createTestCharacter();
    const check = new SkillCheck(char, 'Stealth', 15, { disadvantage: true });

    const result = check.execute();
    expect(result.rolls).toHaveLength(2);
    expect(result.rolled).toBe(Math.min(...result.rolls));
  });

  it('should handle critical success (natural 20)', () => {
    const char = createTestCharacter();
    const check = new SkillCheck(char, 'Stealth', 30); // Impossible DC

    vi.spyOn(Die.d20, 'roll').mockReturnValue(20);
    const result = check.execute();

    expect(result.isCriticalSuccess).toBe(true);
    expect(result.success).toBe(true); // Nat 20 always succeeds

    vi.restoreAllMocks();
  });

  it('should handle critical failure (natural 1)', () => {
    const char = createTestCharacter();
    const check = new SkillCheck(char, 'Stealth', 1); // Easy DC

    vi.spyOn(Die.d20, 'roll').mockReturnValue(1);
    const result = check.execute();

    expect(result.isCriticalFailure).toBe(true);
    expect(result.success).toBe(false); // Nat 1 always fails

    vi.restoreAllMocks();
  });
});