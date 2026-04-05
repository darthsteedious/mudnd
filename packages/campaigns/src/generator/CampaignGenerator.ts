/**
 * CampaignGenerator - AI-powered campaign generation
 *
 * Generates complete D&D campaigns from prompts using AI services.
 * Creates story, world, NPCs, quests, and locations from a description.
 */

import { AIService } from '@mudnd/ai-service';
import {
  Campaign,
  CampaignTone,
  CampaignTheme,
  WorldTemplate,
  QuestLine,
  CampaignNPC,
  CampaignLocation,
  createCampaign,
  QuestObjective,
  QuestChapter,
  DialogueTree,
  RegionTemplate,
  RegionConnection,
} from '../built-in/Campaign';

/**
 * Options for campaign generation
 */
export interface CampaignGenerationOptions {
  /** Optional campaign name (will be generated if not provided) */
  name?: string;
  /** Campaign tone */
  tone: CampaignTone;
  /** Campaign theme */
  theme: CampaignTheme;
  /** Setting description */
  setting: string;
  /** Minimum character level */
  minLevel?: number;
  /** Maximum character level */
  maxLevel?: number;
  /** Estimated play time in hours */
  estimatedPlayTime?: number;
  /** Custom prompts for generation */
  customPrompts?: Partial<CampaignPrompts>;
}

/**
 * Custom prompts for campaign generation
 */
export interface CampaignPrompts {
  /** Prompt for world generation */
  worldPrompt?: string;
  /** Prompt for main quest generation */
  mainQuestPrompt?: string;
  /** Prompt for side quest generation */
  sideQuestPrompt?: string;
  /** Prompt for NPC generation */
  npcPrompt?: string;
  /** Prompt for location generation */
  locationPrompt?: string;
}

/**
 * Log entry for campaign generation process
 */
export interface GenerationLogEntry {
  /** Step name */
  step: string;
  /** Input provided to the step */
  input: string;
  /** Output from the step */
  output: string;
  /** Duration in milliseconds */
  duration: number;
}

/**
 * Result of campaign generation
 */
export interface CampaignGenerationResult {
  /** Generated campaign */
  campaign: Campaign;
  /** Generation log */
  generationLog: GenerationLogEntry[];
}

/**
 * CampaignGenerator - Generates campaigns from descriptions using AI
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const generator = new CampaignGenerator(aiService);
 *
 * const result = await generator.generateFromPrompt(
 *   'A dark fantasy campaign where players must stop an ancient dragon from awakening',
 *   { tone: 'dark', theme: 'fantasy', setting: 'mountainous kingdom' }
 * );
 *
 * console.log(result.campaign.name);
 * console.log(result.generationLog);
 * ```
 */
export class CampaignGenerator {
  private aiService: AIService;

  /**
   * Create a new CampaignGenerator
   *
   * @param aiService - AIService instance for AI generation
   */
  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * Generate a complete campaign from a description
   *
   * @param description - Campaign description prompt
   * @param options - Generation options
   * @returns Campaign generation result with campaign and log
   */
  async generateFromPrompt(
    description: string,
    options: CampaignGenerationOptions
  ): Promise<CampaignGenerationResult> {
    const generationLog: GenerationLogEntry[] = [];
    const startTime = Date.now();

    // Step 1: Generate or use provided campaign name
    let name: string;
    if (options.name) {
      name = options.name;
    } else {
      name = await this.logStep(
        'name-generation',
        `Generate campaign name for: ${description}`,
        () => this.suggestCampaignName(options.setting, options.theme),
        generationLog
      );
    }

    // Step 2: Generate world template
    const worldTemplate = await this.logStep(
      'world-generation',
      `Generate world for ${options.theme} campaign in ${options.setting}`,
      () => this.generateWorld(options.setting, options.theme, options.tone),
      generationLog
    );

    // Step 3: Generate main quest
    const mainQuest = await this.logStep(
      'main-quest-generation',
      `Generate main quest for campaign: ${description}`,
      () => this.generateMainQuest(description, options.tone, options.minLevel ?? 1),
      generationLog
    );

    // Step 4: Generate side quests
    const sideQuestCount = this.calculateSideQuestCount(options.estimatedPlayTime);
    const sideQuests = await this.logStep(
      'side-quests-generation',
      `Generate ${sideQuestCount} side quests for campaign`,
      () => this.generateSideQuests(description, mainQuest, sideQuestCount, options.minLevel ?? 1),
      generationLog
    );

    // Step 5: Generate NPCs
    const npcCount = this.calculateNPCCount(options.estimatedPlayTime);
    const npcs = await this.logStep(
      'npc-generation',
      `Generate ${npcCount} NPCs for campaign`,
      () => this.generateNPCs(description, worldTemplate, npcCount),
      generationLog
    );

    // Step 6: Generate locations
    const locations = await this.logStep(
      'location-generation',
      `Generate locations for regions: ${worldTemplate.regions.map(r => r.name).join(', ')}`,
      () => this.generateLocations(description, worldTemplate, options.minLevel ?? 1, options.maxLevel ?? 20),
      generationLog
    );

    // Convert arrays to Maps
    const npcMap = new Map<string, CampaignNPC>();
    npcs.forEach(npc => npcMap.set(npc.id, npc));

    const locationMap = new Map<string, CampaignLocation>();
    locations.forEach(loc => locationMap.set(loc.id, loc));

    // Get starting location (first location or first region's first location)
    const startingLocation = locations[0]?.id || worldTemplate.regions[0]?.locations[0] || '';

    // Create the campaign
    const campaign = createCampaign({
      id: `campaign_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      name,
      description,
      tone: options.tone,
      theme: options.theme,
      setting: options.setting,
      worldTemplate,
      mainQuest,
      sideQuests,
      npcs: npcMap,
      locations: locationMap,
      startingLocation,
      minLevel: options.minLevel ?? 1,
      maxLevel: options.maxLevel ?? 20,
      estimatedPlayTime: options.estimatedPlayTime ?? 0,
    });

    const totalDuration = Date.now() - startTime;
    generationLog.push({
      step: 'total',
      input: description,
      output: `Campaign "${name}" generated successfully`,
      duration: totalDuration,
    });

    return { campaign, generationLog };
  }

  /**
   * Generate a world template from setting and theme
   *
   * @param setting - Setting description
   * @param theme - Campaign theme
   * @param tone - Campaign tone
   * @returns World template
   */
  async generateWorld(
    setting: string,
    theme: CampaignTheme,
    tone: CampaignTone
  ): Promise<WorldTemplate> {
    try {
      const worldContext = {
        theme: this.mapThemeToWorldTheme(theme),
        tone: this.mapToneToWorldTone(tone),
        level: 1,
      };

      const regionData = await this.aiService.generateRegion(worldContext);

      const regions: RegionTemplate[] = [
        {
          id: `region_${Date.now()}`,
          name: regionData.name,
          description: regionData.description,
          locations: regionData.locations,
          encounters: regionData.encounters.map(encounter => ({
            type: 'wandering' as const,
            creatures: [{ creature: encounter, quantity: { min: 1, max: 3 } }],
            difficulty: 'medium' as const,
            frequency: 25,
          })),
        },
      ];

      const connections: RegionConnection[] = regionData.connections.map((conn, index) => ({
        from: regionData.name,
        to: conn,
        type: 'road' as const,
        travelTime: 8 + index * 4,
      }));

      return {
        regions,
        connections,
      };
    } catch (error) {
      // Return default world on error
      return this.getDefaultWorld(setting);
    }
  }

  /**
   * Generate a main quest line for the campaign
   *
   * @param campaignContext - Campaign context/description
   * @param tone - Campaign tone
   * @param minLevel - Minimum level for the quest
   * @returns Quest line
   */
  async generateMainQuest(
    campaignContext: string,
    tone: CampaignTone,
    minLevel: number
  ): Promise<QuestLine> {
    try {
      const questData = await this.aiService.generateQuest({
        type: 'explore',
        level: minLevel,
        theme: this.mapToneToQuestTheme(tone),
      });

      return this.createQuestLine(questData.id || `quest_${Date.now()}`, questData, 'main', minLevel);
    } catch (error) {
      return this.getDefaultMainQuest(campaignContext, minLevel);
    }
  }

  /**
   * Generate side quests for the campaign
   *
   * @param campaignContext - Campaign context/description
   * @param mainQuest - Main quest for context
   * @param count - Number of side quests to generate
   * @param minLevel - Minimum level
   * @returns Array of quest lines
   */
  async generateSideQuests(
    campaignContext: string,
    mainQuest: QuestLine,
    count: number,
    minLevel: number
  ): Promise<QuestLine[]> {
    const sideQuests: QuestLine[] = [];

    const questTypes: Array<'fetch' | 'kill' | 'escort' | 'defend'> = ['fetch', 'kill', 'escort', 'defend'];

    for (let i = 0; i < count; i++) {
      try {
        const questType = questTypes[i % questTypes.length];
        const questData = await this.aiService.generateQuest({
          type: questType,
          level: minLevel + Math.floor(i / 2),
          theme: 'heroic',
        });

        sideQuests.push(this.createQuestLine(questData.id || `quest_${Date.now()}_${i}`, questData, 'side', minLevel));
      } catch (error) {
        // Add a default quest if generation fails
        sideQuests.push(this.getDefaultSideQuest(i, minLevel));
      }
    }

    return sideQuests;
  }

  /**
   * Generate NPCs for the campaign
   *
   * @param campaignContext - Campaign context
   * @param worldTemplate - World template for context
   * @param count - Number of NPCs to generate
   * @returns Array of campaign NPCs
   */
  async generateNPCs(
    campaignContext: string,
    worldTemplate: WorldTemplate,
    count: number
  ): Promise<CampaignNPC[]> {
    const npcs: CampaignNPC[] = [];

    const roles: Array<'quest-giver' | 'merchant' | 'ally' | 'enemy' | 'neutral'> = ['quest-giver', 'merchant', 'ally', 'neutral'];
    const races = ['human', 'elf', 'dwarf', 'halfling', 'half-elf', 'gnome'];
    const locations = worldTemplate.regions.flatMap(r => r.locations);

    for (let i = 0; i < count; i++) {
      try {
        const role = roles[i % roles.length];
        const race = races[Math.floor(Math.random() * races.length)];
        const location = locations[i % locations.length] || 'starting-town';

        const personalityResult = await this.aiService.generateNPCDialogue(
          {
            npc: {
              name: `NPC ${i + 1}`,
              race,
              role: role === 'quest-giver' ? 'quest-giver' : role,
            },
            playerInput: 'Tell me about yourself.',
          },
          { skipValidation: true }
        );

        const npcId = `npc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

        npcs.push({
          id: npcId,
          name: this.generateNPCName(race, role),
          race,
          role,
          location,
          dialogue: {
            greeting: personalityResult.substring(0, 200),
            nodes: [],
          },
          quests: role === 'quest-giver' ? [`quest_${i}`] : [],
        });
      } catch (error) {
        // Add default NPC if generation fails
        npcs.push(this.getDefaultNPC(i, worldTemplate));
      }
    }

    return npcs;
  }

  /**
   * Generate locations for the campaign
   *
   * @param campaignContext - Campaign context
   * @param worldTemplate - World template
   * @param minLevel - Minimum level for the area
   * @param maxLevel - Maximum level for the area
   * @returns Array of campaign locations
   */
  async generateLocations(
    campaignContext: string,
    worldTemplate: WorldTemplate,
    minLevel: number,
    maxLevel: number
  ): Promise<CampaignLocation[]> {
    const locations: CampaignLocation[] = [];
    const locationTypes: Array<'town' | 'dungeon' | 'wilderness' | 'building' | 'landmark'> = ['town', 'dungeon', 'wilderness', 'landmark'];

    // Generate detailed locations for each region
    for (const region of worldTemplate.regions) {
      for (const locationName of region.locations) {
        try {
          const locationType = locationTypes[Math.floor(Math.random() * locationTypes.length)];
          const locationData = await this.aiService.generateLocation(
            region.name,
            locationType === 'building' ? 'town' : locationType,
            { theme: 'fantasy', tone: 'heroic' }
          );

          const locationId = `loc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

          locations.push({
            id: locationId,
            name: locationData.name || locationName,
            type: locationData.type === 'town' ? 'town' :
                  locationData.type === 'dungeon' ? 'dungeon' :
                  locationData.type === 'wilderness' ? 'wilderness' : 'landmark',
            description: locationData.description,
            rooms: [],
            npcs: locationData.npcs || [],
            items: [],
            encounters: [],
          });
        } catch (error) {
          // Add default location if generation fails
          locations.push(this.getDefaultLocation(region.name, minLevel));
        }
      }
    }

    return locations;
  }

  /**
   * Suggest a campaign name based on setting and theme
   *
   * @param setting - Setting description
   * @param theme - Campaign theme
   * @returns Suggested campaign name
   */
  async suggestCampaignName(setting: string, theme: CampaignTheme): Promise<string> {
    const themeNames: Record<CampaignTheme, string[]> = {
      fantasy: ['Chronicles of', 'The', 'Tales from', 'Legends of', 'The Realm of'],
      horror: ['Shadows of', 'The Dark', 'Curse of', 'Nightmare in', 'The Haunting of'],
      mystery: ['Secrets of', 'The Mystery', 'Enigma of', 'Whispers from', 'The Hidden'],
      political: ['Game of', 'The Crown', 'Intrigue in', 'Throne of', 'The Court of'],
      exploration: ['Voyage to', 'Discovery of', 'The Lost', 'Expedition to', 'Beyond the'],
    };

    const themeWords = themeNames[theme] ?? themeNames.fantasy;
    const prefix = themeWords[Math.floor(Math.random() * themeWords.length)];

    // Extract key words from setting
    const settingWords = setting.split(' ').filter(w => w.length > 3).slice(0, 2);
    const settingPart = settingWords.length > 0 ? ` ${settingWords.join(' ')}` : '';

    return `${prefix}${settingPart}`;
  }

  /**
   * Estimate difficulty based on level range
   *
   * @param minLevel - Minimum level
   * @param maxLevel - Maximum level
   * @returns Difficulty rating
   */
  estimateDifficulty(minLevel: number, maxLevel: number): 'easy' | 'medium' | 'hard' {
    const avgLevel = (minLevel + maxLevel) / 2;

    if (avgLevel <= 4) return 'easy';
    if (avgLevel <= 10) return 'medium';
    return 'hard';
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Log a generation step
   */
  private async logStep<T>(
    step: string,
    input: string,
    fn: () => Promise<T>,
    log: GenerationLogEntry[]
  ): Promise<T> {
    const startTime = Date.now();
    const result = await fn();
    const duration = Date.now() - startTime;

    log.push({
      step,
      input,
      output: typeof result === 'string' ? result : JSON.stringify(result).substring(0, 200),
      duration,
    });

    return result;
  }

  /**
   * Calculate number of side quests based on play time
   */
  private calculateSideQuestCount(estimatedPlayTime?: number): number {
    if (!estimatedPlayTime) return 3;
    return Math.min(Math.max(Math.floor(estimatedPlayTime / 4), 1), 10);
  }

  /**
   * Calculate number of NPCs based on play time
   */
  private calculateNPCCount(estimatedPlayTime?: number): number {
    if (!estimatedPlayTime) return 5;
    return Math.min(Math.max(Math.floor(estimatedPlayTime / 2), 3), 15);
  }

  /**
   * Map campaign theme to world theme
   */
  private mapThemeToWorldTheme(theme: CampaignTheme): 'fantasy' | 'horror' | 'sci-fi' | 'post-apocalyptic' {
    const themeMap: Record<CampaignTheme, 'fantasy' | 'horror' | 'sci-fi' | 'post-apocalyptic'> = {
      fantasy: 'fantasy',
      horror: 'horror',
      mystery: 'fantasy',
      political: 'fantasy',
      exploration: 'fantasy',
    };
    return themeMap[theme] ?? 'fantasy';
  }

  /**
   * Map campaign tone to world tone
   */
  private mapToneToWorldTone(tone: CampaignTone): 'heroic' | 'dark' | 'whimsical' {
    const toneMap: Record<CampaignTone, 'heroic' | 'dark' | 'whimsical'> = {
      heroic: 'heroic',
      dark: 'dark',
      horror: 'dark',
      serious: 'heroic',
      lighthearted: 'whimsical',
      whimsical: 'whimsical',
    };
    return toneMap[tone] ?? 'heroic';
  }

  /**
   * Map campaign tone to quest theme
   */
  private mapToneToQuestTheme(tone: CampaignTone): 'heroic' | 'dark' | 'mysterious' | 'political' {
    const toneMap: Record<CampaignTone, 'heroic' | 'dark' | 'mysterious' | 'political'> = {
      heroic: 'heroic',
      dark: 'dark',
      horror: 'dark',
      serious: 'heroic',
      lighthearted: 'heroic',
      whimsical: 'heroic',
    };
    return toneMap[tone] ?? 'heroic';
  }

  /**
   * Create a QuestLine from generated quest data
   */
  private createQuestLine(
    id: string,
    questData: { title: string; description: string; objectives: Array<{ description: string }>; rewards: { xp: number; gold: number } },
    type: 'main' | 'side',
    minLevel: number
  ): QuestLine {
    const questId = `quest_${type}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Convert objectives to chapters (each objective is a chapter for simplicity)
    const chapters: QuestChapter[] = questData.objectives.map((obj, index) => ({
      id: `chapter_${questId}_${index}`,
      name: obj.description.substring(0, 50),
      objectives: [{
        id: `obj_${questId}_${index}`,
        description: obj.description,
        type: 'explore' as const,
        target: 'unknown',
        quantity: 1,
        optional: false,
      }],
      npcs: [],
      locations: [],
      storyBeats: [],
    }));

    // If no chapters, create a default one
    if (chapters.length === 0) {
      chapters.push({
        id: `chapter_${questId}_0`,
        name: 'Main Objective',
        objectives: [{
          id: `obj_${questId}_0`,
          description: questData.description,
          type: 'explore',
          target: 'unknown',
          quantity: 1,
          optional: false,
        }],
        npcs: [],
        locations: [],
        storyBeats: [],
      });
    }

    return {
      id: questId,
      name: questData.title,
      description: questData.description,
      type,
      chapters,
      rewards: {
        xp: questData.rewards.xp,
        gold: questData.rewards.gold,
        items: [],
        reputation: [],
      },
    };
  }

  /**
   * Generate an NPC name
   */
  private generateNPCName(race: string, role: string): string {
    const prefixes: Record<string, string[]> = {
      human: ['Marcus', 'Elena', 'Thomas', 'Isabella', 'Victor', 'Sophia'],
      elf: ['Aerindel', 'Lyralei', 'Thalion', 'Elowen', 'Faelorn', 'Miriel'],
      dwarf: ['Thorin', 'Helga', 'Grimjaw', 'Brunhilde', 'Thordak', 'Freya'],
      halfling: ['Merry', 'Pippin', 'Rose', 'Samwise', 'Daisy', 'Peregrin'],
      gnome: ['Fizzwidget', 'Zizzle', 'Tink', 'Sparkle', 'Boddynock', 'Wrenn'],
      'half-elf': ['Kaelan', 'Sylna', 'Varric', 'Lyra', 'Dante', 'Isolde'],
    };

    const roleSuffixes: Record<string, string> = {
      'quest-giver': '',
      merchant: ' the Trader',
      ally: ' the Faithful',
      neutral: '',
      enemy: ' the Terrible',
    };

    const racePrefixes = prefixes[race] ?? prefixes.human;
    const prefix = racePrefixes[Math.floor(Math.random() * racePrefixes.length)];
    const suffix = roleSuffixes[role] ?? '';

    return `${prefix}${suffix}`;
  }

  /**
   * Get default world when AI generation fails
   */
  private getDefaultWorld(setting: string): WorldTemplate {
    return {
      regions: [
        {
          id: `region_default_${Date.now()}`,
          name: 'Starting Region',
          description: `The beginning area in ${setting}.`,
          locations: ['Starting Town', 'Wilderness', 'First Dungeon'],
          encounters: [],
        },
      ],
      connections: [],
    };
  }

  /**
   * Get default main quest when AI generation fails
   */
  private getDefaultMainQuest(context: string, minLevel: number): QuestLine {
    const questId = `quest_main_${Date.now()}`;

    return {
      id: questId,
      name: 'The Main Quest',
      description: context || 'The primary objective of the campaign.',
      type: 'main',
      chapters: [
        {
          id: `chapter_${questId}_1`,
          name: 'The Beginning',
          objectives: [
            {
              id: `obj_${questId}_1`,
              description: 'Investigate the mysterious events',
              type: 'explore',
              target: 'mystery',
              quantity: 1,
              optional: false,
            },
          ],
          npcs: [],
          locations: [],
          storyBeats: [],
        },
        {
          id: `chapter_${questId}_2`,
          name: 'Gathering Strength',
          objectives: [
            {
              id: `obj_${questId}_2`,
              description: 'Gather allies and resources',
              type: 'talk',
              target: 'allies',
              quantity: 3,
              optional: false,
            },
          ],
          npcs: [],
          locations: [],
          storyBeats: [],
        },
        {
          id: `chapter_${questId}_3`,
          name: 'The Confrontation',
          objectives: [
            {
              id: `obj_${questId}_3`,
              description: 'Confront the main threat',
              type: 'kill',
              target: 'boss',
              quantity: 1,
              optional: false,
            },
          ],
          npcs: [],
          locations: [],
          storyBeats: [],
        },
      ],
      rewards: {
        xp: minLevel * 100,
        gold: minLevel * 50,
        items: [],
        reputation: [],
      },
    };
  }

  /**
   * Get default side quest when AI generation fails
   */
  private getDefaultSideQuest(index: number, minLevel: number): QuestLine {
    const questId = `quest_side_${Date.now()}_${index}`;
    const questTypes: Array<'fetch' | 'kill' | 'escort' | 'defend'> = ['fetch', 'kill', 'escort', 'defend'];
    const questType = questTypes[index % questTypes.length];

    return {
      id: questId,
      name: `${questType.charAt(0).toUpperCase() + questType.slice(1)} Quest ${index + 1}`,
      description: `A ${questType} quest for adventurers seeking glory.`,
      type: 'side',
      chapters: [
        {
          id: `chapter_${questId}_1`,
          name: 'The Task',
          objectives: [
            {
              id: `obj_${questId}_1`,
              description: `Complete the ${questType} objective`,
              type: questType,
              target: 'target',
              quantity: 1,
              optional: false,
            },
          ],
          npcs: [],
          locations: [],
          storyBeats: [],
        },
      ],
      rewards: {
        xp: (minLevel + index) * 50,
        gold: (minLevel + index) * 25,
        items: [],
        reputation: [],
      },
    };
  }

  /**
   * Get default NPC when AI generation fails
   */
  private getDefaultNPC(index: number, worldTemplate: WorldTemplate): CampaignNPC {
    const roles: Array<'quest-giver' | 'merchant' | 'ally' | 'enemy' | 'neutral'> = ['quest-giver', 'merchant', 'ally', 'neutral'];
    const role = roles[index % roles.length];
    const location = worldTemplate.regions[0]?.locations[0] || 'starting-town';

    return {
      id: `npc_default_${Date.now()}_${index}`,
      name: `NPC ${index + 1}`,
      race: 'human',
      role,
      location,
      dialogue: {
        greeting: 'Hello, traveler.',
        nodes: [],
      },
      quests: role === 'quest-giver' ? [] : [],
    };
  }

  /**
   * Get default location when AI generation fails
   */
  private getDefaultLocation(regionName: string, minLevel: number): CampaignLocation {
    return {
      id: `loc_default_${Date.now()}`,
      name: `Location in ${regionName}`,
      type: 'landmark',
      description: `A point of interest in ${regionName}.`,
      rooms: [],
      npcs: [],
      items: [],
      encounters: [],
    };
  }
}

export default CampaignGenerator;