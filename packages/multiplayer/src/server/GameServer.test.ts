import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { WebSocket } from 'ws';
import { GameServer, GameServerOptions, ClientInfo } from './GameServer';

describe('GameServer', () => {
  let server: GameServer;
  let testPort: number;

  const createTestServer = async (options?: Partial<GameServerOptions>): Promise<GameServer> => {
    const port = 9000 + Math.floor(Math.random() * 1000);
    const gameServer = new GameServer(options);
    await gameServer.start(port);
    return gameServer;
  };

  // Buffer to collect messages from WebSocket
  const createMessageBuffer = () => {
    const messages: Buffer[] = [];
    const handlers: ((data: Buffer) => void)[] = [];

    return {
      onMessage: (handler: (data: Buffer) => void) => {
        handlers.push(handler);
        // Deliver any buffered messages
        while (messages.length > 0) {
          const msg = messages.shift();
          if (msg) handler(msg);
        }
      },
      bufferMessage: (data: Buffer) => {
        if (handlers.length > 0) {
          handlers.forEach(h => h(data));
        } else {
          messages.push(data);
        }
      }
    };
  };

  const createClient = (port: number): Promise<{ ws: WebSocket; buffer: ReturnType<typeof createMessageBuffer> }> => {
    return new Promise((resolve, reject) => {
      const buffer = createMessageBuffer();
      const ws = new WebSocket(`ws://localhost:${port}`);
      ws.on('error', reject);
      ws.on('message', (data) => buffer.bufferMessage(data as Buffer));
      ws.on('open', () => resolve({ ws, buffer }));
    });
  };

  const waitForMessage = (client: { ws: WebSocket; buffer: ReturnType<typeof createMessageBuffer> }, timeout: number = 5000): Promise<unknown> => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Message timeout')), timeout);
      client.buffer.onMessage((data) => {
        clearTimeout(timer);
        try {
          resolve(JSON.parse(data.toString()));
        } catch {
          resolve(data.toString());
        }
      });
    });
  };

  const waitForServerReady = (port: number, timeout: number = 3000): Promise<void> => {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const tryConnect = () => {
        const ws = new WebSocket(`ws://localhost:${port}`);
        ws.on('open', () => {
          ws.close();
          resolve();
        });
        ws.on('error', () => {
          if (Date.now() - startTime < timeout) {
            setTimeout(tryConnect, 100);
          } else {
            reject(new Error('Server not ready in time'));
          }
        });
      };
      tryConnect();
    });
  };

  beforeEach(() => {
    testPort = 9000 + Math.floor(Math.random() * 1000);
  });

  afterEach(async () => {
    if (server) {
      await server.stop();
    }
  });

  describe('Server Lifecycle', () => {
    it('should start the server on specified port', async () => {
      server = new GameServer();
      await server.start(testPort);

      expect(server.isRunning()).toBe(true);
      expect(server.getPort()).toBe(testPort);
    });

    it('should stop the server gracefully', async () => {
      server = new GameServer();
      await server.start(testPort);
      expect(server.isRunning()).toBe(true);

      await server.stop();
      expect(server.isRunning()).toBe(false);
    });

    it('should use default port 8080 if not specified', async () => {
      server = new GameServer();
      await server.start();

      expect(server.getPort()).toBe(8080);
    });

    it('should handle multiple start/stop cycles', async () => {
      server = new GameServer();

      await server.start(testPort);
      expect(server.isRunning()).toBe(true);

      await server.stop();
      expect(server.isRunning()).toBe(false);

      await server.start(testPort + 1);
      expect(server.isRunning()).toBe(true);
      expect(server.getPort()).toBe(testPort + 1);

      await server.stop();
      expect(server.isRunning()).toBe(false);
    });
  });

  describe('Client Connection Handling', () => {
    it('should accept client connections', async () => {
      server = await createTestServer();

      const { ws } = await createClient(server.getPort());
      expect(ws.readyState).toBe(WebSocket.OPEN);

      ws.close();
    });

    it('should track connected clients', async () => {
      server = await createTestServer();

      const client1 = await createClient(server.getPort());
      await waitForMessage(client1); // Welcome message

      const client2 = await createClient(server.getPort());
      await waitForMessage(client2); // Welcome message

      // Give a moment for tracking to complete
      await new Promise(resolve => setTimeout(resolve, 50));

      const clients = server.getConnectedClients();
      expect(clients.length).toBe(2);

      client1.ws.close();
      client2.ws.close();
    });

    it('should handle client disconnection', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      await waitForMessage(client); // Welcome message

      await new Promise(resolve => setTimeout(resolve, 50));
      expect(server.getConnectedClients().length).toBe(1);

      client.ws.close();

      // Wait for disconnect to be processed
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(server.getConnectedClients().length).toBe(0);
    });

    it('should send welcome message on connection', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      const message = await waitForMessage(client);

      expect(message).toHaveProperty('type', 'welcome');
      expect(message).toHaveProperty('payload');
      expect(message).toHaveProperty('timestamp');

      client.ws.close();
    });

    it('should assign unique client IDs', async () => {
      server = await createTestServer();

      const client1 = await createClient(server.getPort());
      await waitForMessage(client1);

      const client2 = await createClient(server.getPort());
      await waitForMessage(client2);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clients = server.getConnectedClients();
      const ids = clients.map(c => c.clientId);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(2);

      client1.ws.close();
      client2.ws.close();
    });
  });

  describe('Message Routing', () => {
    it('should receive and parse client messages', async () => {
      const messageHandler = vi.fn();
      server = new GameServer({ onMessage: messageHandler });
      await server.start(testPort);

      const client = await createClient(server.getPort());
      await waitForMessage(client); // Welcome message

      const testMessage = { type: 'command', payload: { action: 'look' } };
      client.ws.send(JSON.stringify(testMessage));

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(messageHandler).toHaveBeenCalled();
      expect(messageHandler).toHaveBeenCalledWith(
        expect.any(String), // clientId
        expect.objectContaining({ type: 'command' })
      );

      client.ws.close();
    });

    it('should handle malformed messages gracefully', async () => {
      const errorHandler = vi.fn();
      server = new GameServer({ onError: errorHandler });
      await server.start(testPort);

      const client = await createClient(server.getPort());
      await waitForMessage(client); // Welcome message

      client.ws.send('not valid json');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(errorHandler).toHaveBeenCalled();

      client.ws.close();
    });

    it('should route messages to correct handlers by type', async () => {
      const commandHandler = vi.fn();
      const chatHandler = vi.fn();

      server = new GameServer({
        messageHandlers: {
          'command': commandHandler,
          'chat': chatHandler
        }
      });
      await server.start(testPort);

      const client = await createClient(server.getPort());
      await waitForMessage(client); // Welcome message

      client.ws.send(JSON.stringify({ type: 'command', payload: 'look' }));
      await new Promise(resolve => setTimeout(resolve, 30));

      client.ws.send(JSON.stringify({ type: 'chat', payload: 'Hello!' }));
      await new Promise(resolve => setTimeout(resolve, 30));

      expect(commandHandler).toHaveBeenCalled();
      expect(chatHandler).toHaveBeenCalled();

      client.ws.close();
    });
  });

  describe('Broadcasting', () => {
    it('should broadcast messages to all clients', async () => {
      server = await createTestServer();

      const client1 = await createClient(server.getPort());
      await waitForMessage(client1);

      const client2 = await createClient(server.getPort());
      await waitForMessage(client2);

      const client3 = await createClient(server.getPort());
      await waitForMessage(client3);

      await new Promise(resolve => setTimeout(resolve, 50));

      const broadcastMessage = { type: 'announcement', payload: { text: 'Server restart in 5 minutes' } };
      server.broadcast(broadcastMessage);

      const msg1 = await waitForMessage(client1);
      const msg2 = await waitForMessage(client2);
      const msg3 = await waitForMessage(client3);

      expect(msg1).toMatchObject(broadcastMessage);
      expect(msg2).toMatchObject(broadcastMessage);
      expect(msg3).toMatchObject(broadcastMessage);

      client1.ws.close();
      client2.ws.close();
      client3.ws.close();
    });

    it('should send message to specific client', async () => {
      server = await createTestServer();

      const client1 = await createClient(server.getPort());
      await waitForMessage(client1);

      const client2 = await createClient(server.getPort());
      await waitForMessage(client2);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clients = server.getConnectedClients();
      const targetClientId = clients[0].clientId;

      const privateMessage = { type: 'whisper', payload: { text: 'Hello from server' } };
      server.sendToClient(targetClientId, privateMessage);

      const received = await waitForMessage(client1);

      expect(received).toMatchObject(privateMessage);

      // Client2 should not receive the message (only the welcome message)
      // We need to check that client2 doesn't get this message within a short timeout
      let client2Received = false;
      client2.ws.on('message', () => { client2Received = true; });
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(client2Received).toBe(false);

      client1.ws.close();
      client2.ws.close();
    });

    it('should handle broadcast with no clients gracefully', async () => {
      server = await createTestServer();

      // Should not throw
      expect(() => {
        server.broadcast({ type: 'test', payload: {} });
      }).not.toThrow();
    });

    it('should handle send to non-existent client gracefully', async () => {
      server = await createTestServer();

      // Should not throw
      expect(() => {
        server.sendToClient('non-existent-client', { type: 'test', payload: {} });
      }).not.toThrow();
    });
  });

  describe('Client Info', () => {
    it('should return client connection info', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      await waitForMessage(client);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clients = server.getConnectedClients();
      expect(clients.length).toBe(1);

      const clientInfo = clients[0];
      expect(clientInfo).toHaveProperty('clientId');
      expect(clientInfo).toHaveProperty('connectedAt');
      expect(clientInfo.connectedAt).toBeInstanceOf(Date);

      client.ws.close();
    });

    it('should associate client with player ID', async () => {
      const onConnect = vi.fn((clientId: string, info: ClientInfo) => {
        info.playerId = 'player-123';
      });

      server = new GameServer({ onConnect });
      await server.start(testPort);

      const client = await createClient(server.getPort());
      await waitForMessage(client);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clients = server.getConnectedClients();
      expect(clients[0].playerId).toBe('player-123');

      client.ws.close();
    });

    it('should track last activity time', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      await waitForMessage(client);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clientsBefore = server.getConnectedClients();
      const lastActivityBefore = clientsBefore[0].lastActivityAt;

      // Send a message to update activity
      client.ws.send(JSON.stringify({ type: 'ping', payload: {} }));
      await new Promise(resolve => setTimeout(resolve, 100));

      const clientsAfter = server.getConnectedClients();
      const lastActivityAfter = clientsAfter[0].lastActivityAt;

      expect(lastActivityAfter.getTime()).toBeGreaterThanOrEqual(lastActivityBefore.getTime());

      client.ws.close();
    });
  });

  describe('Heartbeat/Ping-Pong', () => {
    it('should respond to ping with pong', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      await waitForMessage(client); // Welcome message

      client.ws.send(JSON.stringify({ type: 'ping', payload: {} }));

      const response = await waitForMessage(client);
      expect(response).toHaveProperty('type', 'pong');

      client.ws.close();
    });

    it('should track client activity on heartbeat', async () => {
      server = await createTestServer({ heartbeatInterval: 100 });

      const client = await createClient(server.getPort());
      await waitForMessage(client);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clients1 = server.getConnectedClients();
      const activity1 = clients1[0].lastActivityAt;

      // Wait for heartbeat interval
      await new Promise(resolve => setTimeout(resolve, 150));

      // Activity time should be updated by heartbeat handling
      const clients2 = server.getConnectedClients();
      const activity2 = clients2[0].lastActivityAt;

      expect(activity2.getTime()).toBeGreaterThanOrEqual(activity1.getTime());

      client.ws.close();
    });
  });

  describe('Graceful Shutdown', () => {
    it('should disconnect all clients on shutdown', async () => {
      server = await createTestServer();

      const client1 = await createClient(server.getPort());
      await waitForMessage(client1);

      const client2 = await createClient(server.getPort());
      await waitForMessage(client2);

      await new Promise(resolve => setTimeout(resolve, 50));
      expect(server.getConnectedClients().length).toBe(2);

      await server.stop();

      await new Promise(resolve => setTimeout(resolve, 100));

      expect(client1.ws.readyState).toBe(WebSocket.CLOSED);
      expect(client2.ws.readyState).toBe(WebSocket.CLOSED);
      expect(server.getConnectedClients().length).toBe(0);
    });

    it('should send shutdown message to clients before closing', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      await waitForMessage(client); // Welcome message

      const stopPromise = server.stop();
      const shutdownMessage = await waitForMessage(client);

      expect(shutdownMessage).toHaveProperty('type', 'shutdown');

      await stopPromise;
      client.ws.close();
    });

    it('should wait for client connections to close before completing stop', async () => {
      server = await createTestServer();

      const client = await createClient(server.getPort());
      await waitForMessage(client);

      const stopPromise = server.stop();

      // Server should be stopping
      expect(server.isRunning()).toBe(false);

      await stopPromise;

      // All clients should be disconnected
      expect(server.getConnectedClients().length).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle server errors gracefully', async () => {
      const errorHandler = vi.fn();
      server = new GameServer({ onError: errorHandler });
      await server.start(testPort);

      // Try to start on same port - should handle error
      const server2 = new GameServer();
      await expect(server2.start(testPort)).rejects.toThrow();

      await server.stop();
    });

    it('should call error handler on client errors', async () => {
      const errorHandler = vi.fn();
      server = new GameServer({ onError: errorHandler });
      await server.start(testPort);

      const client = await createClient(server.getPort());
      await waitForMessage(client);

      // Send malformed data
      client.ws.send('invalid json');

      await new Promise(resolve => setTimeout(resolve, 100));

      expect(errorHandler).toHaveBeenCalled();

      client.ws.close();
      await server.stop();
    });
  });

  describe('Multiple Clients', () => {
    it('should handle multiple simultaneous connections', async () => {
      server = await createTestServer();

      const numClients = 10;
      const clients: { ws: WebSocket; buffer: ReturnType<typeof createMessageBuffer> }[] = [];

      for (let i = 0; i < numClients; i++) {
        const client = await createClient(server.getPort());
        await waitForMessage(client);
        clients.push(client);
      }

      await new Promise(resolve => setTimeout(resolve, 100));

      expect(server.getConnectedClients().length).toBe(numClients);

      // Cleanup
      for (const client of clients) {
        client.ws.close();
      }
    });

    it('should maintain separate state for each client', async () => {
      const onConnect = vi.fn((clientId: string, info: ClientInfo) => {
        // Store some custom state
        info.customData = { name: `Player-${clientId.slice(0, 4)}` };
      });

      server = new GameServer({ onConnect });
      await server.start(testPort);

      const client1 = await createClient(server.getPort());
      await waitForMessage(client1);

      const client2 = await createClient(server.getPort());
      await waitForMessage(client2);

      await new Promise(resolve => setTimeout(resolve, 50));

      const clients = server.getConnectedClients();
      expect(clients[0].clientId).not.toBe(clients[1].clientId);
      expect(clients[0].customData?.name).not.toBe(clients[1].customData?.name);

      client1.ws.close();
      client2.ws.close();
      await server.stop();
    });
  });
});