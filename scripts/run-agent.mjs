/**
 * Run AI Agent Demo (ESM - uses built dist files)
 *
 * Usage: node scripts/run-agent.mjs
 */

import { AgentSession } from '../packages/agent-client/dist/index.mjs';
import { Game, World, Room, Player } from '../packages/core-engine/dist/index.mjs';

// Create a simple test world
function createDemoWorld() {
  const world = new World();

  // Entrance hall
  const entrance = new Room({
    id: 'entrance',
    name: 'Dungeon Entrance',
    description: 'You stand at the entrance of a dark dungeon. Torches flicker on the stone walls. Passages lead north and east.',
  });
  entrance.addExit({ direction: 'north', targetRoomId: 'hall' });
  entrance.addExit({ direction: 'east', targetRoomId: 'armory' });
  entrance.addItem({
    id: 'torch',
    name: 'Torch',
    description: 'A wooden torch, still burning brightly.',
    takeable: true,
  });
  entrance.addNPC({
    id: 'old-man',
    name: 'Old Man',
    description: 'A wizened old man with a long beard.',
    dialogue: ['Welcome, adventurer!', 'Beware the goblin in the great hall.', 'The treasury holds great treasures.'],
  });

  // Great hall
  const hall = new Room({
    id: 'hall',
    name: 'Great Hall',
    description: 'A vast hall with crumbling pillars. Shadows dance in the torchlight. Passages lead south and west.',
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
    description: 'Rusted weapons line the walls. Most are useless now. A dusty shield hangs on the wall.',
  });
  armory.addExit({ direction: 'west', targetRoomId: 'entrance' });
  armory.addItem({
    id: 'sword',
    name: 'Sword',
    description: 'A slightly rusted but still serviceable sword.',
    takeable: true,
    weight: 5,
    value: 10,
  });
  armory.addItem({
    id: 'shield',
    name: 'Shield',
    description: 'A wooden shield with a faded crest.',
    takeable: true,
    weight: 8,
    value: 5,
  });
  armory.addItem({
    id: 'potion',
    name: 'Health Potion',
    description: 'A small vial of red healing potion.',
    takeable: true,
    weight: 1,
    value: 25,
  });

  // Treasury
  const treasury = new Room({
    id: 'treasury',
    name: 'Treasury',
    description: 'Gold coins glitter in the darkness. Most are tarnished with age. You have found the treasure!',
  });
  treasury.addExit({ direction: 'east', targetRoomId: 'hall' });
  treasury.addItem({
    id: 'gold',
    name: 'Gold Coins',
    description: 'A small pouch of gold coins.',
    takeable: true,
    weight: 2,
    value: 100,
  });
  treasury.addItem({
    id: 'ancient-key',
    name: 'Ancient Key',
    description: 'An ornate key made of ancient bronze.',
    takeable: true,
    weight: 1,
    value: 50,
  });

  world.addRoom(entrance);
  world.addRoom(hall);
  world.addRoom(armory);
  world.addRoom(treasury);

  return world;
}

// Create player
function createDemoPlayer() {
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
  console.log('🎯 Goal: Explore the dungeon and find all rooms');
  console.log('⏱️  Max Turns: 20\n');
  console.log('───────────────────────────────────────────────────────────\n');

  let turn = 0;
  let lastAction = '';
  let consecutiveFailures = 0;

  const agent = new AgentSession(game, {
    goals: [{ type: 'explore' }],
    maxTurns: 20,
    actionDelay: 500, // Slow down for readability
    useLLM: true, // Use glm-5:cloud for intelligent decisions
    model: 'glm-5:cloud',
    verbose: false, // We handle our own logging

    onDecision: (decision) => {
      turn++;
      const actionStr = JSON.stringify(decision.action);

      // Track repeated actions
      if (actionStr === lastAction) {
        consecutiveFailures++;
      } else {
        consecutiveFailures = 0;
        lastAction = actionStr;
      }

      console.log(`\n━━━ Turn ${turn} ━━━`);
      console.log(`🧠 Decision: ${decision.reasoning}`);
      console.log(`   Action: ${actionStr}`);
      console.log(`   Method: ${decision.method} (${(decision.confidence * 100).toFixed(0)}% confidence)`);
    },

    onAction: (action, result) => {
      console.log(`\n📍 Result:`);
      console.log(`   Command: "${result.command}"`);

      if (result.success) {
        console.log(`   Status: ✅ Success`);
        consecutiveFailures = 0;
      } else {
        console.log(`   Status: ❌ Failed`);
        consecutiveFailures++;
      }

      // Show game message (truncated for readability)
      const msg = result.message.length > 200
        ? result.message.substring(0, 200) + '...'
        : result.message;
      console.log(`   Message: "${msg}"`);

      if (result.stateChanges.length > 0) {
        console.log(`   Events: ${result.stateChanges.map(s => s.type).join(', ')}`);
      }
    },

    onStuck: () => {
      console.log(`\n⚠️  Agent detected as stuck!`);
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
  console.log(`🔄 Total Turns: ${stats.totalTurns}`);
  console.log(`📍 Rooms Discovered: ${stats.roomsVisited.size}`);
  if (stats.roomsVisited.size > 0) {
    const roomNames = Array.from(stats.roomsVisited);
    console.log(`   Rooms: ${roomNames.join(', ')}`);
  }
  console.log(`📦 Commands: ${stats.totalCommands} total`);
  console.log(`   ✅ Successful: ${stats.successfulCommands}`);
  console.log(`   ❌ Failed: ${stats.failedCommands}`);
  console.log(`📊 Rate: ${stats.commandsPerMinute.toFixed(1)} commands/min`);
  console.log(`🧠 Decision Types: ${stats.llmCalls} LLM, ${stats.ruleBasedDecisions} rule-based`);
  console.log(`👥 NPCs Met: ${stats.npcsEncountered.size}`);
  console.log(`🎁 Items Collected: ${stats.itemsCollected}`);

  // Exploration score
  const totalRooms = 4; // entrance, hall, armory, treasury
  const exploredPercent = Math.round((stats.roomsVisited.size / totalRooms) * 100);
  console.log(`\n🏆 Exploration Score: ${exploredPercent}% (${stats.roomsVisited.size}/${totalRooms} rooms)`);

  console.log('\n═══════════════════════════════════════════════════════════\n');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});