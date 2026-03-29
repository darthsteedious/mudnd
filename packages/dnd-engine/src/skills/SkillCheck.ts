import { Character } from '../character/Character';
import { Die } from '../dice/Die';

export interface SkillCheckOptions {
  advantage?: boolean;
  disadvantage?: boolean;
}

export interface SkillCheckResult {
  skill: string;
  rolled: number;
  rolls: number[];
  modifier: number;
  total: number;
  dc: number;
  success: boolean;
  isCriticalSuccess: boolean;
  isCriticalFailure: boolean;
}

export class SkillCheck {
  readonly character: Character;
  readonly skill: string;
  readonly dc: number;
  readonly advantage: boolean;
  readonly disadvantage: boolean;

  constructor(character: Character, skill: string, dc: number, options: SkillCheckOptions = {}) {
    this.character = character;
    this.skill = skill;
    this.dc = dc;
    this.advantage = options.advantage ?? false;
    this.disadvantage = options.disadvantage ?? false;
  }

  execute(): SkillCheckResult {
    let rolls: number[];
    let rolled: number;

    if (this.advantage && !this.disadvantage) {
      const roll1 = Die.d20.roll();
      const roll2 = Die.d20.roll();
      rolls = [roll1, roll2];
      rolled = Math.max(roll1, roll2);
    } else if (this.disadvantage && !this.advantage) {
      const roll1 = Die.d20.roll();
      const roll2 = Die.d20.roll();
      rolls = [roll1, roll2];
      rolled = Math.min(roll1, roll2);
    } else {
      rolled = Die.d20.roll();
      rolls = [rolled];
    }

    const modifier = this.character.getSkillModifier(this.skill);
    const total = rolled + modifier;

    const isCriticalSuccess = rolled === 20;
    const isCriticalFailure = rolled === 1;

    // Natural 20 always succeeds, natural 1 always fails
    const success = isCriticalSuccess || (!isCriticalFailure && total >= this.dc);

    return {
      skill: this.skill,
      rolled,
      rolls,
      modifier,
      total,
      dc: this.dc,
      success,
      isCriticalSuccess,
      isCriticalFailure
    };
  }
}