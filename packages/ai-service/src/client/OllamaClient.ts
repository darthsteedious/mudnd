/**
 * Ollama API Client
 *
 * HTTP client for interacting with Ollama API endpoints.
 * Supports generate, chat, and model management operations.
 */

export interface OllamaClientOptions {
  /** Ollama host URL (default: http://localhost:11434) */
  host?: string;
  /** Request timeout in milliseconds (default: 60000) */
  timeout?: number;
  /** Number of retry attempts for transient errors (default: 2) */
  retries?: number;
}

export interface GenerateOptions {
  /** Model temperature (0.0 - 2.0) */
  temperature?: number;
  /** Top-p sampling */
  top_p?: number;
  /** Top-k sampling */
  top_k?: number;
  /** Number of tokens to predict */
  num_predict?: number;
}

export interface GenerateRequest {
  /** Model name to use for generation */
  model: string;
  /** The prompt to generate from */
  prompt: string;
  /** System prompt to override model default */
  system?: string;
  /** Context vector from previous requests */
  context?: number[];
  /** Whether to stream responses (default: false) */
  stream?: boolean;
  /** Model options */
  options?: GenerateOptions;
}

export interface GenerateResponse {
  /** Model name used */
  model: string;
  /** ISO timestamp of creation */
  created_at: string;
  /** Generated response text */
  response: string;
  /** Whether this is the final response */
  done: boolean;
  /** Context vector for continued conversation */
  context: number[];
  /** Total duration in nanoseconds */
  total_duration?: number;
  /** Model load duration in nanoseconds */
  load_duration?: number;
  /** Number of prompt tokens evaluated */
  prompt_eval_count?: number;
  /** Number of tokens generated */
  eval_count?: number;
}

export interface ChatMessage {
  /** Message role */
  role: 'system' | 'user' | 'assistant';
  /** Message content */
  content: string;
  /** Base64 encoded images (optional) */
  images?: string[];
}

export interface ChatOptions {
  /** Model temperature (0.0 - 2.0) */
  temperature?: number;
  /** Top-p sampling */
  top_p?: number;
  /** Top-k sampling */
  top_k?: number;
}

export interface ChatRequest {
  /** Model name to use */
  model: string;
  /** Conversation messages */
  messages: ChatMessage[];
  /** Whether to stream responses (default: false) */
  stream?: boolean;
  /** Model options */
  options?: ChatOptions;
}

export interface ChatResponse {
  /** Model name used */
  model: string;
  /** ISO timestamp of creation */
  created_at: string;
  /** Response message */
  message: ChatMessage;
  /** Whether this is the final response */
  done: boolean;
  /** Total duration in nanoseconds */
  total_duration?: number;
  /** Number of tokens generated */
  eval_count?: number;
}

export interface ModelInfo {
  /** Model name */
  name: string;
  /** Model size in bytes */
  size?: number;
  /** Model digest/hash */
  digest?: string;
  /** Last modified timestamp */
  modified_at?: string;
}

export interface ListModelsResponse {
  models: Array<{
    name: string;
    modified_at: string;
    size: number;
    digest: string;
    details?: {
      format: string;
      family: string;
      parameter_size: string;
      quantization_level: string;
    };
  }>;
}

export interface ErrorResponse {
  error: string;
}

/**
 * Custom error class for Ollama API errors
 */
export class OllamaError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly responseBody?: string
  ) {
    super(message);
    this.name = 'OllamaError';
  }
}

/**
 * HTTP Client for Ollama API
 *
 * Provides methods to interact with an Ollama instance for
 * text generation, chat, and model management.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient({ host: 'http://localhost:11434' });
 *
 * // Check availability
 * const available = await client.isAvailable();
 *
 * // Generate text
 * const response = await client.generate({
 *   model: 'llama2',
 *   prompt: 'Why is the sky blue?'
 * });
 *
 * // Chat
 * const chatResponse = await client.chat({
 *   model: 'llama2',
 *   messages: [{ role: 'user', content: 'Hello!' }]
 * });
 * ```
 */
export class OllamaClient {
  private readonly host: string;
  private readonly timeout: number;
  private readonly retries: number;

  constructor(options?: OllamaClientOptions) {
    this.host = options?.host ?? 'http://localhost:11434';
    this.timeout = options?.timeout ?? 60000;
    this.retries = options?.retries ?? 2;
  }

  /**
   * Generate a response from a prompt
   */
  async generate(request: GenerateRequest): Promise<GenerateResponse> {
    const response = await this.fetchWithRetry('/api/generate', {
      model: request.model,
      prompt: request.prompt,
      system: request.system,
      context: request.context,
      stream: request.stream ?? false,
      options: request.options,
    });

    return response as GenerateResponse;
  }

  /**
   * Generate a chat response from a conversation
   */
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const response = await this.fetchWithRetry('/api/chat', {
      model: request.model,
      messages: request.messages,
      stream: request.stream ?? false,
      options: request.options,
    });

    return response as ChatResponse;
  }

  /**
   * Check if the Ollama server is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${this.host}/api/tags`, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * List available models
   */
  async listModels(): Promise<string[]> {
    const response = await this.fetchWithRetry('/api/tags', undefined, 'GET');
    const data = response as ListModelsResponse;
    return data.models.map((model) => model.name);
  }

  /**
   * Get information about a specific model
   */
  async getModelInfo(name: string): Promise<ModelInfo | undefined> {
    try {
      const response = await this.fetchWithRetry('/api/show', { name });
      const data = response as { license?: string; modelfile?: string; parameters?: string; template?: string; details?: { format: string; family: string; parameter_size: string; quantization_level: string } };

      // Also get model list to get size and modified_at info
      const models = await this.listModels();
      const modelList = await this.fetchWithRetry('/api/tags', undefined, 'GET') as ListModelsResponse;
      const modelData = modelList.models.find(m => m.name === name || m.name === `${name}:latest`);

      return {
        name,
        size: modelData?.size,
        digest: modelData?.digest,
        modified_at: modelData?.modified_at,
      };
    } catch {
      return undefined;
    }
  }

  /**
   * Fetch with retry logic and timeout
   */
  private async fetchWithRetry(
    endpoint: string,
    body?: unknown,
    method: 'POST' | 'GET' = 'POST'
  ): Promise<unknown> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        return await this.fetch(endpoint, body, method);
      } catch (error) {
        lastError = error as Error;

        // Don't retry on client errors (4xx)
        if (error instanceof OllamaError && error.statusCode && error.statusCode < 500) {
          throw error;
        }

        // Wait before retrying with exponential backoff
        if (attempt < this.retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          await this.sleep(delay);
        }
      }
    }

    throw lastError;
  }

  /**
   * Core fetch method with timeout handling
   */
  private async fetch(
    endpoint: string,
    body?: unknown,
    method: 'POST' | 'GET' = 'POST'
  ): Promise<unknown> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const url = `${this.host}${endpoint}`;
      const options: RequestInit = {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      };

      const response = await fetch(url, options);
      clearTimeout(timeoutId);

      if (!response.ok) {
        const responseBody = await response.text();
        let errorMessage = `Ollama API error: ${response.status} ${response.statusText}`;

        try {
          const errorJson = JSON.parse(responseBody) as ErrorResponse;
          errorMessage = errorJson.error || errorMessage;
        } catch {
          // Use default error message if response isn't JSON
        }

        throw new OllamaError(errorMessage, response.status, responseBody);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof OllamaError) {
        throw error;
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new OllamaError(`Request timed out after ${this.timeout}ms`);
        }
        throw new OllamaError(`Network error: ${error.message}`);
      }

      throw new OllamaError('Unknown error occurred');
    }
  }

  /**
   * Sleep utility for retry backoff
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default OllamaClient;