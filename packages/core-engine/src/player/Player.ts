import type { Player as PlayerData, Item } from '@mudnd/shared';

export interface PlayerOptions {
  id: string;
  name: string;
  currentRoomId?: string | null;
  inventoryCapacity?: number;
}

export class Player {
  readonly id: string;
  readonly name: string;
  currentRoomId: string | null;
  inventory: {
    items: Item[];
    capacity: number;
  };

  constructor(options: PlayerOptions) {
    this.id = options.id;
    this.name = options.name;
    this.currentRoomId = options.currentRoomId ?? null;
    this.inventory = {
      items: [],
      capacity: options.inventoryCapacity ?? 100
    };
  }

  setCurrentRoom(roomId: string): void {
    this.currentRoomId = roomId;
  }

  /**
   * Adds an item to the player's inventory.
   * Note: Does not enforce capacity. Use canAddItem() to check before adding.
   */
  addItemToInventory(item: Item): void {
    this.inventory.items.push(item);
  }

  removeItemFromInventory(itemId: string): Item | undefined {
    const index = this.inventory.items.findIndex(i => i.id === itemId);
    if (index === -1) return undefined;
    return this.inventory.items.splice(index, 1)[0];
  }

  hasItem(itemId: string): boolean {
    return this.inventory.items.some(i => i.id === itemId);
  }

  getItem(itemId: string): Item | undefined {
    return this.inventory.items.find(i => i.id === itemId);
  }

  canAddItem(item: Item): boolean {
    const currentWeight = this.inventory.items.reduce((sum, i) => sum + (i.weight ?? 0), 0);
    const itemWeight = item.weight ?? 0;
    return currentWeight + itemWeight <= this.inventory.capacity;
  }

  toData(): PlayerData {
    return {
      id: this.id,
      name: this.name,
      currentRoomId: this.currentRoomId ?? '',
      inventory: {
        items: this.inventory.items,
        capacity: this.inventory.capacity,
        weight: this.inventory.items.reduce((sum, i) => sum + (i.weight ?? 0), 0)
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  static fromData(data: PlayerData): Player {
    const player = new Player({
      id: data.id,
      name: data.name,
      currentRoomId: data.currentRoomId || null,
      inventoryCapacity: data.inventory.capacity
    });

    // Restore inventory items
    data.inventory.items.forEach(item => player.addItemToInventory(item));

    return player;
  }
}