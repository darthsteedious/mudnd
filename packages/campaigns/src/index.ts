/**
 * Campaign Package
 *
 * Pre-built campaigns and AI-driven campaign generation for D&D adventures.
 */

// Built-in Campaign Types
export type {
  CampaignTone,
  CampaignTheme,
  Campaign,
  WorldTemplate,
  RegionTemplate,
  RegionConnection,
  QuestLine,
  QuestChapter,
  QuestObjective,
  StoryBeat,
  QuestRewards,
  ReputationChange,
  CampaignNPC,
  DialogueTree,
  DialogueNode,
  DialogueResponse,
  NPCSchedule,
  CampaignItem,
  CampaignLocation,
  EncounterTable,
  CreatureSpawn,
  CampaignPrompts,
} from './built-in/Campaign';

export {
  createCampaign,
  validateCampaign,
  getCampaignStats,
} from './built-in/Campaign';

// Campaign State Management - use explicit exports to avoid conflicts
export type {
  NPCRelationshipState,
  GameTime,
  GameEvent,
  QuestProgress,
  CampaignState,
} from './loader/CampaignState';

export {
  CampaignStateManager,
  createCampaignState,
} from './loader/CampaignState';

// Note: CampaignLoader has type issues and is temporarily disabled
// export * from './loader/CampaignLoader';

// Campaign Generator
export * from './generator';

// Built-in campaigns
export {
  TheForgottenRealm,
  forgottenRealmWorld,
  forgottenRealmMainQuest,
  forgottenRealmSideQuests,
  forgottenRealmNPCs,
  forgottenRealmLocations,
} from './built-in/TheForgottenRealm';

// Interactive Campaign Generation
export * from './interactive';