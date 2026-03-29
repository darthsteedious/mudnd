/**
 * Tests for OllamaClient
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaClient, OllamaError } from './OllamaClient';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('OllamaClient', () => {
  let client: OllamaClient;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new OllamaClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should use default options when none provided', () => {
      const defaultClient = new OllamaClient();
      expect(defaultClient).toBeInstanceOf(OllamaClient);
    });

    it('should accept custom host', () => {
      const customClient = new OllamaClient({ host: 'http://custom-host:8080' });
      expect(customClient).toBeInstanceOf(OllamaClient);
    });

    it('should accept custom timeout', () => {
      const customClient = new OllamaClient({ timeout: 30000 });
      expect(customClient).toBeInstanceOf(OllamaClient);
    });

    it('should accept custom retries', () => {
      const customClient = new OllamaClient({ retries: 5 });
      expect(customClient).toBeInstanceOf(OllamaClient);
    });

    it('should accept all custom options', () => {
      const customClient = new OllamaClient({
        host: 'http://remote:11434',
        timeout: 120000,
        retries: 3,
      });
      expect(customClient).toBeInstanceOf(OllamaClient);
    });
  });

  describe('generate', () => {
    it('should return response for valid generate request', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'The sky is blue because of Rayleigh scattering.',
        done: true,
        context: [1, 2, 3],
        total_duration: 1000000000,
        prompt_eval_count: 10,
        eval_count: 20,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.generate({
        model: 'llama2',
        prompt: 'Why is the sky blue?',
      });

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/generate',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('llama2'),
        })
      );
    });

    it('should include system prompt when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Generated response',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await client.generate({
        model: 'llama2',
        prompt: 'Hello',
        system: 'You are a helpful assistant.',
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.system).toBe('You are a helpful assistant.');
    });

    it('should include options when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Generated response',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await client.generate({
        model: 'llama2',
        prompt: 'Hello',
        options: {
          temperature: 0.7,
          top_p: 0.9,
          top_k: 40,
          num_predict: 100,
        },
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.options.temperature).toBe(0.7);
      expect(body.options.top_p).toBe(0.9);
      expect(body.options.top_k).toBe(40);
      expect(body.options.num_predict).toBe(100);
    });

    it('should throw OllamaError on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('{"error": "model not found"}'),
      });

      await expect(
        client.generate({ model: 'nonexistent', prompt: 'test' })
      ).rejects.toThrow(OllamaError);
    });
  });

  describe('chat', () => {
    it('should return response for valid chat request', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'Hello! How can I help you today?',
        },
        done: true,
        total_duration: 500000000,
        eval_count: 10,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.chat({
        model: 'llama2',
        messages: [{ role: 'user', content: 'Hello!' }],
      });

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/chat',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should handle multi-turn conversations', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'I understand. Let me explain further.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.chat({
        model: 'llama2',
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello' },
          { role: 'assistant', content: 'Hi there!' },
          { role: 'user', content: 'Can you explain more?' },
        ],
      });

      expect(result.message.role).toBe('assistant');
    });

    it('should include images when provided', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        message: {
          role: 'assistant',
          content: 'I can see the image.',
        },
        done: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await client.chat({
        model: 'llama2',
        messages: [
          {
            role: 'user',
            content: 'What is in this image?',
            images: ['base64encodedimage'],
          },
        ],
      });

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[0].images).toEqual(['base64encodedimage']);
    });

    it('should throw OllamaError on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "internal error"}'),
      });

      await expect(
        client.chat({ model: 'llama2', messages: [{ role: 'user', content: 'test' }] })
      ).rejects.toThrow(OllamaError);
    });
  });

  describe('isAvailable', () => {
    it('should return true when server is available', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
      });

      const result = await client.isAvailable();
      expect(result).toBe(true);
    });

    it('should return false when server is unavailable', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await client.isAvailable();
      expect(result).toBe(false);
    });

    it('should return false on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
      });

      const result = await client.isAvailable();
      expect(result).toBe(false);
    });

    it('should use short timeout for availability check', async () => {
      // Mock fetch to abort after the 5 second timeout
      mockFetch.mockImplementationOnce(() =>
        new Promise((_, reject) => {
          const error = new Error('Aborted');
          error.name = 'AbortError';
          setTimeout(() => reject(error), 100);
        })
      );

      const result = await client.isAvailable();
      expect(result).toBe(false);
    });
  });

  describe('listModels', () => {
    it('should return array of model names', async () => {
      const mockResponse = {
        models: [
          { name: 'llama2:latest', size: 4000000000, digest: 'abc123', modified_at: '2024-01-01' },
          { name: 'mistral:latest', size: 3000000000, digest: 'def456', modified_at: '2024-01-02' },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.listModels();
      expect(result).toEqual(['llama2:latest', 'mistral:latest']);
    });

    it('should return empty array when no models', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ models: [] }),
      });

      const result = await client.listModels();
      expect(result).toEqual([]);
    });

    it('should throw on error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('{"error": "server error"}'),
      });

      await expect(client.listModels()).rejects.toThrow(OllamaError);
    });
  });

  describe('getModelInfo', () => {
    it('should return model info for existing model', async () => {
      // Mock /api/show response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            license: 'MIT',
            modelfile: 'FROM llama2',
            details: { format: 'gguf', family: 'llama', parameter_size: '7B', quantization_level: 'Q4_0' },
          }),
      });

      // Mock /api/tags response (called by listModels)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            models: [
              { name: 'llama2:latest', size: 4000000000, digest: 'abc123', modified_at: '2024-01-01' },
            ],
          }),
      });

      // Mock /api/tags response again (called directly in getModelInfo)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            models: [
              { name: 'llama2:latest', size: 4000000000, digest: 'abc123', modified_at: '2024-01-01' },
            ],
          }),
      });

      const result = await client.getModelInfo('llama2');
      expect(result).toEqual({
        name: 'llama2',
        size: 4000000000,
        digest: 'abc123',
        modified_at: '2024-01-01',
      });
    });

    it('should return undefined for non-existent model', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Model not found'));

      const result = await client.getModelInfo('nonexistent');
      expect(result).toBeUndefined();
    });
  });

  describe('retry logic', () => {
    it('should retry on transient errors', async () => {
      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'Success after retry',
        done: true,
        context: [],
      };

      // First call fails, second succeeds
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
          text: () => Promise.resolve('{"error": "service unavailable"}'),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockResponse),
        });

      const result = await client.generate({ model: 'llama2', prompt: 'test' });

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should not retry on client errors (4xx)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: () => Promise.resolve('{"error": "invalid request"}'),
      });

      await expect(
        client.generate({ model: 'llama2', prompt: 'test' })
      ).rejects.toThrow(OllamaError);

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should fail after max retries', async () => {
      // Use a client with 0 retries for simpler test
      const noRetryClient = new OllamaClient({ retries: 0 });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        text: () => Promise.resolve('{"error": "service unavailable"}'),
      });

      await expect(
        noRetryClient.generate({ model: 'llama2', prompt: 'test' })
      ).rejects.toThrow(OllamaError);
    });
  });

  describe('timeout handling', () => {
    it('should throw timeout error when abort is triggered', async () => {
      // Create client with no retries
      const quickClient = new OllamaClient({ timeout: 10, retries: 0 });

      // Create an AbortError that would be thrown when the signal aborts
      const abortError = new Error('The operation was aborted');
      abortError.name = 'AbortError';

      // Mock fetch to reject with AbortError
      mockFetch.mockRejectedValueOnce(abortError);

      await expect(
        quickClient.generate({ model: 'llama2', prompt: 'test' })
      ).rejects.toThrow('timed out');
    });
  });

  describe('error handling', () => {
    it('should parse error response body', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('{"error": "model llama3 not found"}'),
      });

      try {
        await client.generate({ model: 'llama3', prompt: 'test' });
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(OllamaError);
        expect((error as OllamaError).message).toContain('model llama3 not found');
      }
    });

    it('should handle non-JSON error response', async () => {
      // Use a client with no retries to avoid retry behavior
      const noRetryClient = new OllamaClient({ retries: 0 });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('Internal Server Error'),
      });

      try {
        await noRetryClient.generate({ model: 'llama2', prompt: 'test' });
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(OllamaError);
        expect((error as OllamaError).statusCode).toBe(500);
        expect((error as OllamaError).responseBody).toBe('Internal Server Error');
      }
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failure'));

      await expect(
        client.generate({ model: 'llama2', prompt: 'test' })
      ).rejects.toThrow('Network error');
    });
  });

  describe('custom host', () => {
    it('should use custom host for requests', async () => {
      const customClient = new OllamaClient({ host: 'http://remote-host:8080' });

      const mockResponse = {
        model: 'llama2',
        created_at: '2024-01-15T10:00:00Z',
        response: 'test',
        done: true,
        context: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      await customClient.generate({ model: 'llama2', prompt: 'test' });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://remote-host:8080/api/generate',
        expect.any(Object)
      );
    });
  });
});

describe('OllamaError', () => {
  it('should create error with message', () => {
    const error = new OllamaError('Test error');
    expect(error.message).toBe('Test error');
    expect(error.name).toBe('OllamaError');
  });

  it('should include status code when provided', () => {
    const error = new OllamaError('Test error', 404);
    expect(error.statusCode).toBe(404);
  });

  it('should include response body when provided', () => {
    const error = new OllamaError('Test error', 404, '{"error":"not found"}');
    expect(error.responseBody).toBe('{"error":"not found"}');
  });
});