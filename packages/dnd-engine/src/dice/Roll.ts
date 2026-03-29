import { Die } from './Die';

export interface RollResult {
  rolls: number[];
  modifier: number;
  total: number;
  isCriticalHit: boolean;
  isCriticalMiss: boolean;
}

export interface RollOptions {
  dice: Array<{ count: number; die: Die }>;
  modifier?: number;
  advantage?: boolean;
  disadvantage?: boolean;
}

export class Roll {
  readonly dice: Array<{ count: number; die: Die }>;
  readonly modifier: number;
  readonly advantage: boolean;
  readonly disadvantage: boolean;

  constructor(options: RollOptions) {
    this.dice = options.dice;
    this.modifier = options.modifier ?? 0;
    this.advantage = options.advantage ?? false;
    this.disadvantage = options.disadvantage ?? false;

    if (this.advantage && this.disadvantage) {
      throw new Error('Cannot have both advantage and disadvantage');
    }
  }

  get totalDice(): number {
    return this.dice.reduce((sum, d) => sum + d.count, 0);
  }

  execute(): RollResult {
    let rolls: number[] = [];

    // For advantage/disadvantage on a single d20, roll twice
    if ((this.advantage || this.disadvantage) &&
        this.dice.length === 1 &&
        this.dice[0].die.sides === 20 &&
        this.dice[0].count === 1) {
      const die = this.dice[0].die;
      const roll1 = die.roll();
      const roll2 = die.roll();
      rolls = [roll1, roll2];
    } else {
      // Normal roll
      for (const { count, die } of this.dice) {
        for (let i = 0; i < count; i++) {
          rolls.push(die.roll());
        }
      }
    }

    // Calculate total
    let total: number;
    if (this.advantage && rolls.length === 2) {
      total = Math.max(...rolls) + this.modifier;
    } else if (this.disadvantage && rolls.length === 2) {
      total = Math.min(...rolls) + this.modifier;
    } else {
      total = rolls.reduce((sum, r) => sum + r, 0) + this.modifier;
    }

    // Check for critical hit/miss (natural 20 or 1 on a d20)
    const isCriticalHit = this.dice.length === 1 &&
                          this.dice[0].die.sides === 20 &&
                          rolls.includes(20);
    const isCriticalMiss = this.dice.length === 1 &&
                           this.dice[0].die.sides === 20 &&
                           rolls.includes(1);

    return {
      rolls,
      modifier: this.modifier,
      total,
      isCriticalHit,
      isCriticalMiss
    };
  }

  static parse(notation: string): RollOptions {
    // Parse patterns like "2d6+3", "d20", "1d8-2"
    const match = notation.match(/^(\d+)?d(\d+)([+-]\d+)?$/i);
    if (!match) {
      throw new Error(`Invalid roll notation: ${notation}`);
    }

    const count = match[1] ? parseInt(match[1], 10) : 1;
    const sides = parseInt(match[2], 10);
    const modifier = match[3] ? parseInt(match[3], 10) : 0;

    return {
      dice: [{ count, die: new Die(sides) }],
      modifier,
      advantage: false,
      disadvantage: false
    };
  }
}