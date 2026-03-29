/**
 * E2E Tests for Core Game Loop
 * Tests the integration of all core-engine components working together.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  createTestGame,
  createTestWorld,
  createTestPlayer,
  createComplexTestWorld,
  executeCommandSequence
} from './scenarios/navigation';
import { Game } from '@mudnd/core-engine';
import { World } from '@mudnd/core-engine';
import { Room } from '@mudnd/core-engine';
import { Player } from '@mudnd/core-engine';
import type { Item } from '@mudnd/shared';

describe('E2E: Game Creation', () => {
  it('should create a game with a simple world', () => {
    const { game, world, player } = createTestGame();

    expect(game).toBeInstanceOf(Game);
    expect(game.world).toBe(world);
    expect(game.player).toBe(player);
    expect(game.state).toBe('playing');
  });

  it('should create a game with custom player settings', () => {
    const { game, player } = createTestGame({
      playerId: 'hero-123',
      playerName: 'Aragorn',
      startingRoomId: 'street'
    });

    expect(player.id).toBe('hero-123');
    expect(player.name).toBe('Aragorn');
    expect(player.currentRoomId).toBe('street');
  });

  it('should create a complex world with multiple areas', () => {
    const { world, rooms, player } = createComplexTestWorld();

    expect(world.getAllRooms()).toHaveLength(6);
    expect(rooms.tavern.name).toBe('The Rusty Sword Inn');
    expect(rooms.forestDeep.name).toBe('Deep Forest');
    expect(player.currentRoomId).toBe('tavern');
  });
});

describe('E2E: Command Processing - Look', () => {
  let game: Game;

  beforeEach(() => {
    game = createTestGame().game;
  });

  it('should process "look" command and return room description', () => {
    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('The Prancing Pony');
    expect(result.message).toContain('cozy tavern');
  });

  it('should show exits in look output', () => {
    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Exits:');
    expect(result.message).toContain('north');
    expect(result.message).toContain('down');
  });

  it('should handle look when player has no room', () => {
    const world = new World('test', 'Test', []);
    const player = new Player({ id: 'p1', name: 'Test' });
    const gameWithNoRoom = new Game(world, player);

    const result = gameWithNoRoom.processCommand('look');

    expect(result.success).toBe(false);
    expect(result.message).toContain('nowhere');
  });

  it('should show items in room', () => {
    const { game } = createComplexTestWorld();

    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('You see:');
    expect(result.message).toContain('Rusty Sword');
  });

  it('should show NPCs in room', () => {
    const { game } = createComplexTestWorld();

    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('NPCs:');
    expect(result.message).toContain('Grumpy Bartender');
  });
});

describe('E2E: Command Processing - Move', () => {
  let game: Game;
  let world: World;
  let player: Player;

  beforeEach(() => {
    const setup = createTestGame();
    game = setup.game;
    world = setup.world;
    player = setup.player;
  });

  it('should move player north with "go north" command', () => {
    const result = game.processCommand('go north');

    expect(result.success).toBe(true);
    expect(result.message).toContain('You go north');
    expect(result.message).toContain('Main Street');
    expect(player.currentRoomId).toBe('street');
  });

  it('should move player using direction shortcut "n"', () => {
    const result = game.processCommand('n');

    expect(result.success).toBe(true);
    expect(player.currentRoomId).toBe('street');
  });

  it('should allow returning to previous room', () => {
    // Move north
    game.processCommand('go north');
    expect(player.currentRoomId).toBe('street');

    // Move back south
    const result = game.processCommand('go south');

    expect(result.success).toBe(true);
    expect(player.currentRoomId).toBe('tavern');
  });

  it('should fail when trying invalid direction', () => {
    const result = game.processCommand('go west');

    expect(result.success).toBe(false);
    expect(result.message).toContain("can't go west");
    expect(player.currentRoomId).toBe('tavern');
  });

  it('should track state changes on successful move', () => {
    const result = game.processCommand('go north');

    expect(result.stateChanges).toHaveLength(1);
    expect(result.stateChanges[0].type).toBe('player:moved');
    expect(result.stateChanges[0].payload).toEqual({
      from: 'tavern',
      to: 'street'
    });
  });

  it('should work with full direction names', () => {
    // Test all cardinal directions
    const { game, player } = createComplexTestWorld();

    // From tavern, go south to village square
    game.processCommand('go south');
    expect(player.currentRoomId).toBe('village-square');

    // Go east to blacksmith
    game.processCommand('go east');
    expect(player.currentRoomId).toBe('blacksmith');

    // Go back west
    game.processCommand('go west');
    expect(player.currentRoomId).toBe('village-square');

    // Go west to store
    game.processCommand('go west');
    expect(player.currentRoomId).toBe('store');
  });

  it('should work with down direction', () => {
    const result = game.processCommand('go down');

    expect(result.success).toBe(true);
    expect(player.currentRoomId).toBe('cellar');
    expect(result.message).toContain('Tavern Cellar');
  });
});

describe('E2E: Command Processing - Inventory', () => {
  let game: Game;
  let player: Player;

  beforeEach(() => {
    const setup = createTestGame();
    game = setup.game;
    player = setup.player;
  });

  it('should show empty inventory message', () => {
    const result = game.processCommand('inventory');

    expect(result.success).toBe(true);
    expect(result.message).toContain('empty');
  });

  it('should show inventory shortcut "i"', () => {
    const result = game.processCommand('i');

    expect(result.success).toBe(true);
    expect(result.message).toContain('empty');
  });

  it('should show items in inventory', () => {
    // Add an item to player inventory
    player.addItemToInventory({
      id: 'gold-coin',
      name: 'Gold Coin',
      description: 'A shiny gold coin',
      takeable: true
    });

    const result = game.processCommand('inventory');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Inventory:');
    expect(result.message).toContain('Gold Coin');
    expect(result.message).toContain('shiny gold coin');
  });

  it('should show capacity when inventory has items', () => {
    // Empty inventory doesn't show capacity
    const emptyResult = game.processCommand('inventory');
    expect(emptyResult.success).toBe(true);
    expect(emptyResult.message).toContain('empty');

    // Add an item to see capacity
    player.addItemToInventory({
      id: 'gold-coin',
      name: 'Gold Coin',
      description: 'A shiny gold coin',
      takeable: true
    });

    const result = game.processCommand('inventory');
    expect(result.success).toBe(true);
    expect(result.message).toContain('Capacity:');
  });
});

describe('E2E: Command Processing - Help', () => {
  let game: Game;

  beforeEach(() => {
    game = createTestGame().game;
  });

  it('should show available commands', () => {
    const result = game.processCommand('help');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Available Commands:');
    expect(result.message).toContain('look');
    expect(result.message).toContain('go');
    expect(result.message).toContain('inventory');
    expect(result.message).toContain('help');
    expect(result.message).toContain('quit');
  });

  it('should show help with "?" shortcut', () => {
    const result = game.processCommand('?');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Available Commands:');
  });

  it('should include usage hints', () => {
    const result = game.processCommand('help');

    expect(result.message).toContain('Usage:');
    expect(result.message).toContain('Tip:');
  });
});

describe('E2E: Command Processing - Say', () => {
  let game: Game;

  beforeEach(() => {
    game = createTestGame().game;
  });

  it('should process say command', () => {
    const result = game.processCommand('say Hello world');

    expect(result.success).toBe(true);
    expect(result.message).toContain('says:');
    expect(result.message).toContain('Hello world');
  });

  it('should handle empty say command', () => {
    const result = game.processCommand('say');

    expect(result.success).toBe(false);
    expect(result.message).toContain('say something');
  });
});

describe('E2E: Command Processing - Quit', () => {
  let game: Game;

  beforeEach(() => {
    game = createTestGame().game;
  });

  it('should handle quit command', () => {
    const result = game.processCommand('quit');

    expect(result.success).toBe(true);
    expect(result.message).toBe('Goodbye!');
    expect(game.state).toBe('menu');
  });

  it('should handle quit with "q" shortcut', () => {
    const result = game.processCommand('q');

    expect(result.success).toBe(true);
    expect(game.state).toBe('menu');
  });
});

describe('E2E: Command Processing - Unknown', () => {
  let game: Game;

  beforeEach(() => {
    game = createTestGame().game;
  });

  it('should handle unknown commands gracefully', () => {
    const result = game.processCommand('dance');

    expect(result.success).toBe(false);
    expect(result.message).toContain('Unknown command');
    expect(result.message).toContain('help');
  });

  it('should include raw command in unknown command message', () => {
    const result = game.processCommand('foobar');

    expect(result.message).toContain('foobar');
  });
});

describe('E2E: State Persistence', () => {
  it('should track command history', () => {
    const { game } = createTestGame();

    game.processCommand('look');
    game.processCommand('go north');
    game.processCommand('inventory');
    game.processCommand('help');

    expect(game.commandHistory).toHaveLength(4);
    expect(game.commandHistory[0]).toBe('look');
    expect(game.commandHistory[1]).toBe('go north');
    expect(game.commandHistory[2]).toBe('inventory');
    expect(game.commandHistory[3]).toBe('help');
  });

  it('should persist player location changes', () => {
    const { game, player } = createTestGame();

    // Move player around
    game.processCommand('go north'); // tavern -> street
    expect(player.currentRoomId).toBe('street');

    game.processCommand('go south'); // street -> tavern
    expect(player.currentRoomId).toBe('tavern');

    game.processCommand('go down'); // tavern -> cellar
    expect(player.currentRoomId).toBe('cellar');
  });

  it('should persist player inventory changes', () => {
    const { game, player } = createTestGame();

    // Manually add items for now (take command not implemented yet)
    player.addItemToInventory({
      id: 'item-1',
      name: 'Sword',
      description: 'A sharp blade',
      takeable: true
    });

    const result = game.processCommand('inventory');
    expect(result.message).toContain('Sword');

    // Add another item
    player.addItemToInventory({
      id: 'item-2',
      name: 'Shield',
      description: 'A sturdy shield',
      takeable: true
    });

    const result2 = game.processCommand('inventory');
    expect(result2.message).toContain('Shield');
  });

  it('should maintain game state across commands', () => {
    const { game } = createTestGame();

    expect(game.state).toBe('playing');

    // Pause game
    game.pause();
    expect(game.state).toBe('menu');

    // Resume game
    game.resume();
    expect(game.state).toBe('playing');

    // Quit sets state to menu
    game.processCommand('quit');
    expect(game.state).toBe('menu');

    // Start again
    game.start();
    expect(game.state).toBe('playing');
  });
});

describe('E2E: Complex Scenarios', () => {
  it('should handle a full navigation sequence', () => {
    const { game, player } = createComplexTestWorld();

    // Start at tavern
    expect(player.currentRoomId).toBe('tavern');

    // Look around
    const lookResult = game.processCommand('look');
    expect(lookResult.success).toBe(true);
    expect(lookResult.message).toContain('Rusty Sword Inn');

    // Go to village square
    game.processCommand('s');
    expect(player.currentRoomId).toBe('village-square');

    // Go to blacksmith
    game.processCommand('e');
    expect(player.currentRoomId).toBe('blacksmith');

    // Look at blacksmith
    const blacksmithLook = game.processCommand('look');
    expect(blacksmithLook.message).toContain('Iron Ingot');

    // Go back and explore more
    game.processCommand('w'); // back to village square
    game.processCommand('n'); // to forest entrance

    // Check we're at forest entrance
    const forestLook = game.processCommand('look');
    expect(forestLook.message).toContain('Forest Path Entrance');

    // Go deeper into forest
    game.processCommand('n');
    expect(player.currentRoomId).toBe('forest-deep');
  });

  it('should execute command sequences using helper', () => {
    const { game } = createTestGame();

    const results = executeCommandSequence(game, [
      'look',
      'go north',
      'look',
      'go south',
      'go down',
      'look'
    ]);

    expect(results).toHaveLength(6);
    expect(results[0].result.success).toBe(true); // look
    expect(results[0].result.message).toContain('Prancing Pony');

    expect(results[1].result.success).toBe(true); // go north
    expect(results[1].result.message).toContain('Main Street');

    expect(results[2].result.success).toBe(true); // look at street
    expect(results[2].result.message).toContain('cobblestone');

    expect(results[3].result.success).toBe(true); // go south back to tavern

    expect(results[4].result.success).toBe(true); // go down to cellar
    expect(results[4].result.message).toContain('Cellar');
  });

  it('should handle custom world configuration', () => {
    const rooms = [
      { id: 'start', name: 'Start Room', description: 'The beginning' },
      { id: 'end', name: 'End Room', description: 'The end' }
    ];

    const connections = [
      { from: 'start', direction: 'north', to: 'end' }
    ];

    const { world, rooms: roomMap } = createTestWorld(rooms, connections);
    const player = createTestPlayer('hero', 'Hero', 'start');
    const game = new Game(world, player);

    // Look at start
    const startLook = game.processCommand('look');
    expect(startLook.message).toContain('Start Room');

    // Move to end
    const moveResult = game.processCommand('go north');
    expect(moveResult.success).toBe(true);
    expect(player.currentRoomId).toBe('end');

    // Look at end
    const endLook = game.processCommand('look');
    expect(endLook.message).toContain('End Room');
  });
});

describe('E2E: Room Features', () => {
  it('should handle rooms with items', () => {
    const world = new World('test', 'Test', [
      new Room({
        id: 'treasure-room',
        name: 'Treasure Room',
        description: 'A room filled with treasure'
      })
    ]);

    const room = world.getRoom('treasure-room')!;
    room.addItem({
      id: 'gold-pile',
      name: 'Pile of Gold',
      description: 'A glittering pile of gold coins',
      takeable: true
    });
    room.addItem({
      id: 'magic-sword',
      name: 'Magic Sword',
      description: 'A sword that glows with magic',
      takeable: true
    });

    const player = new Player({ id: 'hero', name: 'Hero', currentRoomId: 'treasure-room' });
    const game = new Game(world, player);

    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('Pile of Gold');
    expect(result.message).toContain('Magic Sword');
    expect(result.message).toContain('You see:');
  });

  it('should handle rooms with NPCs', () => {
    const world = new World('test', 'Test', [
      new Room({
        id: 'throne-room',
        name: 'Throne Room',
        description: 'A grand throne room'
      })
    ]);

    const room = world.getRoom('throne-room')!;
    room.addNPC({
      id: 'king',
      name: 'King Arthur',
      description: 'A regal figure seated on the throne',
      dialogue: ['Welcome, brave adventurer!']
    });

    const player = new Player({ id: 'hero', name: 'Hero', currentRoomId: 'throne-room' });
    const game = new Game(world, player);

    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('King Arthur');
    expect(result.message).toContain('NPCs:');
  });

  it('should handle rooms without exits', () => {
    const world = new World('test', 'Test', [
      new Room({
        id: 'prison-cell',
        name: 'Prison Cell',
        description: 'A small dark cell with no way out'
      })
    ]);

    const player = new Player({ id: 'hero', name: 'Hero', currentRoomId: 'prison-cell' });
    const game = new Game(world, player);

    const result = game.processCommand('look');

    expect(result.success).toBe(true);
    expect(result.message).toContain('no obvious exits');

    // Trying to move should fail
    const moveResult = game.processCommand('go north');
    expect(moveResult.success).toBe(false);
    expect(moveResult.message).toContain("can't go");
  });
});