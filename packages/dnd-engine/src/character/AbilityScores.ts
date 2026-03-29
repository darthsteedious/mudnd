export type Ability = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';

export const ABILITIES: Ability[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];

export interface AbilityScoresData {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface AbilityScoresOptions {
  strength?: number;
  dexterity?: number;
  constitution?: number;
  intelligence?: number;
  wisdom?: number;
  charisma?: number;
}

export class AbilityScores {
  private scores: Map<Ability, number> = new Map();

  constructor(options: AbilityScoresOptions = {}) {
    ABILITIES.forEach(ability => {
      this.scores.set(ability, options[ability] ?? 10);
    });
  }

  get strength(): number { return this.scores.get('strength')!; }
  get dexterity(): number { return this.scores.get('dexterity')!; }
  get constitution(): number { return this.scores.get('constitution')!; }
  get intelligence(): number { return this.scores.get('intelligence')!; }
  get wisdom(): number { return this.scores.get('wisdom')!; }
  get charisma(): number { return this.scores.get('charisma')!; }

  getScore(ability: Ability): number {
    return this.scores.get(ability) ?? 10;
  }

  setScore(ability: Ability, value: number): void {
    if (value < 1) throw new Error('Ability score must be at least 1');
    if (value > 30) throw new Error('Ability score cannot exceed 30');
    this.scores.set(ability, value);
  }

  getModifier(ability: Ability): number {
    return AbilityScores.modifier(this.getScore(ability));
  }

  static modifier(score: number): number {
    return Math.floor((score - 10) / 2);
  }

  entries(): Array<{ ability: Ability; value: number; modifier: number }> {
    return ABILITIES.map(ability => ({
      ability,
      value: this.getScore(ability),
      modifier: this.getModifier(ability)
    }));
  }

  static pointBuyCost(score: number): number {
    if (score < 8) return 0;
    if (score > 15) return (score - 15) * 3 + 9; // Over 15 costs extra
    const costs: Record<number, number> = {
      8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9
    };
    return costs[score] ?? 0;
  }

  pointBuyTotal(): number {
    return ABILITIES.reduce((sum, ability) =>
      sum + AbilityScores.pointBuyCost(this.getScore(ability)), 0);
  }

  toData(): AbilityScoresData {
    return {
      strength: this.strength,
      dexterity: this.dexterity,
      constitution: this.constitution,
      intelligence: this.intelligence,
      wisdom: this.wisdom,
      charisma: this.charisma
    };
  }

  static fromData(data: AbilityScoresData): AbilityScores {
    return new AbilityScores(data);
  }
}