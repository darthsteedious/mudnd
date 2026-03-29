import { Character } from '../character/Character';
import type { Ability } from '../character/AbilityScores';
import { Die } from '../dice/Die';

export interface SavingThrowOptions {
  advantage?: boolean;
  disadvantage?: boolean;
}

export interface SavingThrowResult {
  ability: Ability;
  rolled: number;
  rolls: number[];
  modifier: number;
  total: number;
  dc: number;
  success: boolean;
  isCriticalSuccess: boolean;
  isCriticalFailure: boolean;
}

export class SavingThrow {
  readonly character: Character;
  readonly ability: Ability;
  readonly dc: number;
  readonly advantage: boolean;
  readonly disadvantage: boolean;

  constructor(character: Character, ability: Ability, dc: number, options: SavingThrowOptions = {}) {
    this.character = character;
    this.ability = ability;
    this.dc = dc;
    this.advantage = options.advantage ?? false;
    this.disadvantage = options.disadvantage ?? false;
  }

  execute(): SavingThrowResult {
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

    const modifier = this.character.getSavingThrow(this.ability);
    const total = rolled + modifier;

    const isCriticalSuccess = rolled === 20;
    const isCriticalFailure = rolled === 1;

    // Natural 20 always succeeds, natural 1 always fails
    const success = isCriticalSuccess || (!isCriticalFailure && total >= this.dc);

    return {
      ability: this.ability,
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