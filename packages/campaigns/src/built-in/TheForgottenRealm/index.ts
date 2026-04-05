/**
 * The Forgotten Realm Campaign
 *
 * A complete playable campaign about an ancient evil stirring beneath the mountains.
 * Heroes must uncover the truth before darkness consumes the land.
 */

import { PromptTemplate } from '@mudnd/ai-service';
import story from './story.json';
import world from './world.json';
import { dmPrompts } from './prompts/dm';
import { roomPrompts } from './prompts/rooms';
import { npcPrompts } from './prompts/npcs';

/**
 * Campaign interface defining the structure of a complete campaign
 */
export interface Campaign {
  // Story metadata
  id: string;
  name: string;
  description: string;
  tone: string;
  theme: string;
  version: string;
  author: string;

  // Main quest structure
  mainQuest: MainQuest;

  // Side quests
  sideQuests: SideQuest[];

  // NPC definitions
  npcs: Record<string, NPCDefinition>;

  // Location definitions
  locations: Record<string, LocationDefinition>;

  // Item definitions
  items: Record<string, ItemDefinition>;

  // World template
  worldTemplate: WorldTemplate;

  // AI prompts for content generation
  prompts: CampaignPrompts;
}

export interface MainQuest {
  id: string;
  name: string;
  description: string;
  chapters: Chapter[];
}

export interface Chapter {
  id: string;
  name: string;
  description: string;
  objectives: Objective[];
  storyBeats: StoryBeat[];
}

export interface Objective {
  id: string;
  description: string;
  required: boolean;
  completed: boolean;
}

export interface StoryBeat {
  id: string;
  trigger: string;
  narration: string;
  stateChanges: unknown[];
}

export interface SideQuest {
  id: string;
  name: string;
  description: string;
  chapter: number;
  difficulty: string;
  objectives: Objective[];
  rewards: QuestRewards;
}

export interface QuestRewards {
  gold: number;
  experience: number;
  items: string[];
  reputation: Record<string, number>;
}

export interface NPCDefinition {
  id: string;
  name: string;
  role: string;
  race: string;
  description: string;
  location: string;
  personality: string;
  dialogueTree: DialogueTree;
  quests: string[];
  faction: string;
  importance: string;
  hostile?: boolean;
}

export interface DialogueTree {
  greeting: string;
  topics: Record<string, DialogueTopic>;
  farewell: string;
}

export interface DialogueTopic {
  response: string;
  unlocks?: string[];
  condition?: string;
  mood?: string;
}

export interface LocationDefinition {
  id: string;
  name: string;
  type: string;
  description: string;
  region: string;
  rooms?: string[];
  encounters?: string[];
  npcs?: string[];
  points: PointOfInterest[];
}

export interface PointOfInterest {
  id: string;
  name: string;
  description: string;
}

export interface ItemDefinition {
  id: string;
  name: string;
  type: string;
  description: string;
  rarity: string;
  effect: string;
}

export interface WorldTemplate {
  id: string;
  name: string;
  description: string;
  version: string;
  regions: Region[];
  connections: RegionConnection[];
  worldMap: WorldMap;
  rooms: Record<string, RoomDefinition>;
  creatures: Record<string, CreatureDefinition>;
  startLocation: string;
  levelRange: LevelRange;
}

export interface Region {
  id: string;
  name: string;
  description: string;
  type: string;
  climate: string;
  danger: DangerLevel;
  locations: string[];
  encounters: Encounter[];
  poi: PointOfInterest[];
}

export interface DangerLevel {
  level: number;
  description: string;
}

export interface Encounter {
  id: string;
  name: string;
  description: string;
  difficulty: string;
  creatures: string[];
  triggerCondition: string;
  location: string;
  hazard?: boolean;
}

export interface RegionConnection {
  from: string;
  to: string;
  type: string;
  travelTime: number;
  description: string;
  encounters?: string[];
  hidden?: boolean;
  discoverRequirement?: string;
}

export interface WorldMap {
  ascii: string;
  regions: Record<string, RegionPosition>;
}

export interface RegionPosition {
  position: { x: number; y: number };
  adjacent: string[];
}

export interface RoomDefinition {
  id: string;
  name: string;
  description: string;
  exits: Exit[];
  items: string[];
  npcs: string[];
  dark: boolean;
  indoors: boolean;
  boss?: string;
}

export interface Exit {
  direction: string;
  targetRoomId: string;
  description: string;
  locked?: boolean;
  keyId?: string;
}

export interface CreatureDefinition {
  id: string;
  name: string;
  type: string;
  challenge: string;
  description: string;
  stats: CreatureStats;
  abilities: string[];
}

export interface CreatureStats {
  hp: number;
  ac: number;
  speed: string;
  damage: string;
}

export interface LevelRange {
  min: number;
  max: number;
}

export interface CampaignPrompts {
  dmNarration: {
    system: string;
    areaIntro: PromptTemplate;
    storyBeat: PromptTemplate;
    combat: PromptTemplate;
    questHook: PromptTemplate;
  };
  roomDescription: {
    westhaven: PromptTemplate;
    shadowForest: PromptTemplate;
    crystalCaves: PromptTemplate;
    shadowTemple: PromptTemplate;
    dragonsPeak: PromptTemplate;
    dynamic: PromptTemplate;
  };
  npcDialogue: {
    elderThorne: PromptTemplate;
    valdrelth: PromptTemplate;
    mira: PromptTemplate;
    shadowWhisper: PromptTemplate;
    genericNpc: PromptTemplate;
    introduction: PromptTemplate;
  };
  combatNarration: PromptTemplate;
  questHook: PromptTemplate;
}

/**
 * The Forgotten Realm Campaign
 *
 * This campaign takes players on a journey through:
 * - Westhaven Valley: A troubled starting area with mysterious disappearances
 * - Shadow Forest: A corrupted wilderness hiding ancient secrets
 * - Crystal Mountains: Ancient caves containing the weakening seal
 * - Shadow Marsh: Corrupted wetlands surrounding the Shadow Temple
 * - Dragon's Peak: The ancient dragon guardian holding the final key
 *
 * The story follows five chapters:
 * 1. Whispers in Westhaven - Investigation and discovery
 * 2. Depths of Shadow - Venturing into the corrupted forest
 * 3. Echoes of Crystal - Exploring the ancient caves and seals
 * 4. The Dragon's Wake - Meeting Valdrelth and learning the truth
 * 5. Shadow's End - Final confrontation with Malachar
 *
 * The campaign features:
 * - 10+ NPCs with dialogue trees
 * - 15+ unique locations
 * - A main quest with 5 chapters
 * - 6 side quests
 * - Dynamic encounters and multiple endings
 */
export const TheForgottenRealm: Campaign = {
  // Story metadata
  id: story.id,
  name: story.name,
  description: story.description,
  tone: story.tone,
  theme: story.theme,
  version: story.version,
  author: story.author,

  // Main quest
  mainQuest: story.mainQuest,

  // Side quests
  sideQuests: story.sideQuests,

  // NPCs
  npcs: story.npcs,

  // Locations
  locations: story.locations,

  // Items
  items: story.items,

  // World template
  worldTemplate: world,

  // AI prompts
  prompts: {
    dmNarration: dmPrompts,
    roomDescription: roomPrompts,
    npcDialogue: npcPrompts,
    combatNarration: dmPrompts.combat,
    questHook: dmPrompts.questHook,
  },
};

export default TheForgottenRealm;

// Re-export campaign data with explicit rooms reference to prevent tree-shaking
export const forgottenRealmWorld = {
  id: world.id,
  name: world.name,
  description: world.description,
  version: world.version,
  regions: world.regions,
  connections: world.connections,
  worldMap: world.worldMap,
  rooms: world.rooms,
  creatures: world.creatures,
  startLocation: world.startLocation,
  levelRange: world.levelRange,
};
export const forgottenRealmMainQuest = story.mainQuest;
export const forgottenRealmSideQuests = story.sideQuests;
export const forgottenRealmNPCs = story.npcs;
export const forgottenRealmLocations = story.locations;
export const forgottenRealmRooms = world.rooms;

// Re-export types for convenience
export type {
  Campaign,
  MainQuest,
  Chapter,
  Objective,
  StoryBeat,
  SideQuest,
  NPCDefinition,
  LocationDefinition,
  ItemDefinition,
  WorldTemplate,
  Region,
  Encounter,
  RegionConnection,
  RoomDefinition,
  CreatureDefinition,
  CampaignPrompts,
};