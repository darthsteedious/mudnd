import type { Room, NPC, Item, Exit } from '@mudnd/shared';

// Campaign Tone Types
export type CampaignTone =
  | 'serious'
  | 'lighthearted'
  | 'dark'
  | 'heroic'
  | 'horror'
  | 'whimsical';

// Campaign Theme Types
export type CampaignTheme =
  | 'fantasy'
  | 'horror'
  | 'mystery'
  | 'political'
  | 'exploration';

// Quest Types
export type QuestType = 'main' | 'side' | 'optional';
export type QuestDifficulty = 'easy' | 'medium' | 'hard' | 'deadly';
export type QuestStatus = 'available' | 'in-progress' | 'completed' | 'failed';

// Main Campaign Interface
export interface Campaign {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;

  // Campaign settings
  tone: CampaignTone;
  theme: CampaignTheme;
  setting: string;

  // World structure
  startingLocation: string;
  worldTemplate: WorldTemplate;

  // Story elements
  mainQuest: QuestLine;
  sideQuests: QuestLine[];

  // Content
  npcs: Map<string, CampaignNPC>;
  items: Map<string, CampaignItem>;
  locations: Map<string, CampaignLocation>;

  // Prompts
  prompts: CampaignPrompts;

  // Metadata
  minLevel: number;
  maxLevel: number;
  estimatedPlayTime: number; // hours
  tags: string[];
}

// World Template Interfaces
export interface WorldTemplate {
  regions: RegionTemplate[];
  connections: RegionConnection[];
  worldMap?: string; // ASCII art or description
}

export interface RegionTemplate {
  id: string;
  name: string;
  description: string;
  locations: string[];
  encounters: EncounterTable[];
}

export interface RegionConnection {
  from: string;
  to: string;
  type: 'road' | 'path' | 'portal' | 'secret';
  travelTime: number; // in-game hours
}

// Quest System Interfaces
export interface QuestLine {
  id: string;
  name: string;
  description: string;
  type: 'main' | 'side' | 'optional';
  chapters: QuestChapter[];
  rewards: QuestRewards;
  prerequisites?: string[];
  // Extended properties for generated quests
  status?: 'available' | 'in-progress' | 'completed' | 'failed';
  difficulty?: 'easy' | 'medium' | 'hard' | 'deadly';
  requiredLevel?: number;
  location?: string;
  questGiver?: string;
  estimatedTime?: number;
}

export interface QuestChapter {
  id: string;
  name: string;
  objectives: QuestObjective[];
  npcs?: string[];
  locations?: string[];
  storyBeats?: StoryBeat[];
}

export interface QuestObjective {
  id: string;
  description: string;
  type: 'kill' | 'fetch' | 'explore' | 'talk' | 'defend' | 'escort';
  target: string;
  quantity: number;
  optional: boolean;
  completed?: boolean;
}

export interface StoryBeat {
  id: string;
  trigger: string; // event that triggers this beat
  narration: string;
  reveals: string[]; // information revealed
  consequences: string[]; // world changes
}

export interface QuestRewards {
  xp: number;
  gold: number;
  items: string[];
  reputation: ReputationChange[];
}

export interface ReputationChange {
  faction: string;
  change: number;
}

// NPC Interfaces
export interface CampaignNPC {
  id: string;
  name: string;
  race: string;
  class?: string;
  role: 'quest-giver' | 'merchant' | 'ally' | 'enemy' | 'neutral';
  location: string;
  dialogue: DialogueTree;
  quests: string[];
  schedule?: NPCSchedule;
}

export interface DialogueTree {
  greeting: string;
  nodes: DialogueNode[];
}

export interface DialogueNode {
  id: string;
  text: string;
  responses: DialogueResponse[];
  condition?: string;
  action?: string;
}

export interface DialogueResponse {
  text: string;
  nextNode?: string;
  action?: string;
  condition?: string;
}

export interface NPCSchedule {
  morning: string;
  afternoon: string;
  evening: string;
  night: string;
}

// Item Interfaces
export interface CampaignItem {
  id: string;
  name: string;
  description: string;
  type: 'weapon' | 'armor' | 'potion' | 'scroll' | 'quest' | 'misc';
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  location: string;
  quest?: string;
}

// Location Interfaces
export interface CampaignLocation {
  id: string;
  name: string;
  type: 'town' | 'dungeon' | 'wilderness' | 'building' | 'landmark';
  description: string;
  rooms: string[];
  npcs: string[];
  items: string[];
  encounters: string[];
}

// Encounter Interfaces
export interface EncounterTable {
  type: 'wandering' | 'static' | 'triggered';
  creatures: CreatureSpawn[];
  difficulty: 'easy' | 'medium' | 'hard' | 'deadly';
  frequency: number; // 1-100 chance
}

export interface CreatureSpawn {
  creature: string;
  quantity: { min: number; max: number };
  conditions?: string[];
}

// Prompts Interface
export interface CampaignPrompts {
  dmNarration: string;
  roomDescription: string;
  npcDialogue: string;
  combatNarration: string;
  questHook: string;
}

// Validation Result Interface
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// Campaign Statistics Interface
export interface CampaignStats {
  totalNPCs: number;
  totalItems: number;
  totalLocations: number;
  totalQuests: number;
  totalRegions: number;
  estimatedHours: number;
  levelRange: string;
}

// Default values for campaign creation
const DEFAULT_CAMPAIGN_PROMPTS: CampaignPrompts = {
  dmNarration:
    'You are the Dungeon Master, guiding players through an epic adventure.',
  roomDescription:
    'Describe the room in vivid detail, noting exits, items, and NPCs.',
  npcDialogue:
    'Speak as the NPC would, with their own personality and knowledge.',
  combatNarration:
    'Describe combat actions dramatically, tracking HP and status effects.',
  questHook:
    'Present the quest hook naturally through NPC dialogue or environmental clues.',
};

const DEFAULT_WORLD_TEMPLATE: WorldTemplate = {
  regions: [],
  connections: [],
};

/**
 * Factory function to create a new Campaign with default values
 */
export function createCampaign(data: Partial<Campaign>): Campaign {
  const id = data.id || '';
  const name = data.name || 'Unnamed Campaign';

  return {
    id,
    name,
    description: data.description || '',
    version: data.version || '1.0.0',
    author: data.author || 'Unknown',
    tone: data.tone || 'serious',
    theme: data.theme || 'fantasy',
    setting: data.setting || '',
    startingLocation: data.startingLocation || '',
    worldTemplate: data.worldTemplate || DEFAULT_WORLD_TEMPLATE,
    mainQuest: data.mainQuest || {
      id: 'main-quest',
      name: 'Main Quest',
      description: '',
      type: 'main',
      chapters: [],
      rewards: { xp: 0, gold: 0, items: [], reputation: [] },
    },
    sideQuests: data.sideQuests || [],
    npcs: data.npcs || new Map(),
    items: data.items || new Map(),
    locations: data.locations || new Map(),
    prompts: data.prompts || DEFAULT_CAMPAIGN_PROMPTS,
    minLevel: data.minLevel ?? 1,
    maxLevel: data.maxLevel ?? 20,
    estimatedPlayTime: data.estimatedPlayTime ?? 0,
    tags: data.tags || [],
  };
}

/**
 * Validates a campaign for completeness and correctness
 */
export function validateCampaign(campaign: Campaign): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required field validation
  if (!campaign.id || campaign.id.trim() === '') {
    errors.push('Campaign must have a valid id');
  }

  if (!campaign.name || campaign.name.trim() === '') {
    errors.push('Campaign must have a valid name');
  }

  if (!campaign.description || campaign.description.trim() === '') {
    warnings.push('Campaign description is empty');
  }

  if (!campaign.author || campaign.author.trim() === '') {
    warnings.push('Campaign author is not specified');
  }

  // Setting validation
  if (!campaign.setting || campaign.setting.trim() === '') {
    warnings.push('Campaign setting is not specified');
  }

  // Starting location validation
  if (!campaign.startingLocation || campaign.startingLocation.trim() === '') {
    errors.push('Campaign must have a starting location');
  }

  // World template validation
  if (!campaign.worldTemplate) {
    errors.push('Campaign must have a world template');
  } else if (campaign.worldTemplate.regions.length === 0) {
    warnings.push('World template has no regions defined');
  }

  // Main quest validation
  if (!campaign.mainQuest) {
    errors.push('Campaign must have a main quest');
  } else {
    if (campaign.mainQuest.chapters.length === 0) {
      warnings.push('Main quest has no chapters defined');
    }
  }

  // Level range validation
  if (campaign.minLevel < 1) {
    errors.push('Minimum level must be at least 1');
  }

  if (campaign.maxLevel > 20) {
    warnings.push('Maximum level exceeds 20');
  }

  if (campaign.minLevel > campaign.maxLevel) {
    errors.push(
      `Minimum level (${campaign.minLevel}) cannot be greater than maximum level (${campaign.maxLevel})`
    );
  }

  // Content validation
  if (campaign.npcs.size === 0) {
    warnings.push('Campaign has no NPCs defined');
  }

  if (campaign.locations.size === 0) {
    warnings.push('Campaign has no locations defined');
  }

  // Validate NPC references
  for (const npc of campaign.npcs.values()) {
    if (!campaign.locations.has(npc.location)) {
      warnings.push(
        `NPC "${npc.name}" references undefined location "${npc.location}"`
      );
    }
  }

  // Validate item locations
  for (const item of campaign.items.values()) {
    if (!campaign.locations.has(item.location)) {
      warnings.push(
        `Item "${item.name}" references undefined location "${item.location}"`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Gets statistics about a campaign
 */
export function getCampaignStats(campaign: Campaign): CampaignStats {
  // Count total quests (main quest + side quests)
  const totalQuests = 1 + campaign.sideQuests.length;

  // Count total regions
  const totalRegions = campaign.worldTemplate?.regions?.length || 0;

  return {
    totalNPCs: campaign.npcs.size,
    totalItems: campaign.items.size,
    totalLocations: campaign.locations.size,
    totalQuests,
    totalRegions,
    estimatedHours: campaign.estimatedPlayTime,
    levelRange:
      campaign.minLevel === campaign.maxLevel
        ? `${campaign.minLevel}`
        : `${campaign.minLevel}-${campaign.maxLevel}`,
  };
}