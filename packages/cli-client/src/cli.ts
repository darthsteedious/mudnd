#!/usr/bin/env node

import { Game, World, Room, Player } from '@mudnd/core-engine';
import { CLISession } from './session/CLISession';

async function main() {
  // Create a simple test world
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

  const game = new Game(world, player);
  const session = new CLISession(game);

  session.start();
}

main().catch(console.error);