/**
 * WorldBuilder - AI-powered world content generation agent.
 *
 * Generates world content on-demand including regions, locations, encounters,
 * and dungeons. Maintains world state for consistency across generated content.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder, PromptTemplate } from '../client/PromptBuilder';

/**
 * World theme options
 */
export type WorldTheme = 'fantasy' | 'horror' | 'sci-fi' | 'post-apocalyptic';

/**
 * World tone options
 */
export type WorldTone = 'heroic' | 'dark' | 'whimsical';

/**
 * Location type options
 */
export type LocationType = 'town' | 'dungeon' | 'wilderness' | 'landmark';

/**
 * Encounter difficulty options
 */
export type EncounterDifficulty = 'easy' | 'medium' | 'hard' | 'deadly';

/**
 * Context for world generation
 */
export interface WorldContext {
  /** Theme of the world */
  theme: WorldTheme;
  /** Existing regions in the world */
  regions?: string[];
  /** Character level for scaling */
  level?: number;
  /** Tone of the world */
  tone?: WorldTone;
}

/**
 * Generated region data
 */
export interface RegionData {
  /** Region name */
  name: string;
  /** Region description */
  description: string;
  /** Locations within the region */
  locations: string[];
  /** Random encounters for the region */
  encounters: string[];
  /** NPCs in the region */
  npcs: string[];
  /** Connected regions */
  connections: string[];
}

/**
 * Generated location data
 */
export interface LocationData {
  /** Location name */
  name: string;
  /** Location type */
  type: LocationType;
  /** Location description */
  description: string;
  /** Points of interest */
  pointsOfInterest: string[];
  /** NPCs at this location */
  npcs: string[];
}

/**
 * Generated encounter data
 */
export interface EncounterData {
  /** Encounter name */
  name: string;
  /** Encounter description */
  description: string;
  /** Creatures in the encounter */
  creatures: string[];
  /** Encounter difficulty */
  difficulty: EncounterDifficulty;
  /** Optional rewards */
  rewards?: string[];
}

/**
 * Dungeon generation options
 */
export interface DungeonOptions {
  /** Number of rooms */
  roomCount?: number;
  /** Has boss encounter */
  hasBoss?: boolean;
  /** Contains puzzles */
  hasPuzzles?: boolean;
  /** Contains traps */
  hasTraps?: boolean;
}

/**
 * Dungeon data
 */
export interface DungeonData {
  /** Dungeon name */
  name: string;
  /** Dungeon type */
  type: 'dungeon';
  /** Dungeon description */
  description: string;
  /** Points of interest (rooms, chambers) */
  pointsOfInterest: string[];
  /** NPCs (monsters, bosses) */
  npcs: string[];
  /** Number of rooms */
  roomCount: number;
  /** Has boss encounter */
  hasBoss: boolean;
  /** Contains puzzles */
  hasPuzzles: boolean;
  /** Contains traps */
  hasTraps: boolean;
}

/**
 * Region generation prompt template
 */
const REGION_TEMPLATE: PromptTemplate = {
  id: 'world-region',
  system: `You are an expert world builder for tabletop RPGs. Generate rich, immersive regions that fit the specified theme and tone. Be creative but consistent with the world's lore.`,
  template: `Generate a unique region for a {{theme}} world with a {{tone}} tone.

{{#if existingRegions}}
Existing regions in this world: {{existingRegions}}
Ensure your new region is distinct and connects meaningfully to these.
{{/if}}

{{#if level}}
This region should be appropriate for characters of level {{level}}.
{{/if}}

Provide your response in the following JSON format:
{
  "name": "Region Name",
  "description": "A vivid description of the region (2-3 sentences)",
  "locations": ["Location 1", "Location 2", "Location 3"],
  "encounters": ["Encounter 1", "Encounter 2"],
  "npcs": ["NPC 1", "NPC 2"],
  "connections": ["Connected Region 1"]
}

Be creative and detailed. The region should feel alive and full of adventure possibilities.`,
  examples: [
    {
      input: { theme: 'fantasy', tone: 'heroic', level: 5 },
      output: JSON.stringify({
        name: 'The Sunfire Plains',
        description: 'Golden grasslands stretch to the horizon, dotted with ancient standing stones and small farming villages. The region is known for its noble knights and chivalric traditions.',
        locations: ['Whitekeep Castle', 'Fairhaven Village', 'The Standing Stones of Auld', 'Gleaming River'],
        encounters: ['Patrol of Knights', 'Wild Griffons', 'Bandit Ambush'],
        npcs: ['Sir Galahad the Bright', 'Elder Mira of Fairhaven', 'Traveling Merchant Finn'],
        connections: ['Darkwood Forest'],
      }),
    },
    {
      input: { theme: 'horror', tone: 'dark', level: 3 },
      output: JSON.stringify({
        name: 'Fogwood',
        description: 'A perpetually mist-shrouded forest where shadows move of their own accord. Travelers speak in whispers of the ancient evils that lurk beneath the twisted trees.',
        locations: ['Abandoned Chapel', 'Witchs Hut', 'The Drowning Pool', 'Forgotten Cemetery'],
        encounters: ['Restless Spirits', 'Cursed Wolves', 'Shadow Stalkers'],
        npcs: ['The Weeping Widow', 'Mad Old Henrik', 'The Shadow Priest'],
        connections: ['The Blighted Lands'],
      }),
    },
  ],
  maxExamples: 2,
};

/**
 * Location generation prompt template
 */
const LOCATION_TEMPLATE: PromptTemplate = {
  id: 'world-location',
  system: `You are an expert location designer for tabletop RPGs. Create vivid, memorable locations with interesting details that inspire adventure.`,
  template: `Generate a detailed {{type}} location within the region "{{region}}".

The world theme is {{theme}} with a {{tone}} tone.

{{#if level}}
This location should be appropriate for characters of level {{level}}.
{{/if}}

Provide your response in the following JSON format:
{
  "name": "Location Name",
  "type": "{{type}}",
  "description": "A vivid description of the location (2-3 sentences)",
  "pointsOfInterest": ["POI 1", "POI 2", "POI 3"],
  "npcs": ["NPC 1", "NPC 2"]
}

Make the location feel alive and ready for adventure.`,
  examples: [
    {
      input: { type: 'town', region: 'Sunfire Plains', theme: 'fantasy', tone: 'heroic' },
      output: JSON.stringify({
        name: 'Fairhaven Village',
        type: 'town',
        description: 'A peaceful farming village with white-washed cottages and flower boxes in every window. The town square features a ancient well said to grant wishes to the pure of heart.',
        pointsOfInterest: ['The Wishing Well', 'Village Square', 'Giles General Store', 'The Rusty Plow Inn'],
        npcs: ['Mayor Thomas Greenfield', 'Giles the Shopkeeper', 'Innkeeper Martha'],
      }),
    },
    {
      input: { type: 'dungeon', region: 'Fogwood', theme: 'horror', tone: 'dark', level: 4 },
      output: JSON.stringify({
        name: 'The Drowning Pool',
        type: 'dungeon',
        description: 'A murky pool in a natural cave, lit by phosphorescent fungi. Strange whispers echo from the depths, and bones are visible beneath the dark water.',
        pointsOfInterest: ['The Murky Shore', 'Fungal Gardens', 'The Drowned Altar', 'Hidden Cache'],
        npcs: ['The Waterlogged Corpse', 'Echo Spirit', 'Guardian Nixie'],
      }),
    },
  ],
  maxExamples: 2,
};

/**
 * Encounter generation prompt template
 */
const ENCOUNTER_TEMPLATE: PromptTemplate = {
  id: 'world-encounter',
  system: `You are an expert encounter designer for tabletop RPGs. Create balanced, exciting encounters that challenge players appropriately.`,
  template: `Generate a {{difficulty}} encounter for level {{level}} characters in {{terrain}} terrain.

The world theme is {{theme}} with a {{tone}} tone.

Provide your response in the following JSON format:
{
  "name": "Encounter Name",
  "description": "Brief description of the encounter setup",
  "creatures": ["Creature 1", "Creature 2"],
  "difficulty": "{{difficulty}}",
  "rewards": ["Reward 1", "Reward 2"]
}

Make the encounter interesting and memorable, with tactical possibilities.`,
  examples: [
    {
      input: { difficulty: 'medium', level: 3, terrain: 'forest', theme: 'fantasy', tone: 'heroic' },
      output: JSON.stringify({
        name: 'Goblin Ambush',
        description: 'A band of goblins has set up a clever ambush using pit traps and net launchers. They demand tribute for safe passage.',
        creatures: ['Goblin Scout (x2)', 'Goblin Warrior (x3)', 'Goblin Boss'],
        difficulty: 'medium',
        rewards: ['Shortsword of minor flame', 'Pouch of gold coins (15gp)', 'Goblin treasure map'],
      }),
    },
    {
      input: { difficulty: 'deadly', level: 5, terrain: 'ruins', theme: 'horror', tone: 'dark' },
      output: JSON.stringify({
        name: 'The Unhallowed Rite',
        description: 'A cult performs a forbidden ritual atop ancient ruins. Their chanting has drawn attention from beyond the grave.',
        creatures: ['Cult Leader', 'Cultist (x4)', 'Shadow Demon', 'Skeletal Guardian (x6)'],
        difficulty: 'deadly',
        rewards: ['Ritual Dagger +1', 'Amulet of Protection from Evil', 'Forbidden Tome of Secrets'],
      }),
    },
  ],
  maxExamples: 2,
};

/**
 * Dungeon generation prompt template
 */
const DUNGEON_TEMPLATE: PromptTemplate = {
  id: 'world-dungeon',
  system: `You are an expert dungeon designer for tabletop RPGs. Create immersive, challenging dungeons with interesting layouts and encounters.`,
  template: `Generate a dungeon for level {{level}} characters with a {{theme}} theme.

Dungeon specifics:
- Rooms: {{roomCount}}
- Has boss encounter: {{hasBoss}}
- Contains puzzles: {{hasPuzzles}}
- Contains traps: {{hasTraps}}

Provide your response in the following JSON format:
{
  "name": "Dungeon Name",
  "type": "dungeon",
  "description": "Vivid description of the dungeon (2-3 sentences)",
  "pointsOfInterest": ["Room 1", "Room 2", "Room 3", "..."],
  "npcs": ["Monster 1", "Boss Monster", "..."],
  "roomCount": {{roomCount}},
  "hasBoss": {{hasBoss}},
  "hasPuzzles": {{hasPuzzles}},
  "hasTraps": {{hasTraps}}
}

Make the dungeon memorable with a strong theme and interesting challenges.`,
  examples: [
    {
      input: { level: 4, theme: 'fantasy', roomCount: 6, hasBoss: true, hasPuzzles: true, hasTraps: false },
      output: JSON.stringify({
        name: 'The Sunken Temple of Aqueous',
        type: 'dungeon',
        description: 'An ancient temple to the water god, now partially flooded. Intricate water clocks and mechanisms control access to deeper chambers.',
        pointsOfInterest: ['Flooded Entry Hall', 'The Water Clock Chamber', 'Priest Quarters', 'The Drowned Library', 'Flooded Treasury', 'Sanctum of Aqueous'],
        npcs: ['Water Elemental Guardian', 'Drowned Priest (x3)', 'Temple Custodian Golem', 'High Priest Nereus'],
        roomCount: 6,
        hasBoss: true,
        hasPuzzles: true,
        hasTraps: false,
      }),
    },
    {
      input: { level: 6, theme: 'horror', roomCount: 8, hasBoss: true, hasPuzzles: false, hasTraps: true },
      output: JSON.stringify({
        name: 'Blackwood Asylum',
        type: 'dungeon',
        description: 'A crumbling asylum where terrible experiments were conducted. The halls still echo with the screams of the past.',
        pointsOfInterest: ['Reception Area', 'Patient Records Room', 'Common Room', 'Solitary Confinement', 'The Operating Theater', 'Secret Laboratory', 'Caretaker Quarters', 'The Wardens Office'],
        npcs: ['Lunatic Escapee (x4)', 'Tormented Spirit (x2)', 'The Surgeon', 'The Headkeeper', 'Dr. Blackwood (Boss)'],
        roomCount: 8,
        hasBoss: true,
        hasPuzzles: false,
        hasTraps: true,
      }),
    },
  ],
  maxExamples: 2,
};

/**
 * Default model to use for world building
 */
const DEFAULT_MODEL = 'llama3';

/**
 * WorldBuilder - Generates world content on-demand using AI.
 *
 * Creates connected regions, maintains world consistency, and generates
 * random encounters for tabletop RPG campaigns.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder();
 * const worldBuilder = new WorldBuilder(client, builder);
 *
 * // Generate a new region
 * const region = await worldBuilder.generateRegion({
 *   theme: 'fantasy',
 *   tone: 'heroic',
 *   level: 5
 * });
 *
 * // Generate a location within the region
 * const location = await worldBuilder.generateLocation(region.name);
 *
 * // Generate an encounter
 * const encounter = await worldBuilder.generateEncounter(3, 'forest');
 * ```
 */
export class WorldBuilder {
  private readonly client: OllamaClient;
  private readonly builder: PromptBuilder;
  private readonly worldState: Map<string, RegionData>;
  private readonly model: string;

  constructor(client: OllamaClient, builder: PromptBuilder, model?: string) {
    this.client = client;
    this.builder = builder;
    this.worldState = new Map<string, RegionData>();
    this.model = model ?? DEFAULT_MODEL;

    // Register templates
    this.builder.addTemplate(REGION_TEMPLATE);
    this.builder.addTemplate(LOCATION_TEMPLATE);
    this.builder.addTemplate(ENCOUNTER_TEMPLATE);
    this.builder.addTemplate(DUNGEON_TEMPLATE);
  }

  /**
   * Generate a new region for the world
   */
  async generateRegion(context: WorldContext): Promise<RegionData> {
    const { system, prompt } = this.builder.build({
      templateId: 'world-region',
      variables: {
        theme: context.theme,
        tone: context.tone ?? 'heroic',
        level: context.level,
        existingRegions: context.regions ?? this.listRegions(),
      },
      includeExamples: true,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.8, // Higher temperature for creativity
      },
    });

    const region = this.parseRegionResponse(response.response);
    this.worldState.set(region.name, region);

    return region;
  }

  /**
   * Generate a location within a region
   */
  async generateLocation(
    regionName: string,
    type: LocationType = 'town',
    options?: { theme?: WorldTheme; tone?: WorldTone; level?: number }
  ): Promise<LocationData> {
    const region = this.worldState.get(regionName);
    if (!region) {
      throw new Error(`Region "${regionName}" not found in world state. Generate the region first.`);
    }

    // Extract context from region or use provided options
    const theme = options?.theme ?? 'fantasy';
    const tone = options?.tone ?? 'heroic';
    const level = options?.level;

    const { system, prompt } = this.builder.build({
      templateId: 'world-location',
      variables: {
        type,
        region: regionName,
        theme,
        tone,
        level,
      },
      includeExamples: true,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.7,
      },
    });

    return this.parseLocationResponse(response.response, type);
  }

  /**
   * Generate an encounter for a given level and terrain
   */
  async generateEncounter(
    level: number,
    terrain: string,
    options?: { theme?: WorldTheme; tone?: WorldTone; difficulty?: EncounterDifficulty }
  ): Promise<EncounterData> {
    const theme = options?.theme ?? 'fantasy';
    const tone = options?.tone ?? 'heroic';
    const difficulty = options?.difficulty ?? 'medium';

    const { system, prompt } = this.builder.build({
      templateId: 'world-encounter',
      variables: {
        level,
        terrain,
        theme,
        tone,
        difficulty,
      },
      includeExamples: true,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.8,
      },
    });

    return this.parseEncounterResponse(response.response, difficulty);
  }

  /**
   * Generate a dungeon with specified options
   */
  async generateDungeon(
    level: number,
    options?: { theme?: WorldTheme; dungeonOptions?: DungeonOptions }
  ): Promise<DungeonData> {
    const theme = options?.theme ?? 'fantasy';
    const dungeonOptions: DungeonOptions = {
      roomCount: options?.dungeonOptions?.roomCount ?? 6,
      hasBoss: options?.dungeonOptions?.hasBoss ?? true,
      hasPuzzles: options?.dungeonOptions?.hasPuzzles ?? false,
      hasTraps: options?.dungeonOptions?.hasTraps ?? true,
    };

    const { system, prompt } = this.builder.build({
      templateId: 'world-dungeon',
      variables: {
        level,
        theme,
        roomCount: dungeonOptions.roomCount,
        hasBoss: dungeonOptions.hasBoss,
        hasPuzzles: dungeonOptions.hasPuzzles,
        hasTraps: dungeonOptions.hasTraps,
      },
      includeExamples: true,
    });

    const response = await this.client.generate({
      model: this.model,
      prompt,
      system,
      options: {
        temperature: 0.7,
      },
    });

    return this.parseDungeonResponse(response.response, dungeonOptions);
  }

  /**
   * Get a stored region by name
   */
  getRegion(name: string): RegionData | undefined {
    return this.worldState.get(name);
  }

  /**
   * List all stored region names
   */
  listRegions(): string[] {
    return Array.from(this.worldState.keys());
  }

  /**
   * Check if a region exists
   */
  hasRegion(name: string): boolean {
    return this.worldState.has(name);
  }

  /**
   * Remove a region from world state
   */
  removeRegion(name: string): boolean {
    return this.worldState.delete(name);
  }

  /**
   * Clear all stored world state
   */
  clearWorldState(): void {
    this.worldState.clear();
  }

  /**
   * Get world state size (number of regions)
   */
  getWorldSize(): number {
    return this.worldState.size;
  }

  /**
   * Parse region response from AI
   */
  private parseRegionResponse(response: string): RegionData {
    try {
      // Try to extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON object found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate required fields
      return {
        name: this.validateString(parsed.name, 'Unnamed Region'),
        description: this.validateString(parsed.description, 'A mysterious region.'),
        locations: this.validateArray(parsed.locations, []),
        encounters: this.validateArray(parsed.encounters, []),
        npcs: this.validateArray(parsed.npcs, []),
        connections: this.validateArray(parsed.connections, []),
      };
    } catch {
      // Return a default region if parsing fails
      return this.getDefaultRegion();
    }
  }

  /**
   * Parse location response from AI
   */
  private parseLocationResponse(response: string, type: LocationType): LocationData {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON object found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        name: this.validateString(parsed.name, 'Unnamed Location'),
        type: this.validateLocationType(parsed.type, type),
        description: this.validateString(parsed.description, 'A mysterious location.'),
        pointsOfInterest: this.validateArray(parsed.pointsOfInterest, []),
        npcs: this.validateArray(parsed.npcs, []),
      };
    } catch {
      return this.getDefaultLocation(type);
    }
  }

  /**
   * Parse encounter response from AI
   */
  private parseEncounterResponse(response: string, difficulty: EncounterDifficulty): EncounterData {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON object found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        name: this.validateString(parsed.name, 'Unknown Encounter'),
        description: this.validateString(parsed.description, 'A dangerous encounter.'),
        creatures: this.validateArray(parsed.creatures, ['Unknown Creature']),
        difficulty: this.validateDifficulty(parsed.difficulty, difficulty),
        rewards: this.validateOptionalArray(parsed.rewards, undefined),
      };
    } catch {
      return this.getDefaultEncounter(difficulty);
    }
  }

  /**
   * Parse dungeon response from AI
   */
  private parseDungeonResponse(response: string, options: DungeonOptions): DungeonData {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON object found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        name: this.validateString(parsed.name, 'Unnamed Dungeon'),
        type: 'dungeon',
        description: this.validateString(parsed.description, 'A mysterious dungeon.'),
        pointsOfInterest: this.validateArray(parsed.pointsOfInterest, []),
        npcs: this.validateArray(parsed.npcs, []),
        roomCount: this.validateNumber(parsed.roomCount, options.roomCount ?? 6),
        hasBoss: this.validateBoolean(parsed.hasBoss, options.hasBoss ?? true),
        hasPuzzles: this.validateBoolean(parsed.hasPuzzles, options.hasPuzzles ?? false),
        hasTraps: this.validateBoolean(parsed.hasTraps, options.hasTraps ?? true),
      };
    } catch {
      return this.getDefaultDungeon(options);
    }
  }

  /**
   * Validate a string value
   */
  private validateString(value: unknown, defaultValue: string): string {
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
    return defaultValue;
  }

  /**
   * Validate an array value
   */
  private validateArray<T>(value: unknown, defaultValue: T[]): T[] {
    if (Array.isArray(value)) {
      const filtered = value.filter((item): item is T => typeof item === 'string' && item.trim().length > 0);
      return filtered.length > 0 ? filtered : defaultValue;
    }
    return defaultValue;
  }

  /**
   * Validate an optional array value
   */
  private validateOptionalArray<T>(value: unknown, defaultValue: T[] | undefined): T[] | undefined {
    if (Array.isArray(value)) {
      const filtered = value.filter((item): item is T => typeof item === 'string' && item.trim().length > 0);
      return filtered.length > 0 ? filtered : defaultValue;
    }
    return defaultValue;
  }

  /**
   * Validate a number value
   */
  private validateNumber(value: unknown, defaultValue: number): number {
    if (typeof value === 'number' && !isNaN(value) && value > 0) {
      return Math.floor(value);
    }
    return defaultValue;
  }

  /**
   * Validate a boolean value
   */
  private validateBoolean(value: unknown, defaultValue: boolean): boolean {
    if (typeof value === 'boolean') {
      return value;
    }
    return defaultValue;
  }

  /**
   * Validate location type
   */
  private validateLocationType(value: unknown, defaultType: LocationType): LocationType {
    const validTypes: LocationType[] = ['town', 'dungeon', 'wilderness', 'landmark'];
    if (typeof value === 'string' && validTypes.includes(value as LocationType)) {
      return value as LocationType;
    }
    return defaultType;
  }

  /**
   * Validate encounter difficulty
   */
  private validateDifficulty(value: unknown, defaultDifficulty: EncounterDifficulty): EncounterDifficulty {
    const validDifficulties: EncounterDifficulty[] = ['easy', 'medium', 'hard', 'deadly'];
    if (typeof value === 'string' && validDifficulties.includes(value as EncounterDifficulty)) {
      return value as EncounterDifficulty;
    }
    return defaultDifficulty;
  }

  /**
   * Get default region for fallback
   */
  private getDefaultRegion(): RegionData {
    return {
      name: 'The Unknown Lands',
      description: 'A mysterious region shrouded in mist. Few who enter return unchanged.',
      locations: ['Mystery Village', 'The Ancient Ruins', 'Crossroads'],
      encounters: ['Wandering Stranger', 'Mysterious Fog'],
      npcs: ['The Guide', 'The Hermit'],
      connections: [],
    };
  }

  /**
   * Get default location for fallback
   */
  private getDefaultLocation(type: LocationType): LocationData {
    const descriptions: Record<LocationType, string> = {
      town: 'A quiet settlement with humble folk.',
      dungeon: 'A dangerous place filled with unknown perils.',
      wilderness: 'Untamed land stretching to the horizon.',
      landmark: 'A notable site of historical or magical significance.',
    };

    return {
      name: `Unnamed ${type.charAt(0).toUpperCase() + type.slice(1)}`,
      type,
      description: descriptions[type],
      pointsOfInterest: ['Main Area'],
      npcs: [],
    };
  }

  /**
   * Get default encounter for fallback
   */
  private getDefaultEncounter(difficulty: EncounterDifficulty): EncounterData {
    return {
      name: 'Unexpected Challenge',
      description: 'A dangerous situation requiring quick thinking.',
      creatures: ['Unknown Threat'],
      difficulty,
      rewards: ['Treasure'],
    };
  }

  /**
   * Get default dungeon for fallback
   */
  private getDefaultDungeon(options: DungeonOptions): DungeonData {
    return {
      name: 'The Forgotten Depths',
      type: 'dungeon',
      description: 'An ancient complex of chambers and passages, long abandoned.',
      pointsOfInterest: Array.from({ length: options.roomCount ?? 6 }, (_, i) => `Room ${i + 1}`),
      npcs: [],
      roomCount: options.roomCount ?? 6,
      hasBoss: options.hasBoss ?? true,
      hasPuzzles: options.hasPuzzles ?? false,
      hasTraps: options.hasTraps ?? true,
    };
  }
}

export default WorldBuilder;