import { describe, it, expect } from 'vitest';
import { World } from './World';
import { Room } from './Room';

describe('World', () => {
  it('should create a world with rooms', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: 'A cozy tavern' });
    const street = new Room({ id: 'room-2', name: 'Street', description: 'A dusty street' });

    const world = new World('world-1', 'Test World', [tavern, street]);

    expect(world.id).toBe('world-1');
    expect(world.name).toBe('Test World');
    expect(world.getRoom('room-1')).toBe(tavern);
    expect(world.getRoom('room-2')).toBe(street);
  });

  it('should create an empty world', () => {
    const world = new World('world-1', 'Empty World');

    expect(world.id).toBe('world-1');
    expect(world.name).toBe('Empty World');
    expect(world.getAllRooms()).toEqual([]);
  });

  it('should find room by id', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const world = new World('world-1', 'Test World', [tavern]);

    const found = world.getRoom('room-1');
    const notFound = world.getRoom('room-999');

    expect(found).toBe(tavern);
    expect(notFound).toBeUndefined();
  });

  it('should add room after creation', () => {
    const world = new World('world-1', 'Test World', []);
    const room = new Room({ id: 'room-1', name: 'New Room', description: '' });

    world.addRoom(room);

    expect(world.getRoom('room-1')).toBe(room);
  });

  it('should get all rooms', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const street = new Room({ id: 'room-2', name: 'Street', description: '' });
    const world = new World('world-1', 'Test World', [tavern, street]);

    const rooms = world.getAllRooms();

    expect(rooms).toHaveLength(2);
    expect(rooms).toContain(tavern);
    expect(rooms).toContain(street);
  });

  it('should connect rooms bidirectionally by default', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const street = new Room({ id: 'room-2', name: 'Street', description: '' });
    const world = new World('world-1', 'Test World', [tavern, street]);

    world.connectRooms('room-1', 'north', 'room-2');

    expect(tavern.getExit('north')?.targetRoomId).toBe('room-2');
    expect(street.getExit('south')?.targetRoomId).toBe('room-1');
  });

  it('should connect rooms unidirectionally when specified', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const street = new Room({ id: 'room-2', name: 'Street', description: '' });
    const world = new World('world-1', 'Test World', [tavern, street]);

    world.connectRooms('room-1', 'north', 'room-2', false);

    expect(tavern.getExit('north')?.targetRoomId).toBe('room-2');
    expect(street.getExit('south')).toBeUndefined();
  });

  it('should handle all directions for bidirectional connections', () => {
    const room1 = new Room({ id: 'room-1', name: 'Room 1', description: '' });
    const room2 = new Room({ id: 'room-2', name: 'Room 2', description: '' });
    const room3 = new Room({ id: 'room-3', name: 'Room 3', description: '' });
    const room4 = new Room({ id: 'room-4', name: 'Room 4', description: '' });
    const room5 = new Room({ id: 'room-5', name: 'Room 5', description: '' });
    const room6 = new Room({ id: 'room-6', name: 'Room 6', description: '' });
    const world = new World('world-1', 'Test World', [room1, room2, room3, room4, room5, room6]);

    world.connectRooms('room-1', 'north', 'room-2');
    world.connectRooms('room-1', 'east', 'room-3');
    world.connectRooms('room-1', 'south', 'room-4');
    world.connectRooms('room-1', 'west', 'room-5');
    world.connectRooms('room-1', 'up', 'room-6');
    world.connectRooms('room-1', 'down', 'room-2');

    expect(room1.getExit('north')?.targetRoomId).toBe('room-2');
    expect(room2.getExit('south')?.targetRoomId).toBe('room-1');
    expect(room1.getExit('east')?.targetRoomId).toBe('room-3');
    expect(room3.getExit('west')?.targetRoomId).toBe('room-1');
    expect(room1.getExit('south')?.targetRoomId).toBe('room-4');
    expect(room4.getExit('north')?.targetRoomId).toBe('room-1');
    expect(room1.getExit('west')?.targetRoomId).toBe('room-5');
    expect(room5.getExit('east')?.targetRoomId).toBe('room-1');
    expect(room1.getExit('up')?.targetRoomId).toBe('room-6');
    expect(room6.getExit('down')?.targetRoomId).toBe('room-1');
    expect(room1.getExit('down')?.targetRoomId).toBe('room-2');
  });

  it('should throw when connecting non-existent rooms', () => {
    const world = new World('world-1', 'Test World', []);

    expect(() => {
      world.connectRooms('room-1', 'north', 'room-2');
    }).toThrow('Room not found');
  });

  it('should throw when connecting to non-existent target room', () => {
    const tavern = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const world = new World('world-1', 'Test World', [tavern]);

    expect(() => {
      world.connectRooms('room-1', 'north', 'room-999');
    }).toThrow('Room not found');
  });

  it('should handle unknown directions in bidirectional connection', () => {
    const room1 = new Room({ id: 'room-1', name: 'Room 1', description: '' });
    const room2 = new Room({ id: 'room-2', name: 'Room 2', description: '' });
    const world = new World('world-1', 'Test World', [room1, room2]);

    // Using a direction not in the standard opposites map
    world.connectRooms('room-1', 'portal', 'room-2');

    expect(room1.getExit('portal')?.targetRoomId).toBe('room-2');
    // Should use same direction when no opposite exists
    expect(room2.getExit('portal')?.targetRoomId).toBe('room-1');
  });
});