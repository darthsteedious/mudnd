/**
 * Run AI Agent on TheForgottenRealm Campaign
 *
 * This script loads the campaign and runs the agent through it.
 *
 * Usage: node scripts/run-campaign-agent.mjs
 */

import { AgentSession } from '../packages/agent-client/dist/index.mjs';
import { Game } from '../packages/core-engine/dist/index.mjs';
import { World, Room } from '../packages/core-engine/dist/index.mjs';
import { Player } from '../packages/core-engine/dist/index.mjs';
import { TheForgottenRealm, forgottenRealmNPCs } from '../packages/campaigns/dist/index.mjs';
// Load world JSON directly to avoid tree-shaking issues
import worldJson from '../packages/campaigns/src/built-in/TheForgottenRealm/world.json' with { type: 'json' };

// Use directly imported JSON
const forgottenRealmWorld = worldJson;

/**
 * Convert NPC array to object keyed by ID
 */
function normalizeNPCs(npcs) {
  if (Array.isArray(npcs)) {
    const obj = {};
    for (const npc of npcs) {
      obj[npc.id] = npc;
    }
    return obj;
  }
  return npcs;
}

/**
 * Convert campaign world to World object
 */
function campaignToWorld(campaign, worldData) {
  const world = new World();

  // Get rooms from world data
  const rooms = worldData.rooms || {};

  // Get NPCs normalized
  const npcs = normalizeNPCs(forgottenRealmNPCs);

  // Create rooms from campaign data
  for (const [roomId, roomData] of Object.entries(rooms)) {
    const room = new Room({
      id: roomData.id,
      name: roomData.name,
      description: roomData.description,
      dark: roomData.dark ?? false,
      indoors: roomData.indoors ?? true,
    });

    // Add exits
    if (roomData.exits) {
      for (const exit of roomData.exits) {
        room.addExit({
          direction: exit.direction,
          targetRoomId: exit.targetRoomId,
          description: exit.description,
          locked: exit.locked,
          keyId: exit.keyId,
        });
      }
    }

    // Add items
    if (roomData.items && roomData.items.length > 0) {
      for (const itemId of roomData.items) {
        room.addItem({
          id: itemId,
          name: formatItemName(itemId),
          description: `A ${itemId.replace(/-/g, ' ')}.`,
          takeable: true,
        });
      }
    }

    // Add NPCs
    if (roomData.npcs && roomData.npcs.length > 0) {
      for (const npcId of roomData.npcs) {
        const npcData = npcs[npcId];
        if (npcData) {
          const dialogueLines = [];
          // Handle dialogueTree structure (from story.json)
          if (npcData.dialogueTree?.greeting) {
            dialogueLines.push(npcData.dialogueTree.greeting);
          }
          if (npcData.dialogueTree?.topics) {
            for (const topic of Object.values(npcData.dialogueTree.topics)) {
              if (topic.response) {
                dialogueLines.push(topic.response);
              }
            }
          }
          // Handle dialogue structure (from old format)
          if (npcData.dialogue?.greeting) {
            dialogueLines.push(npcData.dialogue.greeting);
          }
          if (npcData.dialogue?.nodes) {
            for (const node of npcData.dialogue.nodes) {
              if (node.response) {
                dialogueLines.push(node.response);
              }
            }
          }

          room.addNPC({
            id: npcId,
            name: npcData.name,
            description: npcData.role || `A ${npcData.race || 'person'}.`,
            dialogue: dialogueLines,
            hostile: false,
          });
        } else {
          room.addNPC({
            id: npcId,
            name: formatItemName(npcId),
            description: `A figure stands here.`,
            dialogue: ['Hello, traveler.'],
          });
        }
      }
    }

    world.addRoom(room);
  }

  return world;
}

/**
 * Format item ID to readable name
 */
function formatItemName(id) {
  return id
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Create player for campaign
 */
function createCampaignPlayer(startLocation) {
  return new Player({
    id: 'player-1',
    name: 'Adventurer',
    currentRoomId: startLocation,
    inventoryCapacity: 20,
  });
}

/**
 * Main function
 */
async function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  🐉 AI Player Agent - TheForgottenRealm Campaign');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('📋 Loading campaign: ' + TheForgottenRealm.name);
  console.log('📖 Description: ' + TheForgottenRealm.description);
  console.log('🎯 Main Quest: ' + TheForgottenRealm.mainQuest.name);
  console.log('📚 Chapters: ' + TheForgottenRealm.mainQuest.chapters.length);

  const npcs = normalizeNPCs(forgottenRealmNPCs);
  console.log('👥 NPCs: ' + Object.keys(npcs).length);
  console.log('🗺️  Rooms: ' + Object.keys(forgottenRealmWorld.rooms || {}).length);
  console.log('');

  // Convert campaign to World
  console.log('🗺️  Building world from campaign...');
  const world = campaignToWorld(TheForgottenRealm, forgottenRealmWorld);

  // Get starting location
  const startLocation = TheForgottenRealm.startingLocation ||
                        TheForgottenRealm.worldTemplate?.startLocation ||
                        Object.keys(forgottenRealmWorld.rooms || {})[0];
  console.log('📍 Starting Location: ' + startLocation);

  // Create player
  const player = createCampaignPlayer(startLocation);

  // Create game
  const game = new Game(world, player);

  // Show starting room
  console.log('\n───────────────────────────────────────────────────────────');
  const lookResult = game.processCommand('look');
  console.log(lookResult.message);
  console.log('───────────────────────────────────────────────────────────\n');

  // Show chapter 1 objectives
  const chapter1 = TheForgottenRealm.mainQuest.chapters[0];
  console.log('📜 Chapter 1: ' + chapter1.name);
  console.log('   ' + chapter1.description);
  console.log('');
  console.log('🎯 Objectives:');
  for (const obj of chapter1.objectives) {
    console.log('   □ ' + obj.description);
  }
  console.log('\n═══════════════════════════════════════════════════════════\n');

  // Create agent
  const agent = new AgentSession(game, {
    goals: [
      { type: 'complete-quest', questId: 'main-shadow-rise', priority: 10 },
      { type: 'explore', priority: 5 },
    ],
    maxTurns: 500,  // Longer run to see full exploration
    actionDelay: 50,  // Faster
    useLLM: false,
    verbose: false,

    onDecision: (decision) => {
      console.log(`\n🧠 THINKING:`);
      console.log(`   Action: ${JSON.stringify(decision.action)}`);
      console.log(`   Reason: ${decision.reasoning}`);
    },

    onAction: (action, result) => {
      console.log(`\n📍 RESULT:`);
      console.log(`   Command: "${result.command}"`);
      console.log(`   Status: ${result.success ? '✅ Success' : '❌ Failed'}`);

      const msg = result.message.length > 300
        ? result.message.substring(0, 300) + '...'
        : result.message;
      console.log(`   Message: ${msg}`);

      if (result.stateChanges.length > 0) {
        console.log(`   Events: ${result.stateChanges.map(s => s.type).join(', ')}`);
      }
    },

    onStuck: () => {
      console.log(`\n⚠️  Agent is stuck!`);
    },
  });

  // Run the agent
  console.log('🚀 Starting agent run...');
  console.log('⏱️  Max Turns: 100\n');
  console.log('───────────────────────────────────────────────────────────');

  const startTime = Date.now();
  const stats = await agent.run();
  const duration = (Date.now() - startTime) / 1000;

  // Final report
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('  📊 Final Report');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log(`⏱️  Duration: ${duration.toFixed(1)}s`);
  console.log(`🔄 Total Turns: ${stats.totalTurns}`);
  console.log(`📍 Rooms Visited: ${stats.roomsVisited.size}`);
  if (stats.roomsVisited.size > 0) {
    const roomNames = Array.from(stats.roomsVisited);
    console.log(`   Rooms: ${roomNames.join(', ')}`);
  }
  console.log(`📦 Commands: ${stats.totalCommands} total`);
  console.log(`   ✅ Successful: ${stats.successfulCommands}`);
  console.log(`   ❌ Failed: ${stats.failedCommands}`);
  console.log(`📊 Rate: ${stats.commandsPerMinute.toFixed(1)} commands/min`);
  console.log(`👥 NPCs Met: ${stats.npcsEncountered.size}`);
  console.log(`🎁 Items Collected: ${stats.itemsCollected}`);

  // Calculate exploration percentage
  const totalRooms = Object.keys(forgottenRealmWorld.rooms || {}).length;
  const exploredPercent = totalRooms > 0
    ? Math.round((stats.roomsVisited.size / totalRooms) * 100)
    : 0;
  console.log(`\n🏆 Exploration: ${exploredPercent}% (${stats.roomsVisited.size}/${totalRooms} rooms)`);

  console.log('\n═══════════════════════════════════════════════════════════\n');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});