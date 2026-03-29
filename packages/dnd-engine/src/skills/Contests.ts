import { Character } from '../character/Character';
import { SkillCheck, SkillCheckResult } from './SkillCheck';

export interface OpposedCheckResult {
  character1Roll: SkillCheckResult;
  character2Roll: SkillCheckResult;
  winner: 'character1' | 'character2' | 'tie';
}

export interface GrappleResult {
  attackerRoll: SkillCheckResult;
  defenderRoll: SkillCheckResult;
  success: boolean;
}

export class Contests {
  static opposedCheck(
    char1: Character,
    skill1: string,
    char2: Character,
    skill2: string
  ): OpposedCheckResult {
    const roll1 = new SkillCheck(char1, skill1, 0).execute();
    const roll2 = new SkillCheck(char2, skill2, 0).execute();

    let winner: 'character1' | 'character2' | 'tie';
    if (roll1.total > roll2.total) {
      winner = 'character1';
    } else if (roll2.total > roll1.total) {
      winner = 'character2';
    } else {
      winner = 'tie';
    }

    return {
      character1Roll: roll1,
      character2Roll: roll2,
      winner
    };
  }

  static grapple(attacker: Character, defender: Character): GrappleResult {
    // Attacker makes Athletics check
    const attackerRoll = new SkillCheck(attacker, 'Athletics', 0).execute();

    // Defender chooses Athletics or Acrobatics (simplified: use Acrobatics if proficient, else Athletics)
    const defenderHasAcrobatics = defender.proficiencies.has('skill', 'Acrobatics');
    const defenderSkill = defenderHasAcrobatics ? 'Acrobatics' : 'Athletics';
    const defenderRoll = new SkillCheck(defender, defenderSkill, 0).execute();

    const success = attackerRoll.total > defenderRoll.total;

    return {
      attackerRoll,
      defenderRoll,
      success
    };
  }
}