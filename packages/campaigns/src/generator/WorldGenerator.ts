/**
 * WorldGenerator - AI-powered world structure generation
 *
 * Generates complete world structures including regions, locations,
 * connections, and world maps for D&D campaigns.
 */

import { AIService } from '@mudnd/ai-service';
import {
  WorldTemplate,
  RegionTemplate,
  RegionConnection,
  CampaignTheme,
  CampaignTone,
  CampaignLocation,
  EncounterTable,
  CreatureSpawn,
} from '../built-in/Campaign';

/**
 * Connection density between regions
 */
export type ConnectionDensity = 'sparse' | 'moderate' | 'dense';

/**
 * Name style for generated names
 */
export type NameStyle = 'realistic' | 'fantasy' | 'abstract';

/**
 * Options for world generation
 */
export interface WorldGenerationOptions {
  /** Campaign theme */
  theme: CampaignTheme;
  /** Number of regions to generate */
  regions: number;
  /** Connection density between regions */
  connections: ConnectionDensity;
  /** Whether to include dungeons */
  includeDungeons: boolean;
  /** Whether to include wilderness areas */
  includeWilderness: boolean;
  /** Naming style for generated content */
  nameStyle: NameStyle;
  /** Campaign tone */
  tone?: CampaignTone;
  /** Starting character level */
  startingLevel?: number;
  /** World name hint */
  worldNameHint?: string;
}

/**
 * Result of region generation
 */
export interface RegionGenerationResult {
  /** Generated region */
  region: RegionTemplate;
  /** Generated location IDs within the region */
  locations: string[];
}

/**
 * Theme-specific naming patterns for regions
 */
const THEME_NAME_PATTERNS: Record<CampaignTheme, { prefixes: string[]; suffixes: string[] }> = {
  fantasy: {
    prefixes: ['North', 'South', 'East', 'West', 'Upper', 'Lower', 'New', 'Old', 'Greater', 'Lesser'],
    suffixes: ['dale', 'wood', 'haven', 'hold', 'mark', 'shire', 'vale', 'gard', 'ford', 'mere'],
  },
  horror: {
    prefixes: ['Dark', 'Forgotten', 'Lost', 'Cursed', 'Haunted', 'Blighted', 'Shadow', 'Dread'],
    suffixes: ['moor', 'grave', 'hollow', 'crypt', 'wraith', 'manor', 'ruin', 'mist'],
  },
  mystery: {
    prefixes: ['Hidden', 'Secret', 'Silent', 'Whisper', 'Shadow', 'Unknown', 'Lost', 'Veiled'],
    suffixes: ['vale', 'pass', 'keep', 'sanctum', 'enigma', 'mystery', 'depths'],
  },
  political: {
    prefixes: ['High', 'Low', 'Royal', 'Noble', 'Imperial', 'Crown', 'Grand', 'Sovereign'],
    suffixes: ['province', 'duchy', 'county', 'realm', 'kingdom', 'domain', 'territory'],
  },
  exploration: {
    prefixes: ['Far', 'Outer', 'Wild', 'Untamed', 'Distant', 'Unknown', 'New', 'Frontier'],
    suffixes: ['lands', 'reach', 'expanse', 'wilds', 'territory', 'frontier', 'horizon'],
  },
};

/**
 * Region name examples by theme for AI generation
 */
const REGION_EXAMPLES: Record<CampaignTheme, string[]> = {
  fantasy: ['Sunfire Plains', 'Mistwood Forest', 'Ironhold Mountains', 'Crystal Lake', 'Golden Vale'],
  horror: ['Fogwood', 'The Drowning Pool', 'Blackmoor', 'Corpse Hollow', 'The Bleak Lands'],
  mystery: ['Whisper Vale', 'The Hidden Sanctum', 'Shadow Pass', 'Silent Keep', 'Enigma Depths'],
  political: ['Royal Province', 'Grand Duchy', 'Crown Territory', 'Noble Domain', 'Imperial Reach'],
  exploration: ['Far Lands', 'Wild Frontier', 'Distant Horizon', 'Untamed Expanse', 'New Territory'],
};

/**
 * WorldGenerator - Generates world structure using AI
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const worldGen = new WorldGenerator(aiService);
 *
 * // Generate a complete world
 * const world = await worldGen.generateWorld({
 *   theme: 'fantasy',
 *   regions: 5,
 *   connections: 'moderate',
 *   includeDungeons: true,
 *   includeWilderness: true,
 *   nameStyle: 'fantasy'
 * });
 *
 * // Generate a single region
 * const region = await worldGen.generateRegion('fantasy', 'Mystic');
 * ```
 */
export class WorldGenerator {
  private aiService: AIService;
  private generatedRegions: Map<string, RegionTemplate>;

  constructor(aiService: AIService) {
    this.aiService = aiService;
    this.generatedRegions = new Map();
  }

  /**
   * Generate a complete world with regions, locations, and connections
   *
   * @param options - World generation options
   * @returns Promise resolving to complete world template
   */
  async generateWorld(options: WorldGenerationOptions): Promise<WorldTemplate> {
    const opts = { ...getDefaultOptions(), ...options };

    // Generate regions
    const regions: RegionTemplate[] = [];
    const regionNames = await this.suggestRegionNames(opts.theme, opts.regions);

    for (let i = 0; i < opts.regions; i++) {
      const nameHint = regionNames[i] || undefined;
      const region = await this.generateRegion(opts.theme, nameHint, opts.tone, opts.startingLevel);
      regions.push(region);
      this.generatedRegions.set(region.id, region);
    }

    // Generate connections between regions
    const connections = await this.generateConnections(regions, opts.connections);

    // Generate world map ASCII
    const worldMap = this.generateWorldMapAscii(regions, connections);

    return {
      regions,
      connections,
      worldMap,
    };
  }

  /**
   * Generate a single region
   *
   * @param theme - Campaign theme
   * @param nameHint - Optional name hint for the region
   * @param tone - Optional campaign tone
   * @param level - Optional level range for the region
   * @returns Promise resolving to region template
   */
  async generateRegion(
    theme: CampaignTheme,
    nameHint?: string,
    tone?: CampaignTone,
    level?: number
  ): Promise<RegionTemplate> {
    const regionId = this.generateId('region');
    const regionName = nameHint || (await this.generateRegionName(theme));

    // Generate region description using AI
    const description = await this.generateRegionDescription(regionName, theme, tone);

    // Generate location IDs for the region
    const locationCount = Math.floor(Math.random() * 3) + 3; // 3-5 locations
    const locations: string[] = [];

    for (let i = 0; i < locationCount; i++) {
      const locationId = this.generateId('location');
      locations.push(locationId);
    }

    // Generate encounter templates
    const encounters = await this.generateEncounterTemplates(regionName, theme, level);

    const region: RegionTemplate = {
      id: regionId,
      name: regionName,
      description,
      locations,
      encounters,
    };

    // Cache the generated region
    this.generatedRegions.set(regionId, region);

    return region;
  }

  /**
   * Generate a location within a region
   *
   * @param regionContext - Region name for context
   * @param type - Location type
   * @param theme - Campaign theme
   * @param tone - Optional campaign tone
   * @param level - Optional level for scaling
   * @returns Promise resolving to location
   */
  async generateLocation(
    regionContext: string,
    type: 'town' | 'dungeon' | 'wilderness' | 'building' | 'landmark',
    theme?: CampaignTheme,
    tone?: CampaignTone,
    level?: number
  ): Promise<CampaignLocation> {
    const locationId = this.generateId('location');

    try {
      // Use AI service to generate location
      const locationType = type as 'town' | 'dungeon' | 'wilderness' | 'landmark';
      const locationData = await this.aiService.generateLocation(
        regionContext,
        locationType,
        {
          theme: theme || 'fantasy',
          tone: tone || 'serious',
          level,
        }
      );

      return {
        id: locationId,
        name: locationData.name,
        type: type,
        description: locationData.description,
        rooms: [],
        npcs: locationData.npcs || [],
        items: [],
        encounters: [],
      };
    } catch (error) {
      // Fallback to generated content if AI fails
      return this.generateFallbackLocation(locationId, regionContext, type, theme, level);
    }
  }

  /**
   * Generate connections between regions
   *
   * @param regions - Array of regions to connect
   * @param density - Connection density
   * @returns Promise resolving to array of region connections
   */
  async generateConnections(
    regions: RegionTemplate[],
    density: 'sparse' | 'moderate' | 'dense'
  ): Promise<RegionConnection[]> {
    const connections: RegionConnection[] = [];
    const connectionCount = this.getConnectionCount(regions.length, density);

    // Create a connected graph
    // First, ensure all regions are connected (minimum spanning tree)
    const connected = new Set<string>();
    connected.add(regions[0].id);

    while (connected.size < regions.length) {
      let bestConnection: { from: string; to: string; distance: number } | null = null;

      for (const region of regions) {
        if (connected.has(region.id)) {
          for (const other of regions) {
            if (!connected.has(other.id)) {
              const distance = Math.random() * 100;
              if (!bestConnection || distance < bestConnection.distance) {
                bestConnection = { from: region.id, to: other.id, distance };
              }
            }
          }
        }
      }

      if (bestConnection) {
        connections.push(this.createConnection(bestConnection.from, bestConnection.to));
        connected.add(bestConnection.to);
      }
    }

    // Add additional connections based on density
    const additionalConnections = connectionCount - (regions.length - 1);
    let attempts = 0;
    let added = 0;

    while (added < additionalConnections && attempts < additionalConnections * 3) {
      const from = regions[Math.floor(Math.random() * regions.length)];
      const to = regions[Math.floor(Math.random() * regions.length)];

      if (from.id !== to.id && !this.hasConnection(connections, from.id, to.id)) {
        connections.push(this.createConnection(from.id, to.id));
        added++;
      }
      attempts++;
    }

    return connections;
  }

  /**
   * Generate an ASCII world map
   *
   * @param regions - Array of regions
   * @param connections - Array of connections
   * @returns ASCII string representation of the world map
   */
  async generateWorldMap(regions: RegionTemplate[], connections: RegionConnection[]): Promise<string> {
    return this.generateWorldMapAscii(regions, connections);
  }

  /**
   * Suggest region names based on theme
   *
   * @param theme - Campaign theme
   * @param count - Number of names to generate
   * @returns Promise resolving to array of suggested names
   */
  async suggestRegionNames(theme: CampaignTheme, count: number): Promise<string[]> {
    const patterns = THEME_NAME_PATTERNS[theme] || THEME_NAME_PATTERNS.fantasy;
    const examples = REGION_EXAMPLES[theme] || REGION_EXAMPLES.fantasy;
    const names: string[] = [];

    for (let i = 0; i < count; i++) {
      // Mix example names with generated names
      if (i < examples.length && !names.includes(examples[i])) {
        names.push(examples[i]);
      } else {
        const prefix = patterns.prefixes[Math.floor(Math.random() * patterns.prefixes.length)];
        const suffix = patterns.suffixes[Math.floor(Math.random() * patterns.suffixes.length)];
        const name = `${prefix}${suffix.charAt(0).toUpperCase() + suffix.slice(1)}`;
        if (!names.includes(name)) {
          names.push(name);
        }
      }
    }

    return names;
  }

  /**
   * Calculate travel time between regions
   *
   * @param from - Source region ID
   * @param to - Target region ID
   * @param connections - Array of connections
   * @returns Travel time in game hours (0 if no path exists)
   */
  calculateTravelTime(from: string, to: string, connections: RegionConnection[]): number {
    if (from === to) return 0;

    // BFS to find shortest path
    const visited = new Set<string>();
    const queue: { region: string; time: number }[] = [{ region: from, time: 0 }];
    visited.add(from);

    while (queue.length > 0) {
      const current = queue.shift()!;

      // Find all connections from current region
      for (const conn of connections) {
        const nextRegion = conn.from === current.region ? conn.to : conn.to === current.region ? conn.from : null;

        if (nextRegion && !visited.has(nextRegion)) {
          if (nextRegion === to) {
            return current.time + conn.travelTime;
          }
          visited.add(nextRegion);
          queue.push({ region: nextRegion, time: current.time + conn.travelTime });
        }
      }
    }

    return 0; // No path found
  }

  /**
   * Clear cached regions
   */
  clearCache(): void {
    this.generatedRegions.clear();
  }

  /**
   * Get a cached region by ID
   */
  getRegion(id: string): RegionTemplate | undefined {
    return this.generatedRegions.get(id);
  }

  // Private helper methods

  private generateId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  private getConnectionCount(regionCount: number, density: 'sparse' | 'moderate' | 'dense'): number {
    // Minimum connections to ensure connectivity: regionCount - 1
    // Maximum connections: regionCount * (regionCount - 1) / 2 (fully connected)
    const minConnections = regionCount - 1;
    const maxConnections = (regionCount * (regionCount - 1)) / 2;

    const multipliers = {
      sparse: 0.1,
      moderate: 0.3,
      dense: 0.5,
    };

    const targetConnections = Math.floor(minConnections + (maxConnections - minConnections) * multipliers[density]);
    return Math.max(minConnections, Math.min(maxConnections, targetConnections));
  }

  private createConnection(from: string, to: string): RegionConnection {
    const types: Array<'road' | 'path' | 'portal' | 'secret'> = ['road', 'path', 'portal', 'secret'];
    const type = types[Math.floor(Math.random() * types.length)];

    // Travel times based on connection type
    const travelTimes: Record<string, number> = {
      road: Math.floor(Math.random() * 8) + 4, // 4-12 hours
      path: Math.floor(Math.random() * 12) + 8, // 8-20 hours
      portal: 1, // 1 hour
      secret: Math.floor(Math.random() * 6) + 2, // 2-8 hours
    };

    return {
      from,
      to,
      type,
      travelTime: travelTimes[type],
    };
  }

  private hasConnection(connections: RegionConnection[], from: string, to: string): boolean {
    return connections.some(
      (c) => (c.from === from && c.to === to) || (c.from === to && c.to === from)
    );
  }

  private generateWorldMapAscii(regions: RegionTemplate[], connections: RegionConnection[]): string {
    // Calculate grid dimensions
    const gridSize = Math.ceil(Math.sqrt(regions.length));
    const cellWidth = 12;
    const cellHeight = 4;

    const grid: string[][] = Array(gridSize * cellHeight)
      .fill(null)
      .map(() => Array(gridSize * cellWidth).fill(' '));

    // Place regions on grid
    const regionPositions: Record<string, { x: number; y: number }> = {};

    regions.forEach((region, index) => {
      const row = Math.floor(index / gridSize);
      const col = index % gridSize;
      const x = col * cellWidth + 2;
      const y = row * cellHeight + 1;

      regionPositions[region.id] = { x, y };

      // Draw region marker
      const symbol = String.fromCharCode(65 + index); // A, B, C, ...
      const lines = [
        `+${'-'.repeat(8)}+`,
        `|  ${symbol.padEnd(6)}|`,
        `|${region.name.substring(0, 8).padEnd(8)}|`,
        `+${'-'.repeat(8)}+`,
      ];

      lines.forEach((line, i) => {
        for (let j = 0; j < line.length; j++) {
          if (y + i < grid.length && x + j < grid[0].length) {
            grid[y + i][x + j] = line[j];
          }
        }
      });
    });

    // Draw connections
    for (const conn of connections) {
      const from = regionPositions[conn.from];
      const to = regionPositions[conn.to];

      if (from && to) {
        this.drawConnectionAscii(grid, from, to, conn.type);
      }
    }

    // Convert grid to string
    const mapLines = grid.map((row) => row.join(''));

    // Add legend
    mapLines.push('');
    mapLines.push('Legend:');
    regions.forEach((region, index) => {
      const symbol = String.fromCharCode(65 + index);
      mapLines.push(`  ${symbol}: ${region.name}`);
    });

    return mapLines.join('\n');
  }

  private drawConnectionAscii(
    grid: string[][],
    from: { x: number; y: number },
    to: { x: number; y: number },
    type: 'road' | 'path' | 'portal' | 'secret'
  ): void {
    const connectionChar = type === 'road' ? '=' : type === 'portal' ? '*' : type === 'secret' ? '?' : '.';

    // Simple line drawing between regions
    const dx = Math.sign(to.x - from.x);
    const dy = Math.sign(to.y - from.y);

    let x = from.x + 5; // Start from center of region box
    let y = from.y + 2;
    const endX = to.x + 5;
    const endY = to.y + 2;

    while (Math.abs(x - endX) > 1 || Math.abs(y - endY) > 1) {
      if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
        if (grid[y][x] === ' ') {
          grid[y][x] = connectionChar;
        }
      }

      if (Math.abs(x - endX) > Math.abs(y - endY)) {
        x += Math.sign(endX - x);
      } else {
        y += Math.sign(endY - y);
      }
    }
  }

  private async generateRegionName(theme: CampaignTheme): Promise<string> {
    const patterns = THEME_NAME_PATTERNS[theme] || THEME_NAME_PATTERNS.fantasy;
    const examples = REGION_EXAMPLES[theme] || REGION_EXAMPLES.fantasy;

    // 50% chance to use an example name
    if (Math.random() < 0.5) {
      return examples[Math.floor(Math.random() * examples.length)];
    }

    const prefix = patterns.prefixes[Math.floor(Math.random() * patterns.prefixes.length)];
    const suffix = patterns.suffixes[Math.floor(Math.random() * patterns.suffixes.length)];
    return `${prefix}${suffix.charAt(0).toUpperCase() + suffix.slice(1)}`;
  }

  private async generateRegionDescription(
    name: string,
    theme: CampaignTheme,
    tone?: CampaignTone
  ): Promise<string> {
    try {
      const context = {
        theme: theme as 'fantasy' | 'horror' | 'sci-fi' | 'post-apocalyptic',
        tone: (tone || 'serious') as 'heroic' | 'dark',
      };

      const regionData = await this.aiService.generateRegion(context);
      return regionData.description;
    } catch {
      // Fallback description
      const descriptions: Record<CampaignTheme, string[]> = {
        fantasy: [
          `A land of wonder and adventure, ${name} beckons to brave heroes.`,
          `The rolling hills and ancient forests of ${name} hold many secrets.`,
          `Legends speak of great treasures hidden within ${name}.`,
        ],
        horror: [
          `Shadows cling to every corner of ${name}, whispering of forgotten terrors.`,
          `Few who enter ${name} return unchanged, if they return at all.`,
          `The mists of ${name} hide horrors beyond imagination.`,
        ],
        mystery: [
          `Secrets lurk beneath the surface of ${name}, waiting to be discovered.`,
          `Something strange is happening in ${name}, and answers are elusive.`,
          `The truth of ${name} is hidden behind layers of deception.`,
        ],
        political: [
          `The intrigues of ${name} shape the fate of nations.`,
          `Power and influence flow through ${name} like water.`,
          `In ${name}, allies and enemies are often indistinguishable.`,
        ],
        exploration: [
          `The uncharted territories of ${name} call to the adventurous spirit.`,
          `Beyond the known world lies ${name}, a land of discovery.`,
          `Those who brave ${name} find wonders beyond imagination.`,
        ],
      };

      const themeDescriptions = descriptions[theme] || descriptions.fantasy;
      return themeDescriptions[Math.floor(Math.random() * themeDescriptions.length)];
    }
  }

  private async generateEncounterTemplates(
    regionName: string,
    theme: CampaignTheme,
    level?: number
  ): Promise<EncounterTable[]> {
    const difficultyLevels: Array<'easy' | 'medium' | 'hard' | 'deadly'> = ['easy', 'medium', 'hard', 'deadly'];

    const encounterTemplates: Record<CampaignTheme, Array<{ creatures: string[]; type: 'wandering' | 'static' | 'triggered' }>> = {
      fantasy: [
        { creatures: ['Goblin Scout', 'Goblin Warrior'], type: 'wandering' as const },
        { creatures: ['Wild Wolf', 'Dire Wolf'], type: 'wandering' as const },
        { creatures: ['Bandit', 'Bandit Leader'], type: 'static' as const },
      ],
      horror: [
        { creatures: ['Restless Spirit', 'Shadow'], type: 'wandering' as const },
        { creatures: ['Cursed Wolf', 'Ghoul'], type: 'wandering' as const },
        { creatures: ['Vampire Spawn', 'The Master'], type: 'static' as const },
      ],
      mystery: [
        { creatures: ['Cultist', 'Cult Leader'], type: 'triggered' as const },
        { creatures: ['Shadow Agent', 'Spy'], type: 'wandering' as const },
        { creatures: ['Guardian', 'Protector'], type: 'static' as const },
      ],
      political: [
        { creatures: ['Royal Guard', 'Guard Captain'], type: 'static' as const },
        { creatures: ['Assassin', 'Spy'], type: 'triggered' as const },
        { creatures: ['Noble Retainer', 'Knight'], type: 'wandering' as const },
      ],
      exploration: [
        { creatures: ['Wild Beast', 'Predator'], type: 'wandering' as const },
        { creatures: ['Guardian Construct', 'Ancient Protector'], type: 'static' as const },
        { creatures: ['Native Guide', 'Scout'], type: 'wandering' as const },
      ],
    };

    const templates = encounterTemplates[theme] || encounterTemplates.fantasy;

    return templates.map((template, index) => ({
      type: template.type,
      creatures: template.creatures.map((creature) => ({
        creature,
        quantity: { min: 1, max: level ? Math.max(1, Math.floor(level / 2)) : 3 },
      })),
      difficulty: difficultyLevels[Math.min(index, 3)],
      frequency: 20 + index * 20,
    }));
  }

  private generateFallbackLocation(
    id: string,
    region: string,
    type: 'town' | 'dungeon' | 'wilderness' | 'building' | 'landmark',
    theme?: CampaignTheme,
    level?: number
  ): CampaignLocation {
    const names: Record<string, string[]> = {
      town: ['Millhaven', 'Brookside', 'Thornwick', 'Fairholm', 'Ravenshire'],
      dungeon: ['Shadow Caverns', 'Forgotten Crypt', 'Ancient Ruins', 'Dark Depths', 'Bone Pit'],
      wilderness: ['Whispering Woods', 'Rolling Plains', 'Misty Valley', 'Crags of Doom', 'Silent Marsh'],
      building: ['Ancient Tower', 'Old Manor', 'Wizard Tower', 'Temple of Light', 'Blacksmith Forge'],
      landmark: ['Great Falls', 'Standing Stones', 'Sky Peak', 'Crystal Cavern', 'Ancient Tree'],
    };

    const descriptions: Record<string, string> = {
      town: 'A small settlement offering respite to weary travelers.',
      dungeon: 'A dangerous location filled with treasures and perils.',
      wilderness: 'Untamed lands where nature reigns supreme.',
      building: 'A notable structure of importance to the region.',
      landmark: 'A significant location of historical or natural interest.',
    };

    const nameList = names[type] || names.town;
    const name = nameList[Math.floor(Math.random() * nameList.length)];

    return {
      id,
      name,
      type,
      description: descriptions[type] || descriptions.town,
      rooms: [],
      npcs: [],
      items: [],
      encounters: [],
    };
  }
}

/**
 * Get default world generation options
 */
function getDefaultOptions(): Partial<WorldGenerationOptions> {
  return {
    regions: 5,
    connections: 'moderate',
    includeDungeons: true,
    includeWilderness: true,
    nameStyle: 'fantasy',
    tone: 'serious',
    startingLevel: 1,
  };
}

export default WorldGenerator;