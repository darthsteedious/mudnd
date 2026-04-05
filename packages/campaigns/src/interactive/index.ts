/**
 * Interactive Campaign Generation Module
 *
 * This module provides hybrid campaign generation with:
 * 1. Pre-generated structure (world, regions, quest framework) - upfront
 * 2. Extension hooks for runtime LLM fill-in based on story progression
 *
 * User Preferences Applied:
 * - Runtime Model: glm-5:cloud (best quality for story)
 * - Triggers: Quest Progress + Player Choices + Time Events
 * - Content Types: New Rooms, Extend Descriptions, Persistent NPCs, Dynamic Items
 * - Gap Filling: Full Pre-generation (fill everything upfront)
 */

// Types
export type {
  ExtensionTriggerType,
  ExtensionCondition,
  ExtensionHook,
  ExtensionAction,
  ExitDefinition,
  RuntimeItem,
  ExtensibleRoom,
  ExtensibleNPC,
  StoryContext,
  DecisionRecord,
  NarrativeFlag,
  RuntimeGenerationResult,
  ContentGap,
  GapAnalysis,
  InteractiveGenerationOptions,
} from './types';

export { DEFAULT_INTERACTIVE_OPTIONS } from './types';

// Runtime Fill Generator
export { RuntimeFillGenerator } from './RuntimeFillGenerator';
export type { RuntimeFillOptions } from './RuntimeFillGenerator';

// Story Context Provider
export { StoryContextProvider } from './StoryContextProvider';
export type { StoryContextOptions, StoryEventType, StoryEvent, StoryEventData } from './StoryContextProvider';

// Interactive Campaign Generator
export { InteractiveCampaignGenerator } from './InteractiveCampaignGenerator';
export type {
  InteractiveCampaign,
  InteractiveCampaignOptions,
  InteractiveGenerationResult,
} from './InteractiveCampaignGenerator';