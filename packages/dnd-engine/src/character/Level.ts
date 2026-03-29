export class Level {
  private _level: number;
  private _experience: number;

  // XP thresholds by level (PHB)
  private static readonly XP_THRESHOLDS = [
    0,       // 1
    300,     // 2
    900,     // 3
    2700,    // 4
    6500,    // 5
    14000,   // 6
    23000,   // 7
    34000,   // 8
    48000,   // 9
    64000,   // 10
    85000,   // 11
    100000,  // 12
    120000,  // 13
    140000,  // 14
    165000,  // 15
    195000,  // 16
    225000,  // 17
    265000,  // 18
    320000,  // 19
    355000   // 20
  ];

  constructor(level: number = 1, experience: number = 0) {
    if (level < 1 || level > 20) {
      throw new Error('Level must be between 1 and 20');
    }
    this._level = level;
    this._experience = experience;
  }

  get level(): number {
    return this._level;
  }

  get experience(): number {
    return this._experience;
  }

  get hitDiceCount(): number {
    return this._level;
  }

  get xpToNextLevel(): number {
    if (this._level >= 20) return 0;
    const nextThreshold = Level.XP_THRESHOLDS[this._level];
    return nextThreshold - this._experience;
  }

  static proficiencyBonus(level: number): number {
    return Math.ceil(level / 4) + 1;
  }

  static xpThreshold(level: number): number {
    if (level < 1 || level > 20) return 0;
    return Level.XP_THRESHOLDS[level - 1];
  }

  static levelFromXP(xp: number): number {
    for (let i = Level.XP_THRESHOLDS.length - 1; i >= 0; i--) {
      if (xp >= Level.XP_THRESHOLDS[i]) {
        return i + 1;
      }
    }
    return 1;
  }

  addExperience(xp: number): boolean {
    this._experience += xp;
    const newLevel = Level.levelFromXP(this._experience);

    if (newLevel > this._level) {
      this._level = Math.min(newLevel, 20);
      return true;
    }
    return false;
  }
}