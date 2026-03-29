import type { Room as RoomData, Exit, Item, NPC } from '@mudnd/shared';

export interface RoomOptions {
  id: string;
  name: string;
  description: string;
  dark?: boolean;
  indoors?: boolean;
}

export class Room {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly dark: boolean;
  readonly indoors: boolean;

  readonly exits: Exit[] = [];
  readonly items: Item[] = [];
  readonly npcs: NPC[] = [];

  constructor(options: RoomOptions) {
    this.id = options.id;
    this.name = options.name;
    this.description = options.description;
    this.dark = options.dark ?? false;
    this.indoors = options.indoors ?? true;
  }

  addExit(exit: Exit): void {
    // Remove existing exit in this direction if it exists
    const existingIndex = this.exits.findIndex(e => e.direction === exit.direction);
    if (existingIndex !== -1) {
      this.exits.splice(existingIndex, 1);
    }
    this.exits.push(exit);
  }

  getExit(direction: string): Exit | undefined {
    return this.exits.find(e => e.direction === direction);
  }

  addItem(item: Item): void {
    this.items.push(item);
  }

  removeItem(itemId: string): Item | undefined {
    const index = this.items.findIndex(i => i.id === itemId);
    if (index === -1) return undefined;
    return this.items.splice(index, 1)[0];
  }

  addNPC(npc: NPC): void {
    this.npcs.push(npc);
  }

  removeNPC(npcId: string): NPC | undefined {
    const index = this.npcs.findIndex(n => n.id === npcId);
    if (index === -1) return undefined;
    return this.npcs.splice(index, 1)[0];
  }

  toData(): RoomData {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      dark: this.dark,
      indoors: this.indoors,
      exits: [...this.exits],
      items: [...this.items],
      npcs: [...this.npcs]
    };
  }

  static fromData(data: RoomData): Room {
    const room = new Room({
      id: data.id,
      name: data.name,
      description: data.description,
      dark: data.dark,
      indoors: data.indoors
    });

    data.exits.forEach(e => room.addExit(e));
    data.items.forEach(i => room.addItem(i));
    data.npcs.forEach(n => room.addNPC(n));

    return room;
  }
}