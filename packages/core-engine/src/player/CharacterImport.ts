import type { AbilityScoresData, Ability } from '@mudnd/dnd-engine';

/**
 * Import format types supported by the character importer
 */
export type ImportFormat = 'dndbeyond' | 'roll20' | 'foundry' | 'generic' | 'unknown';

/**
 * Validation result for imported character data
 */
export interface ImportValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Imported spell data
 */
export interface ImportedSpell {
  name: string;
  level: number;
  school?: string;
  description?: string;
}

/**
 * Imported equipment item
 */
export interface ImportedEquipment {
  name: string;
  quantity: number;
  type?: string;
  weight?: number;
  value?: number;
}

/**
 * Imported proficiency
 */
export interface ImportedProficiency {
  type: 'skill' | 'savingThrow' | 'weapon' | 'armor' | 'tool' | 'language';
  name: string;
  expertise?: boolean;
}

/**
 * Imported feature/trait
 */
export interface ImportedFeature {
  name: string;
  description?: string;
  source?: string;
  level?: number;
}

/**
 * Gold/currency amounts
 */
export interface GoldAmount {
  gp?: number;
  sp?: number;
  cp?: number;
  pp?: number;
  ep?: number;
}

/**
 * Multiclass entry
 */
export interface MulticlassEntry {
  className: string;
  level: number;
}

/**
 * Character sheet data after import - compatible with CharacterData from dnd-engine
 */
export interface ImportedCharacterData {
  name: string;
  className: string;
  raceName: string;
  backgroundName: string;
  abilityScores: AbilityScoresData;
  level: number;
  experience: number;
  proficiencies: Array<{ type: string; name: string; expertise: boolean }>;
  // Extended import data
  equipment?: ImportedEquipment[];
  spells?: ImportedSpell[];
  features?: ImportedFeature[];
  gold?: GoldAmount;
  multiclass?: MulticlassEntry[];
  traits?: string[];
  ideals?: string[];
  bonds?: string[];
  flaws?: string[];
  backstory?: string;
}

// Valid D&D 5e classes
const VALID_CLASSES = new Set([
  'Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk',
  'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'
]);

// Valid D&D 5e races (PHB)
const VALID_RACES = new Set([
  'Human', 'Elf', 'High Elf', 'Wood Elf', 'Dark Elf', 'Drow',
  'Dwarf', 'Hill Dwarf', 'Mountain Dwarf', 'Halfling', 'Lightfoot Halfling',
  'Stout Halfling', 'Dragonborn', 'Gnome', 'Rock Gnome', 'Forest Gnome',
  'Half-Elf', 'Half-Orc', 'Tiefling'
]);

// Race aliases for normalization
const RACE_ALIASES: Record<string, string> = {
  'Drow': 'Dark Elf',
  'Drow Elf': 'Dark Elf',
  'Halfelf': 'Half-Elf',
  'Half-Orc': 'Half-Orc',
  'Halforc': 'Half-Orc',
  'High-Elf': 'High Elf',
  'Wood-Elf': 'Wood Elf',
  'Dark Elf': 'Dark Elf'
};

// Valid D&D 5e backgrounds (PHB)
const VALID_BACKGROUNDS = new Set([
  'Acolyte', 'Criminal', 'Folk Hero', 'Noble', 'Sage',
  'Soldier', 'Outlander', 'Entertainer', 'Charlatan', 'Guild Artisan',
  'Guild Member', 'Hermit', 'Urchin', 'Far Traveler', 'Knight'
]);

// Background aliases for normalization
const BACKGROUND_ALIASES: Record<string, string> = {
  'Guild Member': 'Guild Artisan',
  'Folk Hero': 'Folk Hero'
};

// Ability score stat IDs for D&D Beyond
const DNDBEYOND_STAT_IDS: Record<number, Ability> = {
  1: 'strength',
  2: 'dexterity',
  3: 'constitution',
  4: 'intelligence',
  5: 'wisdom',
  6: 'charisma'
};

/**
 * Detects the import format from the JSON structure
 */
export function detectFormat(json: unknown): ImportFormat {
  if (!json || typeof json !== 'object') {
    return 'unknown';
  }

  const data = json as Record<string, unknown>;

  // D&D Beyond format check
  if ('data' in data) {
    const inner = data.data;
    if (inner && typeof inner === 'object') {
      const innerData = inner as Record<string, unknown>;
      if ('classes' in innerData && 'stats' in innerData) {
        return 'dndbeyond';
      }
    }
  }

  // Roll20 format check
  if ('character' in data) {
    const char = data.character;
    if (char && typeof char === 'object') {
      const charData = char as Record<string, unknown>;
      if ('attributes' in charData) {
        return 'roll20';
      }
    }
  }

  // Foundry VTT format check
  if ('type' in data && data.type === 'character' && 'data' in data) {
    const inner = data.data;
    if (inner && typeof inner === 'object') {
      const innerData = inner as Record<string, unknown>;
      if ('abilities' in innerData && 'classes' in innerData) {
        return 'foundry';
      }
    }
  }

  // Generic format check
  if ('name' in data && 'className' in data && 'abilityScores' in data) {
    return 'generic';
  }
  if ('name' in data && 'race' in data && 'level' in data) {
    return 'generic';
  }

  return 'unknown';
}

/**
 * Validates imported character data
 */
export function validateImport(data: unknown, format: ImportFormat): ImportValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Invalid import data: expected an object'], warnings: [] };
  }

  let parsedData: Partial<ImportedCharacterData>;

  // Parse based on format
  switch (format) {
    case 'dndbeyond':
      parsedData = parseDndBeyondForValidation(data);
      break;
    case 'roll20':
      parsedData = parseRoll20ForValidation(data);
      break;
    case 'foundry':
      parsedData = parseFoundryForValidation(data);
      break;
    case 'generic':
      parsedData = parseGenericForValidation(data);
      break;
    default:
      return { valid: false, errors: [`Unknown import format: ${format}`], warnings: [] };
  }

  // Validate required fields
  if (!parsedData.name || parsedData.name.trim() === '') {
    errors.push('Character name is required');
  }

  if (!parsedData.className) {
    errors.push('Class is required');
  } else if (!VALID_CLASSES.has(parsedData.className)) {
    // Check if it matches case-insensitively
    const lowerClass = parsedData.className.toLowerCase();
    const isValidClass = Array.from(VALID_CLASSES).some(c => c.toLowerCase() === lowerClass);
    if (!isValidClass) {
      errors.push(`Invalid class "${parsedData.className}": not a valid D&D 5e class`);
    }
  }

  if (!parsedData.raceName) {
    errors.push('Race is required');
  } else {
    // Normalize and check
    const normalized = normalizeRaceName(parsedData.raceName);
    if (!VALID_RACES.has(normalized) && !RACE_ALIASES[parsedData.raceName]) {
      const lowerRace = parsedData.raceName.toLowerCase();
      const isValidRace = Array.from(VALID_RACES).some(r => r.toLowerCase() === lowerRace);
      if (!isValidRace) {
        errors.push(`Invalid race "${parsedData.raceName}": not a valid D&D 5e race`);
      }
    }
  }

  if (!parsedData.backgroundName) {
    errors.push('Background is required');
  } else {
    const normalized = normalizeBackgroundName(parsedData.backgroundName);
    if (!VALID_BACKGROUNDS.has(normalized) && !BACKGROUND_ALIASES[parsedData.backgroundName]) {
      const lowerBg = parsedData.backgroundName.toLowerCase();
      const isValidBg = Array.from(VALID_BACKGROUNDS).some(b => b.toLowerCase() === lowerBg);
      if (!isValidBg) {
        errors.push(`Invalid background "${parsedData.backgroundName}": not a valid D&D 5e background`);
      }
    }
  }

  // Validate level
  if (parsedData.level !== undefined) {
    if (parsedData.level < 1 || parsedData.level > 20) {
      errors.push(`Invalid level ${parsedData.level}: must be between 1 and 20`);
    }
  }

  // Validate ability scores
  if (parsedData.abilityScores) {
    const abilities: Ability[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
    for (const ability of abilities) {
      const score = parsedData.abilityScores[ability];
      if (score !== undefined) {
        if (score < 1 || score > 30) {
          errors.push(`Invalid ${ability} score ${score}: must be between 1 and 30`);
        }
        // Warning for scores outside typical PC range (3-20)
        if (score < 3 || score > 20) {
          warnings.push(`${ability} score ${score} is outside typical PC range (3-20)`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

// Validation parsing helpers

function parseDndBeyondForValidation(data: unknown): Partial<ImportedCharacterData> {
  const json = data as Record<string, unknown>;
  const characterData = json.data as Record<string, unknown> | undefined;
  if (!characterData) return { name: '' };

  const name = characterData.name as string ?? '';
  const classes = characterData.classes as Array<Record<string, unknown>> ?? [];
  const race = characterData.race as Record<string, unknown> | undefined;
  const background = characterData.background as Record<string, unknown> | undefined;

  const className = classes[0]?.definition
    ? (classes[0].definition as Record<string, unknown>).name as string
    : undefined;

  return {
    name,
    className,
    raceName: race?.fullName as string ?? race?.baseRaceName as string,
    backgroundName: background?.definition
      ? (background.definition as Record<string, unknown>).name as string
      : undefined,
    level: classes.reduce((sum, c) => sum + ((c.level as number) ?? 0), 0),
    abilityScores: parseDndBeyondStats(characterData.stats)
  };
}

function parseRoll20ForValidation(data: unknown): Partial<ImportedCharacterData> {
  const json = data as Record<string, unknown>;
  const character = json.character as Record<string, unknown> | undefined;
  if (!character) return { name: '' };

  return {
    name: character.name as string ?? '',
    className: character.class as string,
    raceName: character.race as string,
    backgroundName: character.background as string,
    level: character.level as number,
    abilityScores: parseRoll20Attributes(character.attributes as Record<string, unknown> | undefined)
  };
}

function parseFoundryForValidation(data: unknown): Partial<ImportedCharacterData> {
  const json = data as Record<string, unknown>;
  const characterData = json.data as Record<string, unknown> | undefined;
  if (!characterData) return { name: '' };

  const details = characterData.details as Record<string, unknown> | undefined;
  const classes = characterData.classes as Array<Record<string, unknown>> ?? [];

  return {
    name: json.name as string ?? '',
    className: classes[0]?.name as string,
    raceName: details?.race as string,
    backgroundName: details?.background as string,
    level: classes.reduce((sum, c) => {
      const classData = c.data as Record<string, unknown> | undefined;
      return sum + ((classData?.levels as number) ?? 0);
    }, 0),
    abilityScores: parseFoundryAbilities(characterData.abilities as Record<string, unknown> | undefined)
  };
}

function parseGenericForValidation(data: unknown): Partial<ImportedCharacterData> {
  const json = data as Record<string, unknown>;

  return {
    name: json.name as string ?? '',
    className: json.className as string,
    raceName: json.race as string,
    backgroundName: json.background as string,
    level: json.level as number,
    abilityScores: json.abilityScores as AbilityScoresData
  };
}

// Ability score parsing helpers

function parseDndBeyondStats(stats: unknown): AbilityScoresData {
  const scores: AbilityScoresData = {
    strength: 10, dexterity: 10, constitution: 10,
    intelligence: 10, wisdom: 10, charisma: 10
  };

  if (!stats || !Array.isArray(stats)) return scores;

  for (const stat of stats) {
    const statData = stat as Record<string, unknown>;
    const id = statData.id as number;
    const value = typeof statData.value === 'number' ? statData.value : 10;
    const ability = DNDBEYOND_STAT_IDS[id];
    if (ability) {
      scores[ability] = value;
    }
  }

  return scores;
}

function parseRoll20Attributes(attributes: Record<string, unknown> | undefined): AbilityScoresData {
  const scores: AbilityScoresData = {
    strength: 10, dexterity: 10, constitution: 10,
    intelligence: 10, wisdom: 10, charisma: 10
  };

  if (!attributes) return scores;

  const attrMap: Record<string, Ability> = {
    strength: 'strength', dexterity: 'dexterity', constitution: 'constitution',
    intelligence: 'intelligence', wisdom: 'wisdom', charisma: 'charisma'
  };

  for (const [key, ability] of Object.entries(attrMap)) {
    const attr = attributes[key] as Record<string, unknown> | undefined;
    if (attr && typeof attr.value === 'number') {
      scores[ability] = attr.value;
    }
  }

  return scores;
}

function parseFoundryAbilities(abilities: Record<string, unknown> | undefined): AbilityScoresData {
  const scores: AbilityScoresData = {
    strength: 10, dexterity: 10, constitution: 10,
    intelligence: 10, wisdom: 10, charisma: 10
  };

  if (!abilities) return scores;

  const abilityMap: Record<string, Ability> = {
    str: 'strength', dex: 'dexterity', con: 'constitution',
    int: 'intelligence', wis: 'wisdom', cha: 'charisma'
  };

  for (const [key, ability] of Object.entries(abilityMap)) {
    const abilityData = abilities[key] as Record<string, unknown> | undefined;
    if (abilityData && typeof abilityData.value === 'number') {
      scores[ability] = abilityData.value;
    }
  }

  return scores;
}

/**
 * Normalizes a race name to match internal format
 */
function normalizeRaceName(raceName: string | undefined): string {
  if (!raceName) return 'Human';

  // Check aliases first
  const alias = RACE_ALIASES[raceName];
  if (alias) return alias;

  // Check if it's a valid race
  if (VALID_RACES.has(raceName)) return raceName;

  // Try case-insensitive match
  const lowerName = raceName.toLowerCase();
  for (const validRace of VALID_RACES) {
    if (validRace.toLowerCase() === lowerName) {
      return validRace;
    }
  }

  // Return as-is if no match found
  return raceName;
}

/**
 * Normalizes a class name to match internal format
 */
function normalizeClassName(className: string | undefined): string {
  if (!className) return 'Fighter';

  // Capitalize first letter
  const capitalized = className.charAt(0).toUpperCase() + className.slice(1).toLowerCase();

  if (VALID_CLASSES.has(capitalized)) return capitalized;

  // Try case-insensitive match
  const lowerName = className.toLowerCase();
  for (const validClass of VALID_CLASSES) {
    if (validClass.toLowerCase() === lowerName) {
      return validClass;
    }
  }

  return capitalized;
}

/**
 * Normalizes a background name to match internal format
 */
function normalizeBackgroundName(backgroundName: string | undefined): string {
  if (!backgroundName) return 'Acolyte';

  // Check aliases
  const alias = BACKGROUND_ALIASES[backgroundName];
  if (alias) return alias;

  // Check if valid
  if (VALID_BACKGROUNDS.has(backgroundName)) return backgroundName;

  // Try case-insensitive match
  const lowerName = backgroundName.toLowerCase();
  for (const validBg of VALID_BACKGROUNDS) {
    if (validBg.toLowerCase() === lowerName) {
      return validBg;
    }
  }

  return backgroundName;
}

/**
 * Parses a number value, handling strings and nulls
 */
function parseNumber(value: unknown, defaultValue: number = 10): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  }
  return defaultValue;
}

// Full parsing functions for each format

function parseDndBeyondCharacter(data: unknown): ImportedCharacterData {
  const json = data as Record<string, unknown>;
  const characterData = json.data as Record<string, unknown>;

  const name = characterData.name as string ?? 'Unknown';
  const race = characterData.race as Record<string, unknown> | undefined;
  const background = characterData.background as Record<string, unknown> | undefined;
  const classes = characterData.classes as Array<Record<string, unknown>> ?? [];
  const stats = characterData.stats as Array<Record<string, unknown>> ?? [];

  // Get primary class and level
  const primaryClass = classes[0];
  const primaryClassName = primaryClass?.definition
    ? (primaryClass.definition as Record<string, unknown>).name as string
    : 'Fighter';
  const totalLevel = classes.reduce((sum, c) => sum + ((c.level as number) ?? 0), 0);

  // Parse ability scores
  const abilityScores = parseDndBeyondStats(stats);

  // Parse equipment
  const equipment: ImportedEquipment[] = [];
  const inventory = characterData.inventory as Array<Record<string, unknown>> ?? [];
  for (const item of inventory) {
    const definition = item.definition as Record<string, unknown> | undefined;
    if (definition) {
      equipment.push({
        name: definition.name as string ?? 'Unknown',
        quantity: item.quantity as number ?? 1,
        type: definition.type as string,
        weight: definition.weight as number,
        value: definition.cost as number
      });
    }
  }

  // Parse gold
  const currencies = characterData.currencies as Record<string, unknown> | undefined;
  let gold: GoldAmount | undefined;
  if (currencies) {
    gold = {
      gp: currencies.gp as number,
      sp: currencies.sp as number,
      cp: currencies.cp as number,
      pp: currencies.pp as number,
      ep: currencies.ep as number
    };
  }

  // Parse spells
  const spells: ImportedSpell[] = [];
  const spellList = characterData.spells as Array<Record<string, unknown>> ?? [];
  for (const spell of spellList) {
    const definition = spell.definition as Record<string, unknown> | undefined;
    if (definition) {
      spells.push({
        name: definition.name as string ?? 'Unknown',
        level: definition.level as number ?? 0,
        school: definition.school as string,
        description: definition.description as string
      });
    }
  }

  // Parse features
  const features: ImportedFeature[] = [];
  const featureList = characterData.features as Array<Record<string, unknown>> ?? [];
  for (const feature of featureList) {
    const definition = feature.definition as Record<string, unknown> | undefined;
    if (definition) {
      features.push({
        name: definition.name as string ?? 'Unknown',
        description: definition.description as string,
        level: definition.level as number
      });
    }
  }

  // Parse proficiencies
  const proficiencies: ImportedProficiency[] = [];
  const proficiencyList = characterData.proficiencies as Array<Record<string, unknown>> ?? [];
  for (const prof of proficiencyList) {
    const definition = prof.definition as Record<string, unknown> | undefined;
    if (definition) {
      proficiencies.push({
        type: mapProficiencyType(definition.type as string),
        name: definition.name as string,
        expertise: prof.expertise as boolean ?? false
      });
    }
  }

  // Multiclass info
  let multiclass: MulticlassEntry[] | undefined;
  if (classes.length > 1) {
    multiclass = classes.map(c => ({
      className: (c.definition as Record<string, unknown>).name as string,
      level: c.level as number
    }));
  }

  return {
    name,
    className: normalizeClassName(primaryClassName),
    raceName: normalizeRaceName(race?.fullName as string ?? race?.baseRaceName as string),
    backgroundName: normalizeBackgroundName(
      background?.definition
        ? (background.definition as Record<string, unknown>).name as string
        : undefined
    ),
    abilityScores,
    level: totalLevel,
    experience: (characterData.xp as number) ?? 0,
    proficiencies: proficiencies.map(p => ({
      type: p.type,
      name: p.name,
      expertise: p.expertise ?? false
    })),
    equipment: equipment.length > 0 ? equipment : undefined,
    gold,
    spells: spells.length > 0 ? spells : undefined,
    features: features.length > 0 ? features : undefined,
    multiclass
  };
}

function parseRoll20Character(data: unknown): ImportedCharacterData {
  const json = data as Record<string, unknown>;
  const character = json.character as Record<string, unknown>;

  const name = character.name as string ?? 'Unknown';
  const className = character.class as string ?? 'Fighter';
  const race = character.race as string ?? 'Human';
  const background = character.background as string ?? 'Acolyte';
  const level = character.level as number ?? 1;

  const attributes = character.attributes as Record<string, unknown> | undefined;
  const abilityScores = parseRoll20Attributes(attributes);

  // Parse equipment
  const equipment: ImportedEquipment[] = [];
  const inventory = character.inventory as Array<Record<string, unknown>> ?? [];
  for (const item of inventory) {
    equipment.push({
      name: item.name as string ?? 'Unknown',
      quantity: item.quantity as number ?? 1,
      type: item.type as string,
      weight: item.weight as number,
      value: item.value as number
    });
  }

  // Parse gold
  const gold: GoldAmount | undefined = character.gold
    ? {
        gp: (character.gold as Record<string, unknown>).gp as number,
        sp: (character.gold as Record<string, unknown>).sp as number,
        cp: (character.gold as Record<string, unknown>).cp as number
      }
    : undefined;

  // Parse spells
  const spells: ImportedSpell[] = [];
  const spellList = character.spells as Array<Record<string, unknown>> ?? [];
  for (const spell of spellList) {
    spells.push({
      name: spell.name as string ?? 'Unknown',
      level: spell.level as number ?? 0
    });
  }

  // Parse proficiencies
  const proficiencies: ImportedProficiency[] = [];
  const profList = character.proficiencies as Array<string> ?? [];
  for (const prof of profList) {
    proficiencies.push({
      type: 'skill',
      name: prof as string,
      expertise: false
    });
  }

  return {
    name,
    className: normalizeClassName(className),
    raceName: normalizeRaceName(race),
    backgroundName: normalizeBackgroundName(background),
    abilityScores,
    level,
    experience: (character.experience as number) ?? 0,
    proficiencies: proficiencies.map(p => ({
      type: p.type,
      name: p.name,
      expertise: p.expertise ?? false
    })),
    equipment: equipment.length > 0 ? equipment : undefined,
    gold,
    spells: spells.length > 0 ? spells : undefined
  };
}

function parseFoundryCharacter(data: unknown): ImportedCharacterData {
  const json = data as Record<string, unknown>;
  const characterData = json.data as Record<string, unknown>;

  const name = json.name as string ?? 'Unknown';
  const details = characterData.details as Record<string, unknown> | undefined;
  const classes = characterData.classes as Array<Record<string, unknown>> ?? [];

  const primaryClass = classes[0];
  const primaryClassName = primaryClass?.name as string ?? 'Fighter';
  const totalLevel = classes.reduce((sum, c) => {
    const classData = c.data as Record<string, unknown> | undefined;
    return sum + ((classData?.levels as number) ?? 0);
  }, 0);

  const abilities = characterData.abilities as Record<string, unknown> | undefined;
  const abilityScores = parseFoundryAbilities(abilities);

  // Parse equipment
  const equipment: ImportedEquipment[] = [];
  const items = characterData.items as Array<Record<string, unknown>> ?? [];
  for (const item of items) {
    equipment.push({
      name: item.name as string ?? 'Unknown',
      quantity: item.quantity as number ?? 1,
      type: item.type as string,
      weight: item.weight as number
    });
  }

  // Parse gold
  const currency = characterData.currency as Record<string, unknown> | undefined;
  let gold: GoldAmount | undefined;
  if (currency) {
    gold = {
      gp: currency.gp as number,
      sp: currency.sp as number,
      cp: currency.cp as number,
      pp: currency.pp as number,
      ep: currency.ep as number
    };
  }

  // Parse spells
  const spells: ImportedSpell[] = [];
  const spellList = characterData.spells as Array<Record<string, unknown>> ?? [];
  for (const spell of spellList) {
    spells.push({
      name: spell.name as string ?? 'Unknown',
      level: spell.level as number ?? 0,
      school: spell.school as string
    });
  }

  // Multiclass info
  let multiclass: MulticlassEntry[] | undefined;
  if (classes.length > 1) {
    multiclass = classes.map(c => ({
      className: c.name as string,
      level: (c.data as Record<string, unknown>)?.levels as number
    }));
  }

  return {
    name,
    className: normalizeClassName(primaryClassName),
    raceName: normalizeRaceName(details?.race as string),
    backgroundName: normalizeBackgroundName(details?.background as string),
    abilityScores,
    level: totalLevel,
    experience: (characterData.details as Record<string, unknown> | undefined)?.xp as number ?? 0,
    proficiencies: [],
    equipment: equipment.length > 0 ? equipment : undefined,
    gold,
    spells: spells.length > 0 ? spells : undefined,
    multiclass
  };
}

function parseGenericCharacter(data: unknown): ImportedCharacterData {
  const json = data as Record<string, unknown>;

  const name = json.name as string ?? 'Unknown';
  const className = json.className as string ?? 'Fighter';
  const race = json.race as string ?? 'Human';
  const background = json.background as string ?? 'Acolyte';
  const level = json.level as number ?? 1;
  const experience = json.experience as number ?? 0;

  // Parse ability scores with defaults
  const inputScores = json.abilityScores as Record<string, unknown> | undefined;
  const abilityScores: AbilityScoresData = {
    strength: parseNumber(inputScores?.strength, 10),
    dexterity: parseNumber(inputScores?.dexterity, 10),
    constitution: parseNumber(inputScores?.constitution, 10),
    intelligence: parseNumber(inputScores?.intelligence, 10),
    wisdom: parseNumber(inputScores?.wisdom, 10),
    charisma: parseNumber(inputScores?.charisma, 10)
  };

  // Parse equipment
  const equipment: ImportedEquipment[] = [];
  const equipmentList = json.equipment as Array<Record<string, unknown>> ?? [];
  for (const item of equipmentList) {
    equipment.push({
      name: item.name as string ?? 'Unknown',
      quantity: item.quantity as number ?? 1,
      type: item.type as string,
      weight: item.weight as number,
      value: item.value as number
    });
  }

  // Parse gold
  const goldData = json.gold as Record<string, unknown> | undefined;
  let gold: GoldAmount | undefined;
  if (goldData) {
    gold = {
      gp: goldData.gp as number,
      sp: goldData.sp as number,
      cp: goldData.cp as number,
      pp: goldData.pp as number,
      ep: goldData.ep as number
    };
  }

  // Parse spells
  const spells: ImportedSpell[] = [];
  const spellList = json.spells as Array<Record<string, unknown>> ?? [];
  for (const spell of spellList) {
    spells.push({
      name: spell.name as string ?? 'Unknown',
      level: spell.level as number ?? 0,
      school: spell.school as string,
      description: spell.description as string
    });
  }

  // Parse proficiencies
  const proficiencies: ImportedProficiency[] = [];
  const profList = json.proficiencies as Array<Record<string, unknown>> ?? [];
  for (const prof of profList) {
    proficiencies.push({
      type: mapProficiencyType(prof.type as string),
      name: prof.name as string,
      expertise: prof.expertise as boolean ?? false
    });
  }

  // Parse features
  const features: ImportedFeature[] = [];
  const featureList = json.features as Array<Record<string, unknown>> ?? [];
  for (const feature of featureList) {
    features.push({
      name: feature.name as string ?? 'Unknown',
      description: feature.description as string,
      source: feature.source as string,
      level: feature.level as number
    });
  }

  // Parse character traits
  const traits = json.traits as Array<string> | undefined;
  const ideals = json.ideals as Array<string> | undefined;
  const bonds = json.bonds as Array<string> | undefined;
  const flaws = json.flaws as Array<string> | undefined;
  const backstory = json.backstory as string | undefined;

  return {
    name,
    className: normalizeClassName(className),
    raceName: normalizeRaceName(race),
    backgroundName: normalizeBackgroundName(background),
    abilityScores,
    level,
    experience,
    proficiencies: proficiencies.map(p => ({
      type: p.type,
      name: p.name,
      expertise: p.expertise ?? false
    })),
    equipment: equipment.length > 0 ? equipment : undefined,
    gold,
    spells: spells.length > 0 ? spells : undefined,
    features: features.length > 0 ? features : undefined,
    traits,
    ideals,
    bonds,
    flaws,
    backstory
  };
}

/**
 * Maps a proficiency type string to the correct type
 */
function mapProficiencyType(type: string): ImportedProficiency['type'] {
  const typeMap: Record<string, ImportedProficiency['type']> = {
    'skill': 'skill',
    'savingThrow': 'savingThrow',
    'saving_throw': 'savingThrow',
    'weapon': 'weapon',
    'armor': 'armor',
    'tool': 'tool',
    'language': 'language'
  };
  return typeMap[type.toLowerCase()] ?? 'skill';
}

/**
 * Main class for importing characters from various external formats
 */
export class CharacterImport {
  /**
   * Imports a character from external JSON data
   * @param json The JSON data to import
   * @param format Optional format specification (auto-detected if not provided)
   * @returns A Promise resolving to ImportedCharacterData
   */
  static async importCharacter(json: unknown, format?: ImportFormat): Promise<ImportedCharacterData> {
    // Validate input is an object
    if (!json || typeof json !== 'object') {
      throw new Error('Invalid import data: expected an object');
    }

    // Auto-detect format if not provided
    const detectedFormat = format ?? detectFormat(json);

    if (detectedFormat === 'unknown') {
      throw new Error('Could not detect import format. Please specify a format explicitly.');
    }

    // Parse based on format
    switch (detectedFormat) {
      case 'dndbeyond':
        return parseDndBeyondCharacter(json);
      case 'roll20':
        return parseRoll20Character(json);
      case 'foundry':
        return parseFoundryCharacter(json);
      case 'generic':
        return parseGenericCharacter(json);
      default:
        throw new Error(`Unknown import format: ${detectedFormat}`);
    }
  }
}