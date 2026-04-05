import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { RoomManager } from './RoomManager';
import { ServerMessage, createServerMessage } from './types';

describe('RoomManager', () => {
  let roomManager: RoomManager;
  let mockSend: Mock<(clientId: string, message: ServerMessage) => void>;

  beforeEach(() => {
    roomManager = new RoomManager();
    mockSend = vi.fn<(clientId: string, message: ServerMessage) => void>();
  });

  describe('joinRoom', () => {
    it('should add client to a room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');

      expect(roomManager.getClientsInRoom('room1')).toContain('client1');
      expect(roomManager.getRoomForClient('client1')).toBe('room1');
    });

    it('should add multiple clients to the same room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');

      const clients = roomManager.getClientsInRoom('room1');
      expect(clients).toHaveLength(2);
      expect(clients).toContain('client1');
      expect(clients).toContain('client2');
    });

    it('should move client to new room if already in another room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client1', 'room2', 'Player1');

      expect(roomManager.getRoomForClient('client1')).toBe('room2');
      expect(roomManager.getClientsInRoom('room1')).toHaveLength(0);
      expect(roomManager.getClientsInRoom('room2')).toContain('client1');
    });

    it('should call onPlayerJoined callback when client joins a room with other players', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.setSendFunction(mockSend);

      roomManager.joinRoom('client2', 'room1', 'Player2', true);

      // Should notify client1 about client2 joining
      expect(mockSend).toHaveBeenCalledWith(
        'client1',
        expect.objectContaining({
          type: 'player:joined',
          payload: expect.objectContaining({
            playerId: 'client2',
            playerName: 'Player2',
            roomId: 'room1',
          }),
        })
      );
    });
  });

  describe('leaveRoom', () => {
    it('should remove client from their current room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.leaveRoom('client1');

      expect(roomManager.getRoomForClient('client1')).toBeUndefined();
      expect(roomManager.getClientsInRoom('room1')).toHaveLength(0);
    });

    it('should not throw when client is not in any room', () => {
      expect(() => roomManager.leaveRoom('client1')).not.toThrow();
    });

    it('should call onPlayerLeft callback when client leaves a room with other players', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');
      roomManager.setSendFunction(mockSend);

      roomManager.leaveRoom('client2', 'Player2', true);

      // Should notify client1 about client2 leaving
      expect(mockSend).toHaveBeenCalledWith(
        'client1',
        expect.objectContaining({
          type: 'player:left',
          payload: expect.objectContaining({
            playerId: 'client2',
            playerName: 'Player2',
            roomId: 'room1',
          }),
        })
      );
    });

    it('should not send notification when notifyOthers is false', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');
      roomManager.setSendFunction(mockSend);

      roomManager.leaveRoom('client2', 'Player2', false);

      expect(mockSend).not.toHaveBeenCalled();
    });
  });

  describe('moveRoom', () => {
    it('should move client from one room to another', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.moveRoom('client1', 'room2', 'Player1');

      expect(roomManager.getRoomForClient('client1')).toBe('room2');
      expect(roomManager.getClientsInRoom('room1')).toHaveLength(0);
      expect(roomManager.getClientsInRoom('room2')).toContain('client1');
    });

    it('should send leave notification to old room and join notification to new room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');
      roomManager.joinRoom('client3', 'room2', 'Player3');
      roomManager.setSendFunction(mockSend);

      roomManager.moveRoom('client2', 'room2', 'Player2');

      // Should notify client1 that client2 left room1
      expect(mockSend).toHaveBeenCalledWith(
        'client1',
        expect.objectContaining({
          type: 'player:left',
        })
      );

      // Should notify client3 that client2 joined room2
      expect(mockSend).toHaveBeenCalledWith(
        'client3',
        expect.objectContaining({
          type: 'player:joined',
        })
      );
    });

    it('should handle move when client is not in any room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.setSendFunction(mockSend);

      // Client2 is not in any room yet
      roomManager.moveRoom('client2', 'room1', 'Player2');

      expect(roomManager.getRoomForClient('client2')).toBe('room1');
      expect(roomManager.getClientsInRoom('room1')).toContain('client2');
    });
  });

  describe('broadcastToRoom', () => {
    it('should send message to all clients in a room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');
      roomManager.joinRoom('client3', 'room1', 'Player3');
      roomManager.setSendFunction(mockSend);

      const message = createServerMessage('game:event', { action: 'test' });
      roomManager.broadcastToRoom('room1', message);

      expect(mockSend).toHaveBeenCalledTimes(3);
      expect(mockSend).toHaveBeenCalledWith('client1', message);
      expect(mockSend).toHaveBeenCalledWith('client2', message);
      expect(mockSend).toHaveBeenCalledWith('client3', message);
    });

    it('should exclude specified client from broadcast', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');
      roomManager.joinRoom('client3', 'room1', 'Player3');
      roomManager.setSendFunction(mockSend);

      const message = createServerMessage('game:event', { action: 'test' });
      roomManager.broadcastToRoom('room1', message, 'client2');

      expect(mockSend).toHaveBeenCalledTimes(2);
      expect(mockSend).toHaveBeenCalledWith('client1', message);
      expect(mockSend).toHaveBeenCalledWith('client3', message);
      expect(mockSend).not.toHaveBeenCalledWith('client2', message);
    });

    it('should handle empty room gracefully', () => {
      roomManager.setSendFunction(mockSend);

      const message = createServerMessage('game:event', { action: 'test' });
      roomManager.broadcastToRoom('emptyRoom', message);

      expect(mockSend).not.toHaveBeenCalled();
    });

    it('should handle room that does not exist', () => {
      roomManager.setSendFunction(mockSend);

      const message = createServerMessage('game:event', { action: 'test' });
      roomManager.broadcastToRoom('nonExistentRoom', message);

      expect(mockSend).not.toHaveBeenCalled();
    });
  });

  describe('getClientsInRoom', () => {
    it('should return empty array for room with no clients', () => {
      expect(roomManager.getClientsInRoom('emptyRoom')).toEqual([]);
    });

    it('should return array of client IDs in the room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');

      const clients = roomManager.getClientsInRoom('room1');
      expect(clients).toEqual(expect.arrayContaining(['client1', 'client2']));
      expect(clients).toHaveLength(2);
    });
  });

  describe('getRoomForClient', () => {
    it('should return undefined for client not in any room', () => {
      expect(roomManager.getRoomForClient('unknownClient')).toBeUndefined();
    });

    it('should return room ID for client in a room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');

      expect(roomManager.getRoomForClient('client1')).toBe('room1');
    });
  });

  describe('getClientName', () => {
    it('should return the name for a known client', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');

      expect(roomManager.getClientName('client1')).toBe('Player1');
    });

    it('should return undefined for unknown client', () => {
      expect(roomManager.getClientName('unknownClient')).toBeUndefined();
    });
  });

  describe('getPlayerNamesInRoom', () => {
    it('should return player names for all clients in room', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');

      const names = roomManager.getPlayerNamesInRoom('room1');
      expect(names).toEqual(expect.arrayContaining(['Player1', 'Player2']));
      expect(names).toHaveLength(2);
    });

    it('should return empty array for empty room', () => {
      expect(roomManager.getPlayerNamesInRoom('emptyRoom')).toEqual([]);
    });
  });

  describe('setSendFunction', () => {
    it('should allow setting the send function', () => {
      const sendFn = vi.fn();
      roomManager.setSendFunction(sendFn);

      // The function should be set without error
      expect(() => roomManager.setSendFunction(sendFn)).not.toThrow();
    });
  });

  describe('clear', () => {
    it('should remove all clients from all rooms', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room2', 'Player2');

      roomManager.clear();

      expect(roomManager.getRoomForClient('client1')).toBeUndefined();
      expect(roomManager.getRoomForClient('client2')).toBeUndefined();
      expect(roomManager.getClientsInRoom('room1')).toEqual([]);
      expect(roomManager.getClientsInRoom('room2')).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('should handle client joining same room twice gracefully', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client1', 'room1', 'Player1');

      expect(roomManager.getClientsInRoom('room1')).toHaveLength(1);
      expect(roomManager.getClientsInRoom('room1')).toContain('client1');
    });

    it('should handle client name updates on rejoin', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client1', 'room1', 'UpdatedName');

      expect(roomManager.getClientName('client1')).toBe('UpdatedName');
    });

    it('should handle broadcast with multiple exclusions', () => {
      roomManager.joinRoom('client1', 'room1', 'Player1');
      roomManager.joinRoom('client2', 'room1', 'Player2');
      roomManager.joinRoom('client3', 'room1', 'Player3');
      roomManager.joinRoom('client4', 'room1', 'Player4');
      roomManager.setSendFunction(mockSend);

      const message = createServerMessage('game:event', { action: 'test' });
      // Broadcast excluding multiple clients should work
      roomManager.broadcastToRoom('room1', message, 'client1');

      expect(mockSend).toHaveBeenCalledTimes(3);
      expect(mockSend).not.toHaveBeenCalledWith('client1', message);
    });
  });
});