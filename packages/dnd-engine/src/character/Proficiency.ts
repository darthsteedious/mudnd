export type ProficiencyType = 'skill' | 'weapon' | 'armor' | 'tool' | 'savingThrow';

export interface ProficiencyOptions {
  expertise?: boolean;
  source?: string; // e.g., "fighter", "elf"
}

export class Proficiency {
  readonly type: ProficiencyType;
  readonly name: string;
  readonly expertise: boolean;
  readonly source?: string;

  constructor(type: ProficiencyType, name: string, options: ProficiencyOptions = {}) {
    this.type = type;
    this.name = name;
    this.expertise = options.expertise ?? false;
    this.source = options.source;
  }

  get bonusMultiplier(): number {
    return this.expertise ? 2 : 1;
  }

  static proficiencyBonus(level: number): number {
    return Math.ceil(level / 4) + 1;
  }
}

export namespace Proficiency {
  export class List {
    private proficiencies: Map<string, Proficiency> = new Map();

    private key(type: ProficiencyType, name: string): string {
      return `${type}:${name}`;
    }

    add(type: ProficiencyType, name: string, options?: ProficiencyOptions): void {
      const key = this.key(type, name);
      this.proficiencies.set(key, new Proficiency(type, name, options));
    }

    remove(type: ProficiencyType, name: string): void {
      const key = this.key(type, name);
      this.proficiencies.delete(key);
    }

    has(type: ProficiencyType, name: string): boolean {
      return this.proficiencies.has(this.key(type, name));
    }

    get(type: ProficiencyType, name: string): Proficiency | undefined {
      return this.proficiencies.get(this.key(type, name));
    }

    getByType(type: ProficiencyType): Proficiency[] {
      return Array.from(this.proficiencies.values()).filter(p => p.type === type);
    }

    getAll(): Proficiency[] {
      return Array.from(this.proficiencies.values());
    }
  }
}