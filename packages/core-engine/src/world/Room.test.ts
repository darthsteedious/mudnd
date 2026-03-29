import { describe, it, expect } from 'vitest';
import { Room } from './Room';
import type { Exit, Item, NPC } from '@mudnd/shared';

describe('Room', () => {
  it('should create a room with all properties', () => {
    const room = new Room({
      id: 'room-1',
      name: 'The Rusty Sword Tavern',
      description: 'A warm tavern filled with the smell of ale.'
    });

    expect(room.id).toBe('room-1');
    expect(room.name).toBe('The Rusty Sword Tavern');
    expect(room.description).toBe('A warm tavern filled with the smell of ale.');
    expect(room.exits).toEqual([]);
    expect(room.items).toEqual([]);
    expect(room.npcs).toEqual([]);
  });

  it('should create a room with optional properties', () => {
    const room = new Room({
      id: 'room-1',
      name: 'Dark Cave',
      description: 'A pitch black cave.',
      dark: true,
      indoors: false
    });

    expect(room.dark).toBe(true);
    expect(room.indoors).toBe(false);
  });

  it('should have default values for optional properties', () => {
    const room = new Room({
      id: 'room-1',
      name: 'Tavern',
      description: 'A cozy tavern.'
    });

    expect(room.dark).toBe(false);
    expect(room.indoors).toBe(true);
  });

  it('should add an exit', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const exit: Exit = { direction: 'north', targetRoomId: 'room-2' };

    room.addExit(exit);

    expect(room.exits).toHaveLength(1);
    expect(room.exits[0]).toEqual(exit);
  });

  it('should add an item', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const item: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };

    room.addItem(item);

    expect(room.items).toHaveLength(1);
    expect(room.items[0]).toEqual(item);
  });

  it('should remove an item', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const item: Item = { id: 'item-1', name: 'Sword', description: 'A sharp blade', takeable: true };
    room.addItem(item);

    const removed = room.removeItem('item-1');

    expect(removed).toEqual(item);
    expect(room.items).toHaveLength(0);
  });

  it('should return undefined when removing non-existent item', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });

    const removed = room.removeItem('non-existent');

    expect(removed).toBeUndefined();
  });

  it('should find exit by direction', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    room.addExit({ direction: 'north', targetRoomId: 'room-2' });
    room.addExit({ direction: 'east', targetRoomId: 'room-3' });

    const exit = room.getExit('north');

    expect(exit?.targetRoomId).toBe('room-2');
  });

  it('should return undefined for non-existent exit direction', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });

    const exit = room.getExit('north');

    expect(exit).toBeUndefined();
  });

  it('should replace existing exit in same direction', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    room.addExit({ direction: 'north', targetRoomId: 'room-2', description: 'First exit' });
    room.addExit({ direction: 'north', targetRoomId: 'room-3', description: 'Second exit' });

    expect(room.exits).toHaveLength(1);
    expect(room.getExit('north')?.targetRoomId).toBe('room-3');
    expect(room.getExit('north')?.description).toBe('Second exit');
  });

  it('should add an NPC', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const npc: NPC = { id: 'npc-1', name: 'Bartender', description: 'A friendly bartender' };

    room.addNPC(npc);

    expect(room.npcs).toHaveLength(1);
    expect(room.npcs[0]).toEqual(npc);
  });

  it('should remove an NPC', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });
    const npc: NPC = { id: 'npc-1', name: 'Bartender', description: 'A friendly bartender' };
    room.addNPC(npc);

    const removed = room.removeNPC('npc-1');

    expect(removed).toEqual(npc);
    expect(room.npcs).toHaveLength(0);
  });

  it('should return undefined when removing non-existent NPC', () => {
    const room = new Room({ id: 'room-1', name: 'Tavern', description: '' });

    const removed = room.removeNPC('non-existent');

    expect(removed).toBeUndefined();
  });

  it('should convert room to data object', () => {
    const room = new Room({
      id: 'room-1',
      name: 'Tavern',
      description: 'A cozy tavern.',
      dark: false,
      indoors: true
    });
    room.addExit({ direction: 'north', targetRoomId: 'room-2' });
    room.addItem({ id: 'item-1', name: 'Sword', description: 'A blade', takeable: true });
    room.addNPC({ id: 'npc-1', name: 'Bartender', description: 'Friendly' });

    const data = room.toData();

    expect(data).toEqual({
      id: 'room-1',
      name: 'Tavern',
      description: 'A cozy tavern.',
      dark: false,
      indoors: true,
      exits: [{ direction: 'north', targetRoomId: 'room-2' }],
      items: [{ id: 'item-1', name: 'Sword', description: 'A blade', takeable: true }],
      npcs: [{ id: 'npc-1', name: 'Bartender', description: 'Friendly' }]
    });
  });

  it('should create room from data object', () => {
    const data = {
      id: 'room-1',
      name: 'Tavern',
      description: 'A cozy tavern.',
      dark: true,
      indoors: false,
      exits: [{ direction: 'north', targetRoomId: 'room-2' }],
      items: [{ id: 'item-1', name: 'Sword', description: 'A blade', takeable: true }],
      npcs: [{ id: 'npc-1', name: 'Bartender', description: 'Friendly' }]
    };

    const room = Room.fromData(data);

    expect(room.id).toBe('room-1');
    expect(room.name).toBe('Tavern');
    expect(room.description).toBe('A cozy tavern.');
    expect(room.dark).toBe(true);
    expect(room.indoors).toBe(false);
    expect(room.exits).toHaveLength(1);
    expect(room.items).toHaveLength(1);
    expect(room.npcs).toHaveLength(1);
  });
});