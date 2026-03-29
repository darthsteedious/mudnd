export interface BackgroundOptions {
  name: string;
  skillProficiencies: string[];
  feature: string;
  equipment?: string[];
  languages?: string[];
  suggestedCharacteristics?: string[];
}

export class Background {
  readonly name: string;
  readonly skillProficiencies: string[];
  readonly feature: string;
  readonly equipment: string[];
  readonly languages: string[];
  readonly suggestedCharacteristics: string[];

  constructor(options: BackgroundOptions) {
    this.name = options.name;
    this.skillProficiencies = options.skillProficiencies;
    this.feature = options.feature;
    this.equipment = options.equipment ?? [];
    this.languages = options.languages ?? [];
    this.suggestedCharacteristics = options.suggestedCharacteristics ?? [];
  }

  // Standard D&D backgrounds
  static readonly ACOLYTE = new Background({
    name: 'Acolyte',
    skillProficiencies: ['Insight', 'Religion'],
    feature: 'Shelter of the Faithful',
    languages: ['Any two'],
    equipment: ['Holy symbol', 'Prayer book', '5 sticks of incense', 'Vestments', 'Common clothes', '15 gold']
  });

  static readonly CRIMINAL = new Background({
    name: 'Criminal',
    skillProficiencies: ['Deception', 'Stealth'],
    feature: 'Criminal Contact',
    equipment: ['Crowbar', 'Dark clothes', '15 gold']
  });

  static readonly FOLK_HERO = new Background({
    name: 'Folk Hero',
    skillProficiencies: ['Animal Handling', 'Survival'],
    feature: 'Rustic Hospitality',
    equipment: ['Artisan\'s tools', 'Shovel', 'Iron pot', 'Common clothes', '10 gold']
  });

  static readonly NOBLE = new Background({
    name: 'Noble',
    skillProficiencies: ['History', 'Persuasion'],
    feature: 'Position of Privilege',
    equipment: ['Fine clothes', 'Signet ring', 'Scroll of pedigree', '25 gold']
  });

  static readonly SAGE = new Background({
    name: 'Sage',
    skillProficiencies: ['Arcana', 'History'],
    feature: 'Researcher',
    languages: ['Any two']
  });

  static readonly SOLDIER = new Background({
    name: 'Soldier',
    skillProficiencies: ['Athletics', 'Intimidation'],
    feature: 'Military Rank',
    equipment: ['Insignia of rank', 'Trophy', 'Deck of cards', 'Common clothes', '10 gold']
  });

  static readonly OUTLANDER = new Background({
    name: 'Outlander',
    skillProficiencies: ['Survival', 'Athletics'],
    feature: 'Wanderer',
    equipment: ['Staff', 'Hunting trap', 'Trophy', 'Common clothes', '10 gold']
  });

  static readonly ENTERTAINER = new Background({
    name: 'Entertainer',
    skillProficiencies: ['Acrobatics', 'Performance'],
    feature: 'By Popular Demand',
    equipment: ['Musical instrument', 'Costume', '10 gold']
  });

  static readonly CHARLATAN = new Background({
    name: 'Charlatan',
    skillProficiencies: ['Deception', 'Sleight of Hand'],
    feature: 'False Identity',
    equipment: ['Con tools', 'Disguise kit', '15 gold']
  });

  static readonly GUILD_ARTISAN = new Background({
    name: 'Guild Artisan',
    skillProficiencies: ['Insight', 'Persuasion'],
    feature: 'Guild Membership',
    languages: ['Any one'],
    equipment: ['Artisan\'s tools', 'Letter of introduction', 'Common clothes', '15 gold']
  });
}