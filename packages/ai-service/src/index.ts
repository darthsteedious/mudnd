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