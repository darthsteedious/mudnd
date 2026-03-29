/**
 * AI Service Package
 *
 * This package provides AI-powered services for the MUD game engine,
 * including LLM integration, prompt management, and AI-driven content generation.
 *
 * Features:
 * - LLM client abstraction (Ollama, local models)
 * - Prompt templating and management
 * - AI agents for DM narration, NPC behavior, world building
 * - Content generation (rooms, quests, items, NPCs)
 */

// Ollama Client
export {
  OllamaClient,
  OllamaError,
  type OllamaClientOptions,
  type GenerateRequest,
  type GenerateResponse,
  type GenerateOptions,
  type ChatRequest,
  type ChatResponse,
  type ChatMessage,
  type ChatOptions,
  type ModelInfo,
} from './client/index.js';

// Prompt Templates
export * from './prompts/index.js';

// Generators
export * from './generators/index.js';

// Agents
export {
  WorldBuilder,
  type WorldTheme,
  type WorldTone,
  type WorldContext,
  type RegionData,
  type LocationData,
  type EncounterData,
  type LocationType,
  type EncounterDifficulty,
  type DungeonOptions,
  type DungeonData,
} from './agents/WorldBuilder.js';

export {
  DMNarrator,
  type CombatNarration,
  type SkillCheckNarration,
  type SavingThrowNarration,
  type RoomContext,
} from './agents/DMNarrator.js';

export {
  NPCActor,
  type NPCActorOptions,
  type NPCResponse,
  type NPCReactionOptions,
} from './agents/NPCActor.js';

// Validators
export {
  CoherenceAgent,
  type CoherenceCheck,
  type ValidationIssue,
  type ValidationResult,
  type ValidationIssueType,
  type ValidationIssueSeverity,
} from './validators/CoherenceAgent.js';

export {
  QualityAgent,
  type QualityCheck,
  type QualityResult,
  type QualityIssue,
  type ContentType,
  type QualityLevel,
  type IssueType,
  type IssueSeverity,
} from './validators/QualityAgent.js';

export {
  RulesAgent,
  type RulesCheck,
  type RulesResult,
  type RulesIssue,
  type RulesIssueType,
  type RulesIssueSeverity,
  type RulesType,
} from './validators/RulesAgent.js';

// AIService - Unified Integration Layer
export { AIService, type AIServiceOptions, type GenerationOptions } from './AIService.js';