import { describe, it, expect, vi } from 'vitest';
import { WebSocket, Data } from 'ws';
import { WebSocketHandler, WebSocketMessage, WebSocketResponse } from './WebSocketHandler';
import { Game, World, Room, Player } from '@mudnd/core-engine';
import { WebSession } from '../session/WebSession';

// Mock WebSocket for unit testing without actual server
describe('WebSocketHandler', () => {
  function createTestGame(): Game {
    const tavern = new Room({
      id: 'room-1',
      name: 'Test Tavern',
      description: 'A test tavern'
    });
    const world = new World('world-1', 'Test World', [tavern]);
    const player = new Player({ id: 'player-1', name: 'TestPlayer' });
    player.setCurrentRoom('room-1');
    return new Game(world, player);
  }

  it('should handle connection and send welcome message', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    // Create a mock WebSocket
    const mockWs = {
      send: vi.fn(),
      on: vi.fn(),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);

    // Should send welcome message
    expect(mockWs.send).toHaveBeenCalled();
    const welcomeCall = mockWs.send.mock.calls.find(
      (call) => JSON.parse(call[0]).type === 'welcome'
    );
    expect(welcomeCall).toBeDefined();
    const welcomeMessage = JSON.parse(welcomeCall[0]) as WebSocketResponse;
    expect(welcomeMessage.type).toBe('welcome');
    expect(welcomeMessage.success).toBe(true);
  });

  it('should send initial look on connection', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    const mockWs = {
      send: vi.fn(),
      on: vi.fn(),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);

    // Should send initial look output
    const outputCall = mockWs.send.mock.calls.find(
      (call) => JSON.parse(call[0]).type === 'output'
    );
    expect(outputCall).toBeDefined();
    const outputMessage = JSON.parse(outputCall[0]) as WebSocketResponse;
    expect(outputMessage.type).toBe('output');
    expect(outputMessage.message).toContain('Test Tavern');
  });

  it('should handle valid JSON command message', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    let messageHandler: ((data: Data) => void) | undefined;
    const mockWs = {
      send: vi.fn(),
      on: vi.fn((event: string, cb: (data: Data) => void) => {
        if (event === 'message') {
          messageHandler = cb;
        }
      }),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);

    // Clear the initial calls
    mockWs.send.mockClear();

    // Simulate receiving a valid command message
    const command: WebSocketMessage = {
      type: 'command',
      payload: 'look'
    };
    messageHandler!(Buffer.from(JSON.stringify(command)));

    // Should have sent an output response
    expect(mockWs.send).toHaveBeenCalledTimes(1);
    const response = JSON.parse(mockWs.send.mock.calls[0][0]) as WebSocketResponse;
    expect(response.type).toBe('output');
    expect(response.success).toBe(true);
    expect(response.message).toContain('Test Tavern');
  });

  it('should handle invalid JSON message gracefully', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    let messageHandler: ((data: Data) => void) | undefined;
    const mockWs = {
      send: vi.fn(),
      on: vi.fn((event: string, cb: (data: Data) => void) => {
        if (event === 'message') {
          messageHandler = cb;
        }
      }),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);

    // Clear the initial calls
    mockWs.send.mockClear();

    // Simulate receiving invalid JSON
    messageHandler!(Buffer.from('not valid json'));

    // Should have sent an error response
    expect(mockWs.send).toHaveBeenCalledTimes(1);
    const response = JSON.parse(mockWs.send.mock.calls[0][0]) as WebSocketResponse;
    expect(response.type).toBe('error');
    expect(response.success).toBe(false);
    expect(response.message).toContain('Invalid message format');
  });

  it('should route command correctly through handleCommand', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    let messageHandler: ((data: Data) => void) | undefined;
    const mockWs = {
      send: vi.fn(),
      on: vi.fn((event: string, cb: (data: Data) => void) => {
        if (event === 'message') {
          messageHandler = cb;
        }
      }),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);
    mockWs.send.mockClear();

    // Send help command
    const command: WebSocketMessage = {
      type: 'command',
      payload: 'help'
    };
    messageHandler!(Buffer.from(JSON.stringify(command)));

    expect(mockWs.send).toHaveBeenCalledTimes(1);
    const response = JSON.parse(mockWs.send.mock.calls[0][0]) as WebSocketResponse;
    expect(response.type).toBe('output');
    expect(response.success).toBe(true);
  });

  it('should handle disconnect and clean up session', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    let closeHandler: (() => void) | undefined;
    const mockWs = {
      send: vi.fn(),
      on: vi.fn((event: string, cb: () => void) => {
        if (event === 'close') {
          closeHandler = cb;
        }
      }),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);

    // Session should be tracked
    expect(handler['sessions'].has(mockWs)).toBe(true);
    expect(handler['sessions'].size).toBe(1);

    // Simulate disconnect
    closeHandler!();

    // Session should be cleaned up
    expect(handler['sessions'].has(mockWs)).toBe(false);
    expect(handler['sessions'].size).toBe(0);
  });

  it('should track sessions for connected clients', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    const mockWs = {
      send: vi.fn(),
      on: vi.fn(),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);

    // Session should be tracked
    expect(handler['sessions'].has(mockWs)).toBe(true);
    expect(handler['sessions'].size).toBe(1);
  });

  it('should call session.disconnect() on WebSocket close', () => {
    const handler = new WebSocketHandler();
    const game = createTestGame();
    const session = new WebSession('test-session', game);

    // Spy on disconnect
    const disconnectSpy = vi.spyOn(session, 'disconnect');

    let closeHandler: (() => void) | undefined;
    const mockWs = {
      send: vi.fn(),
      on: vi.fn((event: string, cb: () => void) => {
        if (event === 'close') {
          closeHandler = cb;
        }
      }),
    } as unknown as WebSocket;

    handler.handleConnection(mockWs, session);
    closeHandler!();

    expect(disconnectSpy).toHaveBeenCalled();
    disconnectSpy.mockRestore();
  });
});