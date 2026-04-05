import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';

/**
 * Connection status for the NetworkClient
 */
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

/**
 * Options for configuring the NetworkClient
 */
export interface ClientOptions {
  /** Maximum number of reconnection attempts (default: 5) */
  reconnectAttempts?: number;
  /** Base delay between reconnection attempts in ms (default: 1000) */
  reconnectDelay?: number;
  /** Request timeout in ms (default: 30000) */
  timeout?: number;
}

/**
 * Default client options
 */
const DEFAULT_OPTIONS: Required<ClientOptions> = {
  reconnectAttempts: 5,
  reconnectDelay: 1000,
  timeout: 30000
};

/**
 * Message from client to server
 */
export interface ClientMessage {
  type: string;
  requestId?: string;
  payload?: unknown;
}

/**
 * Message from server to client
 */
export interface ServerMessage {
  type: string;
  requestId?: string;
  payload?: unknown;
  [key: string]: unknown;
}

/**
 * Handler function for messages
 */
export type MessageHandler = (message: ServerMessage) => void;

/**
 * Pending request tracking
 */
interface PendingRequest {
  resolve: (message: ServerMessage) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * NetworkClient - WebSocket client for multiplayer server connection
 *
 * Features:
 * - WebSocket connection management
 * - Automatic reconnection with exponential backoff
 * - Event-based message handling
 * - Request/response pattern for queries
 */
export class NetworkClient {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private options: Required<ClientOptions>;
  private serverUrl: string | null = null;

  private handlers: Map<string, Set<MessageHandler>> = new Map();
  private pendingRequests: Map<string, PendingRequest> = new Map();

  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Create a new NetworkClient
   * @param options Client configuration options
   */
  constructor(options: ClientOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Get current client options
   */
  getOptions(): Required<ClientOptions> {
    return { ...this.options };
  }

  /**
   * Get current connection status
   */
  getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Check if client is connected
   */
  isConnected(): boolean {
    return this.status === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * Connect to server
   * @param url WebSocket server URL
   */
  async connect(url: string): Promise<void> {
    if (this.isConnected()) {
      return;
    }

    this.serverUrl = url;
    this.status = 'connecting';
    this.clearReconnectTimer();

    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          if (this.ws) {
            this.ws.terminate();
            this.ws = null;
          }
          this.status = 'disconnected';
          reject(new Error('Connection timeout'));
        }
      }, this.options.timeout);

      const cleanup = () => {
        clearTimeout(timeout);
      };

      try {
        this.ws = new WebSocket(url);

        this.ws.on('open', () => {
          if (!settled) {
            settled = true;
            cleanup();
            this.status = 'connected';
            this.reconnectAttempt = 0;
            this.emit('connected', { type: 'connected' });
            resolve();
          }
        });

        this.ws.on('message', (data: Buffer) => {
          this.handleMessage(data);
        });

        this.ws.on('close', () => {
          if (!settled) {
            settled = true;
            cleanup();
            reject(new Error('Connection closed before established'));
          }
          this.handleDisconnect();
        });

        this.ws.on('error', (error: Error) => {
          if (!settled) {
            settled = true;
            cleanup();
            this.status = 'disconnected';
            this.handleError(error);
            reject(new Error(`Connection failed: ${error.message}`));
          }
        });
      } catch (error) {
        if (!settled) {
          settled = true;
          cleanup();
          this.status = 'disconnected';
          reject(error);
        }
      }
    });
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    this.clearReconnectTimer();
    this.status = 'disconnected';

    // Reject all pending requests
    for (const [requestId, pending] of this.pendingRequests) {
      clearTimeout(pending.timer);
      pending.reject(new Error('Disconnected'));
      this.pendingRequests.delete(requestId);
    }

    if (this.ws) {
      this.ws.removeAllListeners();
      if (this.ws.readyState === WebSocket.OPEN) {
        this.ws.close();
      } else {
        this.ws.terminate();
      }
      this.ws = null;
    }

    this.emit('disconnected', { type: 'disconnected' });
  }

  /**
   * Send a message to the server
   * @param message Message to send
   */
  send(message: ClientMessage): void {
    if (!this.isConnected()) {
      throw new Error('Not connected');
    }

    const data = JSON.stringify(message);
    this.ws!.send(data);
  }

  /**
   * Subscribe to a message type
   * @param event Message type to subscribe to
   * @param handler Handler function for the message
   */
  on(event: string, handler: MessageHandler): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);
  }

  /**
   * Unsubscribe from a message type
   * @param event Message type to unsubscribe from
   * @param handler Handler function to remove
   */
  off(event: string, handler: MessageHandler): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  /**
   * Send a request and wait for response
   * @param message Request message
   * @returns Promise that resolves with the server response
   */
  request(message: ClientMessage): Promise<ServerMessage> {
    return new Promise((resolve, reject) => {
      if (!this.isConnected()) {
        reject(new Error('Not connected'));
        return;
      }

      const requestId = message.requestId || uuidv4();
      const requestMessage = { ...message, requestId };

      // Set up timeout
      const timer = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new Error(`Request timeout for ${requestId}`));
      }, this.options.timeout);

      // Track pending request
      this.pendingRequests.set(requestId, { resolve, reject, timer });

      // Send request
      try {
        this.send(requestMessage);
      } catch (error) {
        clearTimeout(timer);
        this.pendingRequests.delete(requestId);
        reject(error);
      }
    });
  }

  /**
   * Handle incoming message
   */
  private handleMessage(data: Buffer): void {
    try {
      const message: ServerMessage = JSON.parse(data.toString());

      // Check if this is a response to a pending request
      if (message.requestId && this.pendingRequests.has(message.requestId)) {
        const pending = this.pendingRequests.get(message.requestId)!;
        clearTimeout(pending.timer);
        this.pendingRequests.delete(message.requestId);
        pending.resolve(message);
        return;
      }

      // Emit to general handlers
      this.emit(message.type, message);
    } catch (error) {
      // Handle malformed JSON
      this.emit('error', {
        type: 'error',
        error: 'Failed to parse message',
        raw: data.toString()
      });
    }
  }

  /**
   * Handle WebSocket disconnect
   */
  private handleDisconnect(): void {
    const wasConnected = this.status === 'connected';
    this.status = 'disconnected';

    // Reject all pending requests
    for (const [requestId, pending] of this.pendingRequests) {
      clearTimeout(pending.timer);
      pending.reject(new Error('Disconnected'));
      this.pendingRequests.delete(requestId);
    }

    if (wasConnected) {
      this.emit('disconnected', { type: 'disconnected' });
      this.attemptReconnect();
    }
  }

  /**
   * Handle WebSocket error
   */
  private handleError(error: Error): void {
    this.emit('error', { type: 'error', message: error.message });
  }

  /**
   * Attempt to reconnect after disconnect
   */
  private attemptReconnect(): void {
    if (this.status !== 'disconnected') {
      return;
    }

    if (this.reconnectAttempt >= this.options.reconnectAttempts) {
      this.status = 'disconnected';
      return;
    }

    this.reconnectAttempt++;
    this.status = 'reconnecting';

    // Calculate delay with exponential backoff
    const delay = this.options.reconnectDelay * Math.pow(2, this.reconnectAttempt - 1);

    this.emit('reconnecting', {
      type: 'reconnecting',
      attempt: this.reconnectAttempt,
      maxAttempts: this.options.reconnectAttempts,
      delay
    });

    this.reconnectTimer = setTimeout(() => {
      if (this.serverUrl) {
        this.connect(this.serverUrl).catch(() => {
          // Reconnection failed, try again
          this.status = 'disconnected';
          this.attemptReconnect();
        });
      }
    }, delay);
  }

  /**
   * Clear any pending reconnect timer
   */
  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /**
   * Emit an event to handlers
   */
  private emit(event: string, message: ServerMessage): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(message);
        } catch (error) {
          // Don't let handler errors propagate
          console.error(`Error in handler for ${event}:`, error);
        }
      }
    }
  }
}

export default NetworkClient;