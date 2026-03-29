/**
 * Client exports for ai-service
 */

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
} from './OllamaClient';

export {
  ModelSelector,
  type TaskType,
  type ModelConfig,
  type ModelSelectorOptions,
} from './ModelSelector';

export {
  PromptBuilder,
  type FewShotExample,
  type PromptTemplate,
  type BuildPromptOptions,
  type BuiltPrompt,
} from './PromptBuilder';