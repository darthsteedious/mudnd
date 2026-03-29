import { Die, RandomGenerator } from './Die';
import { Roll, RollResult } from './Roll';

// Simple seeded random for deterministic testing
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }
}

export class DiceBag {
  private dice: Map<string, { die: Die; count: number }> = new Map();
  private _history: Array<{ die: string; result: RollResult }> = [];
  private random?: SeededRandom;

  constructor(seed?: number) {
    if (seed !== undefined) {
      this.random = new SeededRandom(seed);
    }
  }

  addDie(name: string, die: Die, count: number = 1): void {
    const existing = this.dice.get(name);
    if (existing) {
      existing.count += count;
    } else {
      this.dice.set(name, { die, count });
    }
  }

  count(name: string): number {
    return this.dice.get(name)?.count ?? 0;
  }

  roll(name: string, count: number = 1): RollResult {
    const entry = this.dice.get(name);
    if (!entry) {
      throw new Error(`No ${name} in dice bag`);
    }
    if (entry.count < count) {
      throw new Error(`Not enough ${name} in bag (have ${entry.count}, need ${count})`);
    }

    // Create die instance with seeded random if available
    const random: RandomGenerator | undefined = this.random
      ? () => this.random!.next()
      : undefined;
    const die = new Die(entry.die.sides, random);

    const roll = new Roll({
      dice: [{ count, die }]
    });

    const result = roll.execute();
    this._history.push({ die: name, result });

    return result;
  }

  get history(): ReadonlyArray<{ die: string; result: RollResult }> {
    return this._history;
  }

  clearHistory(): void {
    this._history = [];
  }
}