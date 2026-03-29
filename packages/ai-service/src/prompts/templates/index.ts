/**
 * Prompt Templates Index
 *
 * Exports all prompt templates for AI-powered content generation.
 */

export * from './room';
export * from './npc';
export * from './combat';
export * from './quest';
export * from './item';
export * from './validation';

import { PromptTemplate } from '../../client/PromptBuilder';
import * as room from './room';
import * as npc from './npc';
import * as combat from './combat';
import * as quest from './quest';
import * as item from './item';
import * as validation from './validation';

/**
 * All prompt templates organized by category
 */
export const ROOM_TEMPLATES: PromptTemplate[] = [
  room.ROOM_DESCRIPTION_TEMPLATE,
  room.ROOM_EXIT_TEMPLATE,
  room.ROOM_ATMOSPHERE_TEMPLATE,
  room.ROOM_TRANSITION_TEMPLATE,
];

export const NPC_TEMPLATES: PromptTemplate[] = [
  npc.NPC_PERSONALITY_TEMPLATE,
  npc.NPC_DIALOGUE_TEMPLATE,
  npc.NPC_INTRODUCTION_TEMPLATE,
  npc.NPC_RUMOR_TEMPLATE,
];

export const COMBAT_TEMPLATES: PromptTemplate[] = [
  combat.COMBAT_ATTACK_TEMPLATE,
  combat.COMBAT_DAMAGE_TEMPLATE,
  combat.COMBAT_MISS_TEMPLATE,
  combat.COMBAT_CRITICAL_TEMPLATE,
  combat.SKILL_CHECK_TEMPLATE,
  combat.SAVE_THROW_TEMPLATE,
];

export const QUEST_TEMPLATES: PromptTemplate[] = [
  quest.QUEST_GENERATION_TEMPLATE,
  quest.QUEST_OBJECTIVE_TEMPLATE,
  quest.QUEST_REWARD_TEMPLATE,
  quest.QUEST_HOOK_TEMPLATE,
];

export const ITEM_TEMPLATES: PromptTemplate[] = [
  item.ITEM_FLAVOR_TEMPLATE,
  item.ITEM_DESCRIPTION_TEMPLATE,
  item.ITEM_MAGICAL_TEMPLATE,
  item.ITEM_VALUE_TEMPLATE,
];

export const VALIDATION_TEMPLATES: PromptTemplate[] = [
  validation.COHERENCE_CHECK_TEMPLATE,
  validation.RULES_CHECK_TEMPLATE,
  validation.QUALITY_CHECK_TEMPLATE,
  validation.CONTENT_APPROPRIATENESS_TEMPLATE,
  validation.NARRATIVE_FLOW_TEMPLATE,
];

/**
 * All templates in a single array for easy iteration
 */
export const ALL_TEMPLATES: PromptTemplate[] = [
  ...ROOM_TEMPLATES,
  ...NPC_TEMPLATES,
  ...COMBAT_TEMPLATES,
  ...QUEST_TEMPLATES,
  ...ITEM_TEMPLATES,
  ...VALIDATION_TEMPLATES,
];

/**
 * Get a template by ID
 */
export function getTemplateById(id: string): PromptTemplate | undefined {
  return ALL_TEMPLATES.find((template) => template.id === id);
}

/**
 * Get all template IDs
 */
export function getTemplateIds(): string[] {
  return ALL_TEMPLATES.map((template) => template.id);
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: 'room' | 'npc' | 'combat' | 'quest' | 'item' | 'validation'): PromptTemplate[] {
  switch (category) {
    case 'room':
      return ROOM_TEMPLATES;
    case 'npc':
      return NPC_TEMPLATES;
    case 'combat':
      return COMBAT_TEMPLATES;
    case 'quest':
      return QUEST_TEMPLATES;
    case 'item':
      return ITEM_TEMPLATES;
    case 'validation':
      return VALIDATION_TEMPLATES;
    default:
      return [];
  }
}