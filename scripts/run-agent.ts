/**
 * Run AI Agent Demo
 *
 * Watch the AI player agent explore and interact with the game.
 *
 * Usage: npx tsx scripts/run-agent.ts
 */

import { AgentSession } from '@mudnd/agent-client';
import { Game } from '@mudnd/core-engine';
import { World, Room } from '@mudnd/core-engine';
import { Player } from '@mudnd/core-engine';
import type { AgentStats } from '@mudnd/agent-client';

// Create a simple test world
function createDemoWorld(): World {
  const world = new World();

  // Entrance hall
  const entrance = new Room({
    id: 'entrance',
    name: 'Dungeon Entrance',
    description: 'You stand at the entrance of a dark dungeon. Torches flicker on the stone walls.',
  });
  entrance.addExit({ direction: 'north', targetRoomId: 'hall' });
  entrance.addExit({ direction: 'east', targetRoomId: 'armory' });
  entrance.addItem({
    id: 'torch',
    name: 'Torch',
    description: 'A wooden torch, still burning.',
    takeable: true,
  });

  // Great hall
  const hall = new Room({
    id: 'hall',
    name: 'Great Hall',
    description: 'A vast hall with crumbling pillars. Shadows dance in the torchlight.',
  });
  hall.addExit({ direction: 'south', targetRoomId: 'entrance' });
  hall.addExit({ direction: 'west', targetRoomId: 'treasury' });
  hall.addNPC({
    id: 'goblin-guard',
    name: 'Goblin Guard',
    description: 'A mean-looking goblin with a rusty sword.',
    hostile: true,
  });

  // Armory
  const armory = new Room({
    id: 'armory',
    name: 'Old Armory',
    description: 'Rusted weapons line the walls. Most are useless now.',
  });
  armory.addExit({ direction: 'west', targetRoomId: 'entrance' });
  armory.addItem({
    id: 'sword',
    name: 'Sword',
    description: 'A slightly rusted but still serviceable sword.',
    takeable: true,
  });
  armory.addItem({
    id: 'shield',
    name: 'Shield',
    description: 'A wooden shield with a faded crest.',
    takeable: true,
  });

  // Treasury
  const treasury = new Room({
    id: 'treasury',
    name: 'Treasury',
    description: 'Gold coins glitter in the darkness. Most are tarnished with age.',
  });
  treasury.addExit({ direction: 'east', targetRoomId: 'hall' });
  treasury.addItem({
    id: 'gold',
    name: 'Gold Coins',
    description: 'A small pouch of gold coins.',
    takeable: true,
  });

  world.addRoom(entrance);
  world.addRoom(hall);
  world.addRoom(armory);
  world.addRoom(treasury);

  return world;
}

// Create player
function createDemoPlayer(): Player {
  return new Player({
    id: 'agent-1',
    name: 'AI Explorer',
    currentRoomId: 'entrance',
    inventoryCapacity: 10,
  });
}

// Main
async function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  🤖 AI Player Agent Demo');
  console.log('═══════════════════════════════════════════════════════════\n');

  const world = createDemoWorld();
  const player = createDemoPlayer();
  const game = new Game(world, player);

  console.log('📍 Starting Location: Dungeon Entrance');
  console.log('🎯 Goal: Explore the dungeon');
  console.log('⏱️  Max Turns: 50\n');
  console.log('───────────────────────────────────────────────────────────\n');

  const agent = new AgentSession(game, {
    goals: [{ type: 'explore' }],
    maxTurns: 50,
    actionDelay: 300, // Slow down for readability
    useLLM: false, // Use rules for speed (set true for LLM decisions)
    verbose: true,

    onDecision: (decision) => {
      console.log(`\n🤔 THINKING:`);
      console.log(`   Action: ${JSON.stringify(decision.action)}`);
      console.log(`   Reason: ${decision.reasoning}`);
      console.log(`   Method: ${decision.method}`);
    },

    onAction: (action, result) => {
      console.log(`\n🎬 ACTION:`);
      console.log(`   Command: ${result.command}`);
      console.log(`   Success: ${result.success ? '✅' : '❌'}`);

      // Show game message (truncated for readability)
      const msg = result.message.length > 200
        ? result.message.substring(0, 200) + '...'
        : result.message;
      console.log(`   Result: ${msg}`);

      if (result.stateChanges.length > 0) {
        console.log(`   Changes: ${result.stateChanges.map(s => s.type).join(', ')}`);
      }
    },

    onStuck: () => {
      console.log(`\n⚠️  STUCK: Agent needs help!`);
    },
  });

  // Run the agent
  const startTime = Date.now();
  const stats = await agent.run();
  const duration = (Date.now() - startTime) / 1000;

  // Final report
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('  📊 Final Report');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log(`⏱️  Duration: ${duration.toFixed(1)}s`);
  console.log(`🔄 Turns: ${stats.totalTurns}`);
  console.log(`📍 Rooms Visited: ${stats.roomsVisited.size}`);
  console.log(`   ${Array.from(stats.roomsVisited).join(', ')}`);
  console.log(`📦 Commands: ${stats.totalCommands} (${stats.successfulCommands} success)`);
  console.log(`📊 Rate: ${stats.commandsPerMinute.toFixed(1)} commands/min`);
  console.log(`🧠 Decisions: ${stats.llmCalls} LLM, ${stats.ruleBasedDecisions} rule-based`);
  console.log(`👥 NPCs Met: ${stats.npcsEncountered.size}`);
  console.log(`🎁 Items Collected: ${stats.itemsCollected}`);
  console.log(`⚔️  Combat Encounters: ${stats.combatEncounters}`);

  console.log('\n═══════════════════════════════════════════════════════════\n');
}

main().catch(console.error);