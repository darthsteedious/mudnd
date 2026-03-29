import { Room } from './Room';
import type { Direction } from '@mudnd/shared';

export class World {
  readonly id: string;
  readonly name: string;
  private rooms: Map<string, Room> = new Map();

  constructor(id: string, name: string, rooms: Room[] = []) {
    this.id = id;
    this.name = name;
    rooms.forEach(room => this.addRoom(room));
  }

  addRoom(room: Room): void {
    this.rooms.set(room.id, room);
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  connectRooms(
    fromRoomId: string,
    direction: string,  // Allow custom directions beyond standard Direction
    toRoomId: string,
    bidirectional: boolean = true
  ): void {
    const fromRoom = this.getRoom(fromRoomId);
    const toRoom = this.getRoom(toRoomId);

    if (!fromRoom || !toRoom) {
      throw new Error(`Room not found: ${fromRoomId} or ${toRoomId}`);
    }

    // Cast is safe: Exit.direction accepts Direction, but custom directions
    // (e.g., "portal", "enter") are valid for game flexibility
    fromRoom.addExit({ direction: direction as Direction, targetRoomId: toRoomId });

    if (bidirectional) {
      const oppositeDirection = this.getOppositeDirection(direction);
      toRoom.addExit({ direction: oppositeDirection as Direction, targetRoomId: fromRoomId });
    }
  }

  private getOppositeDirection(direction: string): string {
    const opposites: Record<string, string> = {
      north: 'south',
      south: 'north',
      east: 'west',
      west: 'east',
      up: 'down',
      down: 'up'
    };
    return opposites[direction] ?? direction;
  }
}