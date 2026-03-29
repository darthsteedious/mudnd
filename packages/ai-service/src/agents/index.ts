/**
 * AI Agents Module
 *
 * This module provides AI-powered agents for D&D-style game narration,
 * including combat narration, skill checks, and scene descriptions.
 */

export {
  DMNarrator,
  type CombatNarration,
  type SkillCheckNarration,
  type SavingThrowNarration,
  type RoomContext,
} from './DMNarrator';

export {
  NPCActor,
  type NPCActorOptions,
  type NPCResponse,
  type NPCReactionOptions,
} from './NPCActor';