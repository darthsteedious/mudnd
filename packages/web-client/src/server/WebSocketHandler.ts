import WebSocket from 'ws';
import { WebSession } from '../session/WebSession';

export interface WebSocketMessage {
  type: 'command' | 'connect' | 'disconnect';
  payload: string;
}

export interface WebSocketResponse {
  type: 'output' | 'welcome' | 'error';
  message: string;
  success: boolean;
}

export class WebSocketHandler {
  private sessions: Map<WebSocket, WebSession> = new Map();

  handleConnection(ws: WebSocket, session: WebSession): void {
    this.sessions.set(ws, session);

    // Send welcome message
    const welcome: WebSocketResponse = {
      type: 'welcome',
      message: session.getWelcomeMessage(),
      success: true
    };
    ws.send(JSON.stringify(welcome));

    // Send initial look
    const lookResult = session.handleCommand('look');
    const lookResponse: WebSocketResponse = {
      type: 'output',
      message: lookResult.message,
      success: lookResult.success
    };
    ws.send(JSON.stringify(lookResponse));

    ws.on('message', (data: Buffer) => {
      this.handleMessage(ws, data.toString());
    });

    ws.on('close', () => {
      this.handleDisconnect(ws);
    });
  }

  private handleMessage(ws: WebSocket, data: string): void {
    const session = this.sessions.get(ws);
    if (!session) return;

    try {
      const message: WebSocketMessage = JSON.parse(data);

      if (message.type === 'command') {
        const result = session.handleCommand(message.payload);
        const response: WebSocketResponse = {
          type: 'output',
          message: result.message,
          success: result.success
        };
        ws.send(JSON.stringify(response));

        if (session.game.state === 'menu' || message.payload === 'quit') {
          ws.close();
        }
      }
    } catch (error) {
      const response: WebSocketResponse = {
        type: 'error',
        message: 'Invalid message format',
        success: false
      };
      ws.send(JSON.stringify(response));
    }
  }

  private handleDisconnect(ws: WebSocket): void {
    const session = this.sessions.get(ws);
    if (session) {
      session.disconnect();
      this.sessions.delete(ws);
    }
  }
}