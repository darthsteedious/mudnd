/**
 * Test scenario helpers for E2E tests.
 * Provides utilities for creating test worlds, players, and games.
 */
import { World } from '@mudnd/core-engine';
import { Room } from '@mudnd/core-engine';
import { Player } from '@mudnd/core-engine';
import { Game } from '@mudnd/core-engine';
import type { Item, NPC } from '@mudnd/shared';

export interface TestWorldConfig {
  id?: string;
  name?: string;
}

export interface TestRoomConfig {
  id: string;
  name: string;
  description: string;
  items?: Item[];
  npcs?: NPC[];
}

/**
 * Creates a simple test world with connected rooms.
 * Returns the world and the rooms for testing.
 */
export function createTestWorld(
  rooms: TestRoomConfig[],
  connections?: Array<{ from: string; direction: string; to: string; bidirectional?: boolean }>
): { world: World; rooms: Map<string, Room> } {
  const roomMap = new Map<string, Room>();

  // Create rooms
  for (const config of rooms) {
    const room = new Room({
      id: config.id,
      name: config.name,
      description: config.description
    });

    // Add items if provided
    if (config.items) {
      for (const item of config.items) {
        room.addItem(item);
      }
    }

    // Add NPCs if provided
    if (config.npcs) {
      for (const npc of config.npcs) {
        room.addNPC(npc);
      }
    }

    roomMap.set(config.id, room);
  }

  // Create world with all rooms
  const world = new World('test-world', 'Test World', Array.from(roomMap.values()));

  // Connect rooms
  if (connections) {
    for (const conn of connections) {
      world.connectRooms(conn.from, conn.direction, conn.to, conn.bidirectional ?? true);
    }
  }

  return { world, rooms: roomMap };
}

/**
 * Creates a simple test player.
 */
export function createTestPlayer(
  id: string = 'player-1',
  name: string = 'Test Player',
  startingRoomId?: string
): Player {
  return new Player({
    id,
    name,
    currentRoomId: startingRoomId
  });
}

/**
 * Creates a test game instance with a simple world.
 * This is the primary helper for E2E game loop testing.
 */
export function createTestGame(options?: {
  playerId?: string;
  playerName?: string;
  startingRoomId?: string;
}): { game: Game; world: World; player: Player } {
  const tavern = new Room({
    id: 'tavern',
    name: 'The Prancing Pony',
    description: 'A cozy tavern with wooden tables and a warm fireplace.'
  });

  const street = new Room({
    id: 'street',
    name: 'Main Street',
    description: 'A cobblestone street running through the village.'
  });

  const cellar = new Room({
    id: 'cellar',
    name: 'Tavern Cellar',
    description: 'A dark cellar beneath the tavern.',
    dark: true
  });

  const world = new World('test-world', 'Test World', [tavern, street, cellar]);

  // Connect rooms: tavern <-> street, tavern <-> cellar
  world.connectRooms('tavern', 'north', 'street');
  world.connectRooms('tavern', 'down', 'cellar');

  const player = new Player({
    id: options?.playerId ?? 'player-1',
    name: options?.playerName ?? 'Test Player',
    currentRoomId: options?.startingRoomId ?? 'tavern'
  });

  const game = new Game(world, player);

  return { game, world, player };
}

/**
 * Creates a more complex test world with multiple areas.
 * Useful for testing extended navigation scenarios.
 */
export function createComplexTestWorld(): {
  world: World;
  rooms: Record<string, Room>;
  player: Player;
  game: Game;
} {
  // Village area
  const tavern = new Room({
    id: 'tavern',
    name: 'The Rusty Sword Inn',
    description: 'A welcoming inn with the smell of roasting meat and ale.'
  });

  const villageSquare = new Room({
    id: 'village-square',
    name: 'Village Square',
    description: 'The central square of the village. A fountain stands in the middle.'
  });

  const blacksmith = new Room({
    id: 'blacksmith',
    name: "Blacksmith's Workshop",
    description: 'A hot workshop filled with the sound of hammering.'
  });

  const generalStore = new Room({
    id: 'store',
    name: 'General Store',
    description: 'Shelves lined with various goods and supplies.'
  });

  // Forest area
  const forestEntrance = new Room({
    id: 'forest-entrance',
    name: 'Forest Path Entrance',
    description: 'A path leading into a dark forest.'
  });

  const forestDeep = new Room({
    id: 'forest-deep',
    name: 'Deep Forest',
    description: 'Ancient trees tower above you, blocking most of the sunlight.'
  });

  // Add items
  tavern.addItem({
    id: 'sword-on-wall',
    name: 'Rusty Sword',
    description: 'An old sword hanging on the wall',
    takeable: false
  });

  villageSquare.addItem({
    id: 'fountain-coin',
    name: 'Gold Coin',
    description: 'A shiny gold coin at the bottom of the fountain',
    takeable: true
  });

  blacksmith.addItem({
    id: 'iron-ingot',
    name: 'Iron Ingot',
    description: 'A heavy bar of iron',
    takeable: true,
    weight: 10
  });

  // Add NPCs
  tavern.addNPC({
    id: 'bartender',
    name: 'Grumpy Bartender',
    description: 'A weathered man cleaning glasses behind the bar',
    dialogue: ['What will it be?', 'We close at midnight.']
  });

  // Create world
  const world = new World('complex-world', 'Complex Test World', [
    tavern,
    villageSquare,
    blacksmith,
    generalStore,
    forestEntrance,
    forestDeep
  ]);

  // Connect rooms
  // Village layout
  world.connectRooms('tavern', 'south', 'village-square');
  world.connectRooms('village-square', 'east', 'blacksmith');
  world.connectRooms('village-square', 'west', 'store');
  world.connectRooms('village-square', 'north', 'forest-entrance');

  // Forest path
  world.connectRooms('forest-entrance', 'north', 'forest-deep');

  const player = new Player({
    id: 'hero-1',
    name: 'Hero',
    currentRoomId: 'tavern'
  });

  const game = new Game(world, player);

  return {
    world,
    rooms: { tavern, villageSquare, blacksmith, generalStore, forestEntrance, forestDeep },
    player,
    game
  };
}

/**
 * Executes a sequence of commands and returns all results.
 * Useful for testing command sequences.
 */
export function executeCommandSequence(
  game: Game,
  commands: string[]
): Array<{ command: string; result: ReturnType<Game['processCommand']> }> {
  return commands.map(command => ({
    command,
    result: game.processCommand(command)
  }));
}