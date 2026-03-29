export type RandomGenerator = () => number;

export class Die {
  readonly sides: number;
  private _lastRoll: number = 0;
  private random: RandomGenerator;

  constructor(sides: number, random?: RandomGenerator) {
    if (sides < 1) {
      throw new Error('Die must have at least 1 side');
    }
    this.sides = sides;
    this.random = random ?? (() => Math.random());
  }

  roll(): number {
    this._lastRoll = Math.floor(this.random() * this.sides) + 1;
    return this._lastRoll;
  }

  get lastRoll(): number {
    return this._lastRoll;
  }

  toString(): string {
    return `d${this.sides}`;
  }

  // Static instances for common dice
  static readonly d4 = new Die(4);
  static readonly d6 = new Die(6);
  static readonly d8 = new Die(8);
  static readonly d10 = new Die(10);
  static readonly d12 = new Die(12);
  static readonly d20 = new Die(20);
  static readonly d100 = new Die(100);
}