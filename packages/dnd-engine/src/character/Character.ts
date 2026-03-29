import { AbilityScores, Ability } from './AbilityScores';
import { Level } from './Level';
import { CharacterClass } from './Class';
import { Race } from './Race';
import { Background } from './Background';
import { Proficiency, ProficiencyType } from './Proficiency';
import type { AbilityScoresData } from './AbilityScores';

// Simple registries for built-in classes, races, and backgrounds
const CLASS_REGISTRY: Record<string, CharacterClass> = {
  'Barbarian': CharacterClass.BARBARIAN,
  'Bard': CharacterClass.BARD,
  'Cleric': CharacterClass.CLERIC,
  'Druid': CharacterClass.DRUID,
  'Fighter': CharacterClass.FIGHTER,
  'Monk': CharacterClass.MONK,
  'Paladin': CharacterClass.PALADIN,
  'Ranger': CharacterClass.RANGER,
  'Rogue': CharacterClass.ROGUE,
  'Sorcerer': CharacterClass.SORCERER,
  'Warlock': CharacterClass.WARLOCK,
  'Wizard': CharacterClass.WIZARD
};

const RACE_REGISTRY: Record<string, Race> = {
  'Human': Race.HUMAN,
  'Elf': Race.ELF,
  'High Elf': Race.HIGH_ELF,
  'Dwarf': Race.DWARF,
  'Halfling': Race.HALFLING,
  'Dragonborn': Race.DRAGONBORN,
  'Gnome': Race.GNOME,
  'Half-Elf': Race.HALF_ELF,
  'Half-Orc': Race.HALF_ORC,
  'Tiefling': Race.TIEFLING
};

const BACKGROUND_REGISTRY: Record<string, Background> = {
  'Acolyte': Background.ACOLYTE,
  'Criminal': Background.CRIMINAL,
  'Folk Hero': Background.FOLK_HERO,
  'Noble': Background.NOBLE,
  'Sage': Background.SAGE,
  'Soldier': Background.SOLDIER,
  'Outlander': Background.OUTLANDER,
  'Entertainer': Background.ENTERTAINER,
  'Charlatan': Background.CHARLATAN,
  'Guild Artisan': Background.GUILD_ARTISAN
};

export interface CharacterOptions {
  name: string;
  class: CharacterClass;
  race: Race;
  background: Background;
  abilityScores: AbilityScores;
  level?: number;
  experience?: number;
}

export interface CharacterData {
  name: string;
  className: string;
  raceName: string;
  backgroundName: string;
  abilityScores: AbilityScoresData;
  level: number;
  experience: number;
  proficiencies: Array<{ type: string; name: string; expertise: boolean }>;
}

// Skill to ability mapping (PHB)
const SKILL_ABILITIES: Record<string, Ability> = {
  'Acrobatics': 'dexterity',
  'Animal Handling': 'wisdom',
  'Arcana': 'intelligence',
  'Athletics': 'strength',
  'Deception': 'charisma',
  'History': 'intelligence',
  'Insight': 'wisdom',
  'Intimidation': 'charisma',
  'Investigation': 'intelligence',
  'Medicine': 'wisdom',
  'Nature': 'intelligence',
  'Perception': 'wisdom',
  'Performance': 'charisma',
  'Persuasion': 'charisma',
  'Religion': 'intelligence',
  'Sleight of Hand': 'dexterity',
  'Stealth': 'dexterity',
  'Survival': 'wisdom'
};

export class Character {
  readonly name: string;
  readonly class: CharacterClass;
  readonly race: Race;
  readonly background: Background;
  readonly abilityScores: AbilityScores;
  readonly level: Level;
  readonly proficiencies: Proficiency.List;
  private _currentHitPoints: number;

  constructor(options: CharacterOptions) {
    this.name = options.name;
    this.class = options.class;
    this.race = options.race;
    this.background = options.background;
    this.abilityScores = options.abilityScores;
    this.level = new Level(options.level ?? 1, options.experience ?? 0);
    this.proficiencies = new Proficiency.List();
    this._currentHitPoints = this.maxHitPoints;

    // Add class saving throw proficiencies
    this.class.savingThrows.forEach(ability => {
      this.proficiencies.add('savingThrow', ability);
    });

    // Add background skill proficiencies
    this.background.skillProficiencies.forEach(skill => {
      this.proficiencies.add('skill', skill);
    });

    // Add race skill proficiencies
    this.race.skillProficiencies.forEach(skill => {
      this.proficiencies.add('skill', skill);
    });
  }

  get proficiencyBonus(): number {
    return Level.proficiencyBonus(this.level.level);
  }

  getTotalAbilityScore(ability: Ability): number {
    const base = this.abilityScores.getScore(ability);
    const racial = this.race.getAbilityBonus(ability);
    return base + racial;
  }

  getAbilityModifier(ability: Ability): number {
    return AbilityScores.modifier(this.getTotalAbilityScore(ability));
  }

  getSkillModifier(skill: string): number {
    const ability = SKILL_ABILITIES[skill] ?? 'intelligence';
    const modifier = this.getAbilityModifier(ability);
    const prof = this.proficiencies.get('skill', skill);

    if (prof) {
      return modifier + (this.proficiencyBonus * prof.bonusMultiplier);
    }
    return modifier;
  }

  getSavingThrow(ability: Ability): number {
    const modifier = this.getAbilityModifier(ability);
    const prof = this.proficiencies.get('savingThrow', ability);

    if (prof) {
      return modifier + this.proficiencyBonus;
    }
    return modifier;
  }

  get armorClass(): number {
    // Unarmored defense for now
    // TODO: Add armor calculation when equipment is implemented
    if (this.class.name === 'Monk') {
      return 10 + this.getAbilityModifier('dexterity') + this.getAbilityModifier('wisdom');
    }
    if (this.class.name === 'Barbarian') {
      return 10 + this.getAbilityModifier('dexterity') + this.getAbilityModifier('constitution');
    }
    return 10 + this.getAbilityModifier('dexterity');
  }

  get initiative(): number {
    return this.getAbilityModifier('dexterity');
  }

  get maxHitPoints(): number {
    const conMod = this.getAbilityModifier('constitution');
    return this.class.hitPointsAtLevel1(conMod);
  }

  get currentHitPoints(): number {
    return this._currentHitPoints;
  }

  get passivePerception(): number {
    return 10 + this.getSkillModifier('Perception');
  }

  addProficiency(type: Proficiency.ProficiencyType, name: string, options?: Proficiency.ProficiencyOptions): void {
    this.proficiencies.add(type, name, options);
  }

  addExperience(xp: number): boolean {
    return this.level.addExperience(xp);
  }

  toData(): CharacterData {
    return {
      name: this.name,
      className: this.class.name,
      raceName: this.race.name,
      backgroundName: this.background.name,
      abilityScores: this.abilityScores.toData(),
      level: this.level.level,
      experience: this.level.experience,
      proficiencies: this.proficiencies.getAll().map(p => ({
        type: p.type,
        name: p.name,
        expertise: p.expertise
      }))
    };
  }

  static fromData(data: CharacterData): Character {
    const charClass = CLASS_REGISTRY[data.className];
    if (!charClass) {
      throw new Error(`Unknown class: ${data.className}`);
    }

    const race = RACE_REGISTRY[data.raceName];
    if (!race) {
      throw new Error(`Unknown race: ${data.raceName}`);
    }

    const background = BACKGROUND_REGISTRY[data.backgroundName];
    if (!background) {
      throw new Error(`Unknown background: ${data.backgroundName}`);
    }

    const character = new Character({
      name: data.name,
      class: charClass,
      race,
      background,
      abilityScores: AbilityScores.fromData(data.abilityScores),
      level: data.level,
      experience: data.experience
    });

    // Restore proficiencies
    for (const prof of data.proficiencies) {
      character.addProficiency(prof.type as ProficiencyType, prof.name, { expertise: prof.expertise });
    }

    return character;
  }
}