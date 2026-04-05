import { describe, it, expect } from 'vitest';
import {
  createMessage,
  createAck,
  serializeMessage,
  deserializeMessage,
  PROTOCOL_VERSION,
  type NetworkMessage,
  type SessionMetadata,
  type ClientMessage,
  type ServerMessage,
  type RoomBroadcast,
  type SyncEvent,
  type ClientCapabilities,
  type ServerCapabilities
} from './NetworkTypes';

describe('NetworkTypes', () => {
  describe('Session Types', () => {
    it('should define SessionMetadata correctly', () => {
      const metadata: SessionMetadata = {
        sessionId: 'session-123',
        playerId: 'player-456',
        playerName: 'TestPlayer',
        currentRoomId: 'room-789',
        connectedAt: new Date(),
        lastActivityAt: new Date(),
        status: 'connected'
      };
      expect(metadata.sessionId).toBe('session-123');
      expect(metadata.status).toBe('connected');
    });
  });

  describe('createMessage', () => {
    it('should create a network message with generated id', () => {
      const message = createMessage('command', { raw: 'look', command: 'look', args: [] });
      expect(message.type).toBe('command');
      expect(message.payload.raw).toBe('look');
      expect(message.id).toBeDefined();
      expect(message.timestamp).toBeInstanceOf(Date);
    });

    it('should create a network message with session id', () => {
      const message = createMessage('command', { raw: 'go north', command: 'go', args: ['north'] }, 'session-123');
      expect(message.sessionId).toBe('session-123');
    });

    it('should create messages with different types', () => {
      const connectMsg = createMessage('connect', { playerName: 'Hero' });
      expect(connectMsg.type).toBe('connect');

      const syncMsg = createMessage('state:sync', { lastSyncTimestamp: new Date() });
      expect(syncMsg.type).toBe('state:sync');
    });
  });

  describe('createAck', () => {
    it('should create a successful acknowledgment', () => {
      const ack = createAck('msg-123', true);
      expect(ack.messageId).toBe('msg-123');
      expect(ack.success).toBe(true);
      expect(ack.error).toBeUndefined();
      expect(ack.timestamp).toBeInstanceOf(Date);
    });

    it('should create a failed acknowledgment with error', () => {
      const ack = createAck('msg-456', false, 'Invalid command');
      expect(ack.success).toBe(false);
      expect(ack.error).toBe('Invalid command');
    });
  });

  describe('serializeMessage and deserializeMessage', () => {
    it('should serialize and deserialize a message correctly', () => {
      const original = createMessage('command', { raw: 'look', command: 'look', args: [] });
      const serialized = serializeMessage(original);
      const deserialized = deserializeMessage<NetworkMessage>(serialized);

      expect(deserialized.id).toBe(original.id);
      expect(deserialized.type).toBe(original.type);
      expect(deserialized.payload).toEqual(original.payload);
      expect(deserialized.timestamp).toBeInstanceOf(Date);
    });

    it('should handle complex payloads', () => {
      const payload = {
        player: { id: 'p1', name: 'Hero', currentRoomId: 'room-1', inventory: { items: [], capacity: 10, weight: 0 }, createdAt: new Date(), updatedAt: new Date() },
        currentRoom: { id: 'room-1', name: 'Tavern', description: 'A cozy tavern', exits: [], items: [], npcs: [] },
        nearbyPlayers: [],
        gameState: 'playing' as const,
        syncTimestamp: new Date()
      };
      const original = createMessage('state:sync', payload);
      const serialized = serializeMessage(original);
      const deserialized = deserializeMessage<NetworkMessage>(serialized);

      expect(deserialized.payload.player.name).toBe('Hero');
      expect(deserialized.payload.currentRoom.name).toBe('Tavern');
    });
  });

  describe('Protocol Types', () => {
    it('should have correct protocol version', () => {
      expect(PROTOCOL_VERSION).toBe('1.0.0');
    });

    it('should define ClientCapabilities correctly', () => {
      const capabilities: ClientCapabilities = {
        protocolVersion: '1.0.0',
        supportsCompression: true,
        supportsBinary: false,
        features: ['room-broadcast', 'combat-sync']
      };
      expect(capabilities.protocolVersion).toBe('1.0.0');
      expect(capabilities.features).toContain('room-broadcast');
    });

    it('should define ServerCapabilities correctly', () => {
      const capabilities: ServerCapabilities = {
        protocolVersion: '1.0.0',
        serverVersion: '0.1.0',
        maxMessageSize: 65536,
        supportedFeatures: ['room-broadcast', 'combat-sync'],
        heartbeatInterval: 30000
      };
      expect(capabilities.maxMessageSize).toBe(65536);
      expect(capabilities.heartbeatInterval).toBe(30000);
    });
  });

  describe('Client Message Types', () => {
    it('should define ConnectMessage correctly', () => {
      const msg: ClientMessage = {
        type: 'connect',
        payload: { playerName: 'Hero', characterId: 'char-1' }
      };
      expect(msg.type).toBe('connect');
      expect(msg.payload.playerName).toBe('Hero');
    });

    it('should define CommandMessage correctly', () => {
      const msg: ClientMessage = {
        type: 'command',
        payload: { raw: 'go north', command: 'go', args: ['north'] }
      };
      expect(msg.type).toBe('command');
      expect(msg.payload.args).toEqual(['north']);
    });

    it('should define DisconnectMessage correctly', () => {
      const msg: ClientMessage = {
        type: 'disconnect',
        payload: { reason: 'Player quit' }
      };
      expect(msg.type).toBe('disconnect');
    });

    it('should define SyncRequestMessage correctly', () => {
      const msg: ClientMessage = {
        type: 'state:sync',
        payload: { lastSyncTimestamp: new Date() }
      };
      expect(msg.type).toBe('state:sync');
    });
  });

  describe('Server Message Types', () => {
    it('should define WelcomeMessage correctly', () => {
      const msg: ServerMessage = {
        type: 'connect',
        payload: {
          sessionId: 'session-1',
          player: {
            id: 'player-1',
            name: 'Hero',
            currentRoomId: 'room-1',
            inventory: { items: [], capacity: 10, weight: 0 },
            createdAt: new Date(),
            updatedAt: new Date()
          },
          welcomeMessage: 'Welcome to the realm!',
          serverTime: new Date()
        }
      };
      expect(msg.type).toBe('connect');
      expect(msg.payload.welcomeMessage).toBe('Welcome to the realm!');
    });

    it('should define ErrorMessage correctly', () => {
      const msg: ServerMessage = {
        type: 'error',
        payload: {
          code: 'INVALID_MESSAGE',
          message: 'Message format is invalid',
          details: { field: 'type' }
        }
      };
      expect(msg.type).toBe('error');
      expect(msg.payload.code).toBe('INVALID_MESSAGE');
    });
  });

  describe('Room Broadcast Types', () => {
    it('should define RoomEnterBroadcast correctly', () => {
      const broadcast: RoomBroadcast = {
        type: 'room:enter',
        payload: {
          playerId: 'player-1',
          playerName: 'Hero',
          roomId: 'room-1',
          description: 'A hero enters the room.'
        }
      };
      expect(broadcast.type).toBe('room:enter');
      expect(broadcast.payload.playerName).toBe('Hero');
    });

    it('should define RoomMessageBroadcast correctly', () => {
      const broadcast: RoomBroadcast = {
        type: 'room:message',
        payload: {
          playerId: 'player-1',
          playerName: 'Hero',
          roomId: 'room-1',
          message: 'Hello everyone!',
          messageType: 'say'
        }
      };
      expect(broadcast.type).toBe('room:message');
      expect(broadcast.payload.messageType).toBe('say');
    });
  });

  describe('Sync Event Types', () => {
    it('should define PlayerJoinEvent correctly', () => {
      const event: SyncEvent = {
        type: 'player:join',
        payload: {
          player: {
            id: 'player-1',
            name: 'Hero',
            currentRoomId: 'room-1',
            inventory: { items: [], capacity: 10, weight: 0 },
            createdAt: new Date(),
            updatedAt: new Date()
          },
          roomId: 'room-1'
        }
      };
      expect(event.type).toBe('player:join');
    });

    it('should define CombatStartEvent correctly', () => {
      const event: SyncEvent = {
        type: 'combat:start',
        payload: {
          combatId: 'combat-1',
          participants: ['player-1', 'player-2'],
          roomId: 'room-1',
          initiativeOrder: [
            { playerId: 'player-1', roll: 18 },
            { playerId: 'player-2', roll: 15 }
          ]
        }
      };
      expect(event.type).toBe('combat:start');
      expect(event.payload.initiativeOrder[0].roll).toBe(18);
    });

    it('should define CombatTurnEvent correctly', () => {
      const event: SyncEvent = {
        type: 'combat:turn',
        payload: {
          combatId: 'combat-1',
          currentTurn: 'player-1',
          round: 2,
          actionsRemaining: 1
        }
      };
      expect(event.type).toBe('combat:turn');
      expect(event.payload.round).toBe(2);
    });

    it('should define CombatEndEvent correctly', () => {
      const event: SyncEvent = {
        type: 'combat:end',
        payload: {
          combatId: 'combat-1',
          winners: ['player-1'],
          losers: ['player-2'],
          roomId: 'room-1'
        }
      };
      expect(event.type).toBe('combat:end');
      expect(event.payload.winners).toContain('player-1');
    });
  });
});