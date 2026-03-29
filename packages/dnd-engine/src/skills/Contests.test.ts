import { describe, it, expect, vi } from 'vitest';
import { Contests } from './Contests';
import { Character } from '../character/Character';
import { CharacterClass } from '../character/Class';
import { Race } from '../character/Race';
import { Background } from '../character/Background';
import { AbilityScores } from '../character/AbilityScores';
import { Die } from '../dice/Die';

describe('Contests', () => {
  const createTestCharacter = (dex: number) => new Character({
    name: 'Test',
    class: CharacterClass.ROGUE,
    race: Race.HUMAN,
    background: Background.CRIMINAL,
    abilityScores: new AbilityScores({ dexterity: dex })
  });

  describe('opposedCheck', () => {
    it('should run an opposed check between two characters', () => {
      const char1 = createTestCharacter(16); // +3 DEX (after Human +1), +2 prof = +5
      const char2 = createTestCharacter(12); // +1 DEX (after Human +1), no Stealth prof = +1

      // Mock both rolls
      vi.spyOn(Die.d20, 'roll')
        .mockReturnValueOnce(15) // char1 rolls 15
        .mockReturnValueOnce(10); // char2 rolls 10

      const result = Contests.opposedCheck(char1, 'Stealth', char2, 'Perception');

      expect(result.winner).toBe('character1'); // 15 + 5 > 10 + 1
      expect(result.character1Roll.rolled).toBe(15);
      expect(result.character2Roll.rolled).toBe(10);

      vi.restoreAllMocks();
    });

    it('should handle ties', () => {
      const char1 = createTestCharacter(14); // +2 DEX (after Human +1), Stealth prof = +4 total
      const char2 = createTestCharacter(14); // +2 DEX (after Human +1), Stealth prof = +4 total

      // Both use Stealth (both have it from Criminal background)
      vi.spyOn(Die.d20, 'roll')
        .mockReturnValueOnce(10)
        .mockReturnValueOnce(10);

      const result = Contests.opposedCheck(char1, 'Stealth', char2, 'Stealth');

      expect(result.winner).toBe('tie');

      vi.restoreAllMocks();
    });
  });

  describe('grapple', () => {
    it('should use Athletics vs Athletics/Acrobatics for grapple', () => {
      // Create characters where defender has Acrobatics proficiency
      const createCharacterWithAcrobatics = () => new Character({
        name: 'Defender',
        class: CharacterClass.ROGUE,
        race: Race.HUMAN,
        background: Background.CRIMINAL,
        abilityScores: new AbilityScores({ dexterity: 14 })
      });
      // Add Acrobatics proficiency to the defender
      const defender = createCharacterWithAcrobatics();
      defender.addProficiency('skill', 'Acrobatics');

      const attacker = createTestCharacter(16);

      vi.spyOn(Die.d20, 'roll')
        .mockReturnValueOnce(15)
        .mockReturnValueOnce(10);

      const result = Contests.grapple(attacker, defender);

      expect(result.attackerRoll.skill).toBe('Athletics');
      // Defender should use Acrobatics since they have proficiency
      expect(result.defenderRoll.skill).toBe('Acrobatics');
      expect(result.success).toBe(true);

      vi.restoreAllMocks();
    });

    it('should fall back to Athletics when defender has no Acrobatics proficiency', () => {
      const attacker = createTestCharacter(16);
      const defender = createTestCharacter(14); // No Acrobatics proficiency

      vi.spyOn(Die.d20, 'roll')
        .mockReturnValueOnce(15)
        .mockReturnValueOnce(10);

      const result = Contests.grapple(attacker, defender);

      expect(result.attackerRoll.skill).toBe('Athletics');
      expect(result.defenderRoll.skill).toBe('Athletics'); // Falls back to Athletics
      expect(result.success).toBe(true);

      vi.restoreAllMocks();
    });
  });
});