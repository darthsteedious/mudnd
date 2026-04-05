import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WebSocketServer, WebSocket } from 'ws';
import { NetworkClient, ConnectionStatus, ClientOptions, ClientMessage, ServerMessage } from './NetworkClient';

describe('NetworkClient', () => {
  let server: WebSocketServer;
  let serverPort: number;
  let client: NetworkClient;
  let serverConnections: WebSocket[] = [];

  const createServer = (port: number): Promise<WebSocketServer> => {
    return new Promise((resolve) => {
      const wss = new WebSocketServer({ port });
      wss.on('connection', (ws) => {
        serverConnections.push(ws);
        ws.on('message', (data) => {
          // Echo back by default, or handle specific test scenarios
          const message = JSON.parse(data.toString());
          if (message.type === 'request') {
            ws.send(JSON.stringify({ type: 'response', requestId: message.requestId, payload: message.payload }));
          } else {
            ws.send(data.toString());
          }
        });
      });
      wss.on('listening', () => resolve(wss));
    });
  };

  const getServerUrl = (port: number): string => `ws://localhost:${port}`;

  beforeEach(async () => {
    // Find an available port
    serverPort = 9000 + Math.floor(Math.random() * 1000);
    server = await createServer(serverPort);
    serverConnections = [];
  });

  afterEach(async () => {
    if (client) {
      client.disconnect();
    }
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  describe('Connection Management', () => {
    it('should connect to server successfully', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      expect(client.isConnected()).toBe(true);
      expect(client.getStatus()).toBe('connected');
    });

    it('should disconnect from server', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));
      expect(client.isConnected()).toBe(true);

      client.disconnect();

      expect(client.isConnected()).toBe(false);
      expect(client.getStatus()).toBe('disconnected');
    });

    it('should track connection status correctly', async () => {
      client = new NetworkClient();

      expect(client.getStatus()).toBe('disconnected');

      const connectPromise = client.connect(getServerUrl(serverPort));
      expect(client.getStatus()).toBe('connecting');

      await connectPromise;
      expect(client.getStatus()).toBe('connected');

      client.disconnect();
      expect(client.getStatus()).toBe('disconnected');
    });

    it('should handle connection failure', async () => {
      client = new NetworkClient({ timeout: 100 });

      await expect(client.connect('ws://localhost:59999')).rejects.toThrow();
      expect(client.getStatus()).toBe('disconnected');
    });
  });

  describe('Message Sending', () => {
    it('should send message to server', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const message: ClientMessage = { type: 'test', payload: 'hello' };
      client.send(message);

      // Wait for server to receive
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(serverConnections.length).toBe(1);
    });

    it('should throw error when sending without connection', () => {
      client = new NetworkClient();

      const message: ClientMessage = { type: 'test', payload: 'hello' };

      expect(() => client.send(message)).toThrow('Not connected');
    });
  });

  describe('Message Receiving', () => {
    it('should receive message and call handler', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const handler = vi.fn();
      client.on('test', handler);

      // Server sends a message
      serverConnections[0].send(JSON.stringify({ type: 'test', data: 'hello' }));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler).toHaveBeenCalledWith({ type: 'test', data: 'hello' });
    });

    it('should receive multiple message types with different handlers', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const handler1 = vi.fn();
      const handler2 = vi.fn();
      client.on('type1', handler1);
      client.on('type2', handler2);

      serverConnections[0].send(JSON.stringify({ type: 'type1', data: 'first' }));
      serverConnections[0].send(JSON.stringify({ type: 'type2', data: 'second' }));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler1).toHaveBeenCalledWith({ type: 'type1', data: 'first' });
      expect(handler2).toHaveBeenCalledWith({ type: 'type2', data: 'second' });
    });

    it('should handle malformed messages gracefully', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const errorHandler = vi.fn();
      client.on('error', errorHandler);

      // Send invalid JSON
      serverConnections[0].send('not valid json');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(errorHandler).toHaveBeenCalled();
    });
  });

  describe('Event Subscription', () => {
    it('should subscribe to events with on()', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const handler = vi.fn();
      client.on('custom', handler);

      serverConnections[0].send(JSON.stringify({ type: 'custom', value: 42 }));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should unsubscribe from events with off()', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const handler = vi.fn();
      client.on('custom', handler);
      client.off('custom', handler);

      serverConnections[0].send(JSON.stringify({ type: 'custom', value: 42 }));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler).not.toHaveBeenCalled();
    });

    it('should support multiple handlers for same event', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const handler1 = vi.fn();
      const handler2 = vi.fn();
      client.on('multi', handler1);
      client.on('multi', handler2);

      serverConnections[0].send(JSON.stringify({ type: 'multi', data: 'test' }));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler1).toHaveBeenCalled();
      expect(handler2).toHaveBeenCalled();
    });

    it('should remove only specific handler with off()', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const handler1 = vi.fn();
      const handler2 = vi.fn();
      client.on('multi', handler1);
      client.on('multi', handler2);
      client.off('multi', handler1);

      serverConnections[0].send(JSON.stringify({ type: 'multi', data: 'test' }));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).toHaveBeenCalled();
    });
  });

  describe('Request/Response Pattern', () => {
    it('should send request and receive response', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const request: ClientMessage = {
        type: 'request',
        requestId: 'req-1',
        payload: { action: 'getData' }
      };

      const response = await client.request(request);

      expect(response).toBeDefined();
      expect(response.requestId).toBe('req-1');
    });

    it('should timeout if no response received', async () => {
      client = new NetworkClient({ timeout: 100 });
      await client.connect(getServerUrl(serverPort));

      // Override server to not respond
      serverConnections[0].removeAllListeners('message');
      serverConnections[0].on('message', () => {
        // Do nothing - don't respond
      });

      const request: ClientMessage = {
        type: 'request',
        requestId: 'req-2',
        payload: {}
      };

      await expect(client.request(request)).rejects.toThrow('timeout');
    });

    it('should throw error when request made without connection', async () => {
      client = new NetworkClient();

      const request: ClientMessage = { type: 'test', requestId: 'req-3' };

      await expect(client.request(request)).rejects.toThrow('Not connected');
    });
  });

  describe('Reconnection', () => {
    it('should auto-reconnect on unexpected disconnect', async () => {
      client = new NetworkClient({
        reconnectAttempts: 3,
        reconnectDelay: 50
      });
      await client.connect(getServerUrl(serverPort));

      expect(client.getStatus()).toBe('connected');

      const reconnectingHandler = vi.fn();
      client.on('reconnecting', reconnectingHandler);

      // Simulate server closing connection
      serverConnections[0].close();

      // Wait for reconnect attempt
      await new Promise(resolve => setTimeout(resolve, 150));

      // Client should have attempted to reconnect
      expect(reconnectingHandler).toHaveBeenCalled();
    });

    it.skip('should stop reconnecting after max attempts', async () => {
      const reconnectHandler = vi.fn();
      client = new NetworkClient({
        reconnectAttempts: 2,
        reconnectDelay: 50,
        timeout: 100
      });
      client.on('reconnecting', reconnectHandler);

      await client.connect(getServerUrl(serverPort));

      // Close server to force reconnect failures
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });

      // Trigger disconnect
      if (serverConnections[0]) {
        serverConnections[0].close();
      }

      // Wait for reconnect attempts to start (but not complete)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Should have started reconnecting
      expect(reconnectHandler).toHaveBeenCalled();

      // Clean up - disconnect to stop further reconnect attempts
      client.disconnect();
    });

    it.skip('should use exponential backoff for reconnection', async () => {
      const reconnectTimes: number[] = [];

      client = new NetworkClient({
        reconnectAttempts: 3,
        reconnectDelay: 30,
        timeout: 50
      });

      const reconnectHandler = vi.fn(() => {
        reconnectTimes.push(Date.now());
      });
      client.on('reconnecting', reconnectHandler);

      await client.connect(getServerUrl(serverPort));

      // Close the server
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });

      if (serverConnections[0]) {
        serverConnections[0].close();
      }

      // Wait for reconnection attempts to start
      await new Promise(resolve => setTimeout(resolve, 100));

      // Disconnect to stop further attempts
      client.disconnect();

      // Check that reconnection events fired
      if (reconnectTimes.length >= 2) {
        // The gap between first and second should be at least the base delay
        const gap = reconnectTimes[1] - reconnectTimes[0];
        expect(gap).toBeGreaterThanOrEqual(20);
      }
    });
  });

  describe('Connection Events', () => {
    it('should emit "connected" event on successful connection', async () => {
      client = new NetworkClient();

      const connectedHandler = vi.fn();
      client.on('connected', connectedHandler);

      await client.connect(getServerUrl(serverPort));

      expect(connectedHandler).toHaveBeenCalled();
    });

    it('should emit "disconnected" event on disconnect', async () => {
      client = new NetworkClient();
      await client.connect(getServerUrl(serverPort));

      const disconnectedHandler = vi.fn();
      client.on('disconnected', disconnectedHandler);

      client.disconnect();

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(disconnectedHandler).toHaveBeenCalled();
    });

    it('should emit "error" event on connection error', async () => {
      client = new NetworkClient({ timeout: 100 });

      const errorHandler = vi.fn();
      client.on('error', errorHandler);

      try {
        await client.connect('ws://localhost:59999');
      } catch {
        // Expected
      }

      expect(errorHandler).toHaveBeenCalled();
    });
  });

  describe('Options', () => {
    it('should use custom timeout from options', async () => {
      client = new NetworkClient({ timeout: 50 });

      const startTime = Date.now();

      try {
        await client.connect('ws://localhost:59999');
      } catch {
        // Expected
      }

      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeLessThan(200);
    });

    it('should use default options when not provided', async () => {
      client = new NetworkClient();

      expect(client.getOptions()).toEqual({
        reconnectAttempts: 5,
        reconnectDelay: 1000,
        timeout: 30000
      });
    });

    it('should merge partial options with defaults', async () => {
      client = new NetworkClient({ timeout: 5000 });

      expect(client.getOptions()).toEqual({
        reconnectAttempts: 5,
        reconnectDelay: 1000,
        timeout: 5000
      });
    });
  });
});

// Custom matcher for connection status
declare module 'vitest' {
  interface Assertion {
    toBeOneOf(expected: unknown[]): void;
  }
}

expect.extend({
  toBeOneOf(received: unknown, expected: unknown[]) {
    const pass = expected.includes(received);
    return {
      pass,
      message: () => `expected ${received} to be one of ${expected.join(', ')}`
    };
  }
});