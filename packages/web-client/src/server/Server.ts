import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { Game, World, Room, Player } from '@mudnd/core-engine';
import { WebSession } from '../session/WebSession';
import { WebSocketHandler } from './WebSocketHandler';
import { join } from 'path';

export interface ServerOptions {
  port?: number;
  host?: string;
}

export class Server {
  private readonly app: express.Application;
  private readonly httpServer: ReturnType<typeof createServer>;
  private readonly wss: WebSocketServer;
  private readonly wsHandler: WebSocketHandler;
  private readonly port: number;
  private readonly host: string;

  constructor(options: ServerOptions = {}) {
    this.port = options.port ?? 6104;
    this.host = options.host ?? 'localhost';

    this.app = express();
    this.httpServer = createServer(this.app);
    this.wss = new WebSocketServer({ server: this.httpServer });
    this.wsHandler = new WebSocketHandler();

    this.setupRoutes();
    this.setupWebSocket();
  }

  private setupRoutes(): void {
    // Serve static files from client directory (dist/client after build)
    const clientPath = join(__dirname, 'client');
    this.app.use(express.static(clientPath));

    // Health check
    this.app.get('/health', (_req, res) => {
      res.json({ status: 'ok' });
    });
  }

  private setupWebSocket(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      // Create a new game and player for each connection
      const game = this.createGame();
      const session = new WebSession(this.generateSessionId(), game);

      this.wsHandler.handleConnection(ws, session);
    });
  }

  private createGame(): Game {
    const tavern = new Room({
      id: 'room-1',
      name: 'The Rusty Sword Tavern',
      description: 'A warm tavern filled with the smell of ale and the sound of laughter. Wooden tables are scattered around, and a crackling fire provides warmth.'
    });

    const street = new Room({
      id: 'room-2',
      name: 'Dusty Street',
      description: 'A dirt road stretches before you, lined with old buildings. The afternoon sun casts long shadows.'
    });

    const world = new World('world-1', 'Test World', [tavern, street]);
    world.connectRooms('room-1', 'north', 'room-2');

    const player = new Player({ id: 'player-1', name: 'Adventurer' });
    player.setCurrentRoom('room-1');

    return new Game(world, player);
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  start(): Promise<void> {
    return new Promise((resolve) => {
      this.httpServer.listen(this.port, this.host, () => {
        console.log(`MUDND server running at http://${this.host}:${this.port}`);
        console.log(`WebSocket available at ws://${this.host}:${this.port}`);
        resolve();
      });
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      this.wss.close(() => {
        this.httpServer.close(() => {
          resolve();
        });
      });
    });
  }
}