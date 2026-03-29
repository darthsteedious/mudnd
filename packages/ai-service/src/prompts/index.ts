/**
 * Prompts Module Index
 *
 * This module provides prompt templates and examples for AI-powered
 * content generation in the MUD game engine.
 *
 * @module prompts
 */

// Template exports
export * from './templates';
export * from './examples';

// Re-export commonly used types
export { PromptTemplate, FewShotExample } from '../client/PromptBuilder';