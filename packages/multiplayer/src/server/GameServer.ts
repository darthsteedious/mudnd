/**
 * GameServer - WebSocket server for multiplayer game communication.
 *
 * Manages client connections, message routing, and broadcasting.
 * Integrates with RoomManager for room-based player presence.
 */

import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { RoomManager } from './RoomManager';
import type { ServerMessage } from './types';

/**
 * Information about a connected client
 */
export interface ClientInfo {
  clientId: string;
  playerId?: string;
  playerName?: string;
  connectedAt: Date;
  lastActivityAt: Date;
  customData?: Record<string, unknown>;
}

/**
 * Handler function type for incoming messages
 */
export type MessageHandler = (clientId: string, message: unknown) => void;

/**
 * Handler function type for client connections
 */
export type ConnectionHandler = (clientId: string, info: ClientInfo) => void;

/**
 * Handler function type for errors
 */
export type ErrorHandler = (error: Error, clientId?: string) => void;

/**
 * Configuration options for the GameServer
 */
export interface GameServerOptions {
  port?: number;
  host?: string;
  onConnect?: ConnectionHandler;
  onDisconnect?: (clientId: string, info: ClientInfo) => void;
  onMessage?: MessageHandler;
  onError?: ErrorHandler;
  messageHandlers?: Record<string, MessageHandler>;
  heartbeatInterval?: number;
  welcomeMessage?: ServerMessage;
}

/**
 * Internal client state
 */
interface ClientState extends ClientInfo {
  ws: WebSocket;
  isAlive: boolean;
}

/**
 * GameServer manages WebSocket connections for multiplayer game sessions.
 *
 * Features:
 * - Client connection tracking
 * - Message routing by type
 * - Broadcasting to all or specific clients
 * - Heartbeat/ping-pong for connection health
 * - Graceful shutdown
 */
export class GameServer {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, ClientState> = new Map();
  private wsToClientId: Map<WebSocket, string> = new Map();
  private roomManager: RoomManager;
  private port: number = 8080;
  private host: string = 'localhost';
  private running: boolean = false;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  private readonly options: Required<Omit<GameServerOptions, 'welcomeMessage'>> & { welcomeMessage?: ServerMessage };

  constructor(options: GameServerOptions = {}) {
    this.roomManager = new RoomManager();
    this.roomManager.setSendFunction((clientId, message) => {
      this.sendToClient(clientId, message);
    });

    this.options = {
      port: options.port ?? 8080,
      host: options.host ?? 'localhost',
      onConnect: options.onConnect ?? (() => {}),
      onDisconnect: options.onDisconnect ?? (() => {}),
      onMessage: options.onMessage ?? (() => {}),
      onError: options.onError ?? (() => {}),
      messageHandlers: options.messageHandlers ?? {},
      heartbeatInterval: options.heartbeatInterval ?? 30000,
      welcomeMessage: options.welcomeMessage ?? {
        type: 'welcome',
        payload: {
          message: 'Welcome to the game server!',
          serverTime: new Date()
        },
        timestamp: new Date()
      }
    };
  }

  /**
   * Start the WebSocket server
   * @param port - Port to listen on (defaults to options.port or 8080)
   */
  async start(port?: number): Promise<void> {
    const listenPort = port ?? this.options.port;
    this.port = listenPort;

    return new Promise((resolve, reject) => {
      try {
        this.wss = new WebSocketServer({ port: listenPort, host: this.options.host });

        this.wss.on('listening', () => {
          this.running = true;
          this.startHeartbeat();
          resolve();
        });

        this.wss.on('connection', (ws: WebSocket) => {
          this.handleConnection(ws);
        });

        this.wss.on('error', (error: Error) => {
          this.options.onError(error);
          reject(error);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Stop the server gracefully
   */
  async stop(): Promise<void> {
    if (!this.wss) {
      return;
    }

    this.running = false;
    this.stopHeartbeat();

    // Send shutdown message to all clients
    const shutdownMessage: ServerMessage = {
      type: 'shutdown',
      payload: { message: 'Server is shutting down' },
      timestamp: new Date()
    };
    this.broadcast(shutdownMessage);

    // Close all client connections
    const closePromises: Promise<void>[] = [];
    for (const [clientId, state] of this.clients) {
      closePromises.push(this.closeClient(clientId, state.ws));
    }
    await Promise.all(closePromises);

    // Close the server
    return new Promise((resolve) => {
      if (this.wss) {
        this.wss.close(() => {
          this.clients.clear();
          this.wsToClientId.clear();
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Check if the server is currently running
   */
  isRunning(): boolean {
    return this.running;
  }

  /**
   * Get the port the server is listening on
   */
  getPort(): number {
    return this.port;
  }

  /**
   * Get the RoomManager instance
   */
  getRoomManager(): RoomManager {
    return this.roomManager;
  }

  /**
   * Get information about all connected clients
   */
  getConnectedClients(): ClientInfo[] {
    const clients: ClientInfo[] = [];
    for (const [, state] of this.clients) {
      clients.push(this.createClientInfo(state));
    }
    return clients;
  }

  /**
   * Broadcast a message to all connected clients
   */
  broadcast(message: ServerMessage): void {
    const serialized = JSON.stringify(message);
    for (const [, state] of this.clients) {
      if (state.ws.readyState === WebSocket.OPEN) {
        state.ws.send(serialized);
      }
    }
  }

  /**
   * Send a message to a specific client
   */
  sendToClient(clientId: string, message: ServerMessage): void {
    const state = this.clients.get(clientId);
    if (state && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify(message));
    }
  }

  /**
   * Handle a new WebSocket connection
   */
  private handleConnection(ws: WebSocket): void {
    const clientId = uuidv4();
    const now = new Date();

    const clientState: ClientState = {
      clientId,
      ws,
      connectedAt: now,
      lastActivityAt: now,
      isAlive: true
    };

    this.clients.set(clientId, clientState);
    this.wsToClientId.set(ws, clientId);

    // Setup ping-pong for connection health
    ws.on('pong', () => {
      const state = this.clients.get(clientId);
      if (state) {
        state.isAlive = true;
        state.lastActivityAt = new Date();
      }
    });

    // Handle incoming messages
    ws.on('message', (data: Buffer) => {
      this.handleMessage(clientId, data);
    });

    // Handle disconnection
    ws.on('close', () => {
      this.handleDisconnect(clientId);
    });

    // Handle errors
    ws.on('error', (error: Error) => {
      this.options.onError(error, clientId);
    });

    // Send welcome message
    if (this.options.welcomeMessage) {
      ws.send(JSON.stringify(this.options.welcomeMessage));
    }

    // Call onConnect handler - pass mutable client info wrapper
    const clientInfo: ClientInfo = new Proxy({}, {
      get: (_, prop) => {
        if (prop === 'clientId') return clientState.clientId;
        if (prop === 'connectedAt') return clientState.connectedAt;
        if (prop === 'lastActivityAt') return clientState.lastActivityAt;
        if (prop === 'playerId') return clientState.playerId;
        if (prop === 'playerName') return clientState.playerName;
        if (prop === 'customData') return clientState.customData;
        return undefined;
      },
      set: (_, prop, value) => {
        if (prop === 'playerId') { clientState.playerId = value; return true; }
        if (prop === 'playerName') { clientState.playerName = value; return true; }
        if (prop === 'customData') { clientState.customData = value; return true; }
        return false;
      }
    }) as ClientInfo;
    this.options.onConnect(clientId, clientInfo);
  }

  /**
   * Handle an incoming message from a client
   */
  private handleMessage(clientId: string, data: Buffer): void {
    const state = this.clients.get(clientId);
    if (state) {
      state.lastActivityAt = new Date();
    }

    let message: unknown;
    try {
      message = JSON.parse(data.toString());
    } catch {
      const errorMessage: ServerMessage = {
        type: 'error',
        payload: { code: 'INVALID_MESSAGE', message: 'Invalid JSON message' },
        timestamp: new Date()
      };
      this.sendToClient(clientId, errorMessage);
      this.options.onError(new Error('Invalid JSON message'), clientId);
      return;
    }

    // Handle ping specially
    if (typeof message === 'object' && message !== null && 'type' in message && message.type === 'ping') {
      this.sendToClient(clientId, { type: 'pong', payload: {}, timestamp: new Date() });
      return;
    }

    // Call general message handler
    this.options.onMessage(clientId, message);

    // Route to specific message handler by type
    if (typeof message === 'object' && message !== null && 'type' in message) {
      const messageType = String((message as { type: unknown }).type);
      const handler = this.options.messageHandlers[messageType];
      if (handler) {
        handler(clientId, message);
      }
    }
  }

  /**
   * Handle client disconnection
   */
  private handleDisconnect(clientId: string): void {
    const state = this.clients.get(clientId);
    if (state) {
      const clientInfo = this.createClientInfo(state);
      this.options.onDisconnect(clientId, clientInfo);
    }

    this.clients.delete(clientId);

    // Find and remove from wsToClientId map
    for (const [ws, id] of this.wsToClientId) {
      if (id === clientId) {
        this.wsToClientId.delete(ws);
        break;
      }
    }
  }

  /**
   * Close a specific client connection
   */
  private closeClient(clientId: string, ws: WebSocket): Promise<void> {
    return new Promise((resolve) => {
      ws.on('close', () => resolve());
      ws.close();
      this.clients.delete(clientId);
      this.wsToClientId.delete(ws);
    });
  }

  /**
   * Create a ClientInfo object from internal ClientState
   */
  private createClientInfo(state: ClientState): ClientInfo {
    return {
      clientId: state.clientId,
      playerId: state.playerId,
      playerName: state.playerName,
      connectedAt: state.connectedAt,
      lastActivityAt: state.lastActivityAt,
      customData: state.customData
    };
  }

  /**
   * Start the heartbeat interval to check connection health
   */
  private startHeartbeat(): void {
    if (this.options.heartbeatInterval > 0) {
      this.heartbeatInterval = setInterval(() => {
        if (!this.wss) return;

        for (const [clientId, state] of this.clients) {
          if (!state.isAlive) {
            // Client hasn't responded to ping, terminate connection
            state.ws.terminate();
            this.handleDisconnect(clientId);
            continue;
          }

          state.isAlive = false;
          state.ws.ping();
        }
      }, this.options.heartbeatInterval);
    }
  }

  /**
   * Stop the heartbeat interval
   */
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
}