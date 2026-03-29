import { PromptTemplate } from '@mudnd/ai-service';

/**
 * Room Description Prompts for The Forgotten Realm Campaign
 *
 * These prompts provide templates for generating atmospheric room
 * descriptions that match this campaign's dark fantasy tone.
 */

/**
 * Template for Westhaven Valley locations
 */
export const WESTHAVEN_ROOM_TEMPLATE: PromptTemplate = {
  id: 'forgotten-realm-westhaven-room',
  system: `You are a D&D dungeon master describing locations in Westhaven Valley for The Forgotten Realm campaign. This is a troubled but living village - people go about their lives while fear gnaws at them. Describe with warmth where appropriate, but always hint at the underlying tension.`,
  template: `Describe a location in Westhaven Valley.

Location: {{locationName}}
Type: {{locationType}}
Purpose: {{purpose}}

{{#if npcsPresent}}
NPCs present: {{npcsPresent}}
{{/if}}

{{#if itemsPresent}}
Notable items: {{itemsPresent}}
{{/if}}

{{#if timeOfDay}}
Time: {{timeOfDay}}
{{/if}}

{{#if currentMood}}
Current mood: {{currentMood}}
{{/if}}

Create a description (3-5 sentences) that:
- Establishes the location's character and purpose
- Shows how the troubles affect daily life here
- Includes sensory details (sights, sounds, smells)
- Hints at story elements if appropriate
- Gives players something to interact with or investigate`,
  examples: [
    {
      input: {
        locationName: 'The Rusty Tankard Inn',
        locationType: 'inn/tavern',
        purpose: 'gathering place, lodging',
        npcsPresent: 'innkeeper, few villagers',
        timeOfDay: 'evening',
        currentMood: 'subdued, worried',
      },
      output: `The Rusty Tankard welcomes you with warmth that seems to fight against the chill outside. A crackling fireplace throws shadows across worn wooden tables, and the smell of roasting meat mingles with woodsmoke and ale. A few villagers huddle in corners, speaking in hushed tones - their conversations die when you enter. The innkeeper, a tired half-elf woman, offers a tentative smile that doesn't quite reach her eyes. "Room for the night? We don't get many travelers these days."`,
    },
    {
      input: {
        locationName: "Thorin's Smithy",
        locationType: 'workshop',
        purpose: 'blacksmith services',
        npcsPresent: 'Thorin Ironforge',
        timeOfDay: 'day',
        currentMood: 'focused, slightly tense',
      },
      output: `Heat billows from the forge like a living thing, and the ring of Thorin's hammer echoes off the stone walls. Weapons and armor line the walls - well-made, functional, waiting for buyers who might never come. The dwarf himself stands at the anvil, braided beard singed at the edges, muscles bunching as he shapes red-hot metal. He looks up at your entrance, and for a moment, something like hope crosses his weathered features before settling back into his usual gruffness.`,
    },
    {
      input: {
        locationName: 'Village Well',
        locationType: 'landmark',
        purpose: 'central meeting place',
        npcsPresent: 'Elder Thorne, scattered villagers',
        timeOfDay: 'morning',
        currentMood: 'anxious',
      },
      output: `The ancient stone well at the center of Westhaven has stood for generations, its bucket long gone dry. Villagers gather here in twos and threes, speaking in worried whispers and casting nervous glances toward the forest. Elder Thorne stands by the well's edge, his weathered face creased with concern as he answers questions and tries to calm fears. The air feels heavy, weighted with unspoken dread. Something has changed in this valley, and everyone knows it.`,
    },
  ],
};

/**
 * Template for Shadow Forest locations
 */
export const SHADOW_FOREST_TEMPLATE: PromptTemplate = {
  id: 'forgotten-realm-shadow-forest',
  system: `You are a D&D dungeon master describing locations in the Shadow Forest for The Forgotten Realm campaign. This is a corrupted wilderness - the forest itself has been touched by darkness. Make descriptions atmospheric, unsettling, and rich with sensory horror.`,
  template: `Describe a location in the Shadow Forest.

Location: {{locationName}}
Depth: {{depth}}
Corruption level: {{corruptionLevel}}

{{#if hazardsPresent}}
Hazards: {{hazardsPresent}}
{{/if}}

{{#if npcsPresent}}
NPCs present: {{npcsPresent}}
{{/if}}

{{#if playerContext}}
Player context: {{playerContext}}
{{/if}}

Create a description (3-5 sentences) that:
- Establishes the corruption and wrongness of this place
- Uses horror-adjacent sensory details (cold, darkness, whispers)
- Creates atmosphere without being gratuitous
- Suggests danger and mystery
- Gives players environmental cues to react to`,
  examples: [
    {
      input: {
        locationName: 'Forest Edge',
        depth: 'shallow',
        corruptionLevel: 'moderate',
        hazardsPresent: 'shadow movement, cold spots',
        playerContext: 'first entering the forest',
      },
      output: `The trees at the forest's edge are wrong - bark twisted into shapes that almost resemble faces, branches reaching like skeletal fingers. The temperature drops sharply as you pass beneath the canopy, and the light dims to an unnatural twilight even at midday. Shadows move between the trunks, not with the wind, but with purpose. Somewhere deeper in, something whispers your name, though you're certain no one knows you're here.`,
    },
    {
      input: {
        locationName: 'Ancient Shrine',
        depth: 'deep',
        corruptionLevel: 'low (protected)',
        hazardsPresent: 'none currently',
        npcsPresent: 'Thalia Earthsong (druid)',
        playerContext: 'found the druid shrine',
      },
      output: `A circle of standing stones breaks through the corrupted forest, their surfaces covered in worn carvings that pulse with faint light. This is an oasis of preservation - the corruption hasn't penetrated the ancient wards, though you can see it pressing against the barrier like water against glass. An elderly elf stands at the shrine's center, her skin bark-like, leaves woven through silver hair. She turns slowly, her movements ancient. "The forest cries out," she says. "Can you hear it?"`,
    },
    {
      input: {
        locationName: 'Forest Clearing',
        depth: 'moderate',
        corruptionLevel: 'variable',
        hazardsPresent: 'corrupted plants, possible ambush',
        playerContext: 'seeking herbs for quest',
      },
      output: `A rare patch of open sky breaks through the twisted canopy, and for a moment, you can almost believe you're in a normal forest. Wildflowers dot the grass - moonpetals and shadowmoss growing together, an unusual combination. But the light feels wrong here, filtered through something that isn't quite air. The flowers turn slowly, all facing you, their petals drinking in your movement. Something is watching from the tree line, and the silence is absolute.`,
    },
  ],
};

/**
 * Template for Crystal Mountain locations
 */
export const CRYSTAL_CAVES_TEMPLATE: PromptTemplate = {
  id: 'forgotten-realm-crystal-caves',
  system: `You are a D&D dungeon master describing locations in the Crystal Mountains and Caves for The Forgotten Realm campaign. These are ancient, magical places where seals were placed. Mix natural beauty with ancient purpose and hidden danger.`,
  template: `Describe a location in the Crystal Mountains/Caves.

Location: {{locationName}}
Type: {{locationType}}
Depth: {{depth}}

{{#if crystalFeatures}}
Crystal features: {{crystalFeatures}}
{{/if}}

{{#if ancientPurpose}}
Ancient purpose: {{ancientPurpose}}
{{/if}}

{{#if currentDanger}}
Current danger: {{currentDanger}}
{{/if}}

Create a description (3-5 sentences) that:
- Captures the alien beauty of crystal formations
- Hints at ancient purpose and history
- Suggests danger without being obvious
- Uses light and reflection as descriptive elements
- Rewards exploration and observation`,
  examples: [
    {
      input: {
        locationName: 'Crystal Chamber',
        locationType: 'natural cave',
        depth: 'moderate',
        crystalFeatures: 'towering formations, reflective surfaces',
        ancientPurpose: 'path to seal chamber',
      },
      output: `The chamber opens before you like the heart of a geode, walls and ceiling covered in crystalline formations that catch and multiply light until the space glows with a thousand colors. Your reflection multiplies across the surfaces - you, you, you, and something else moving in the corner of your vision. The crystals hum faintly, vibrating with energies you can almost feel in your bones. Somewhere in this beauty lies a path to something far older and far darker.`,
    },
    {
      input: {
        locationName: 'Seal Chamber',
        locationType: 'ancient construction',
        depth: 'deep',
        crystalFeatures: 'crystalline seal in floor',
        ancientPurpose: 'prison seal for Malachar',
        currentDanger: 'seal is failing',
      },
      output: `A vast crystalline seal dominates the chamber floor, carved with symbols that hurt to look at directly. But your eyes are drawn to the cracks - thin fractures spreading across the seal's surface, leaking shadow like blood from a wound. The temperature here is wrong, cold in ways that have nothing to do with the caves. This is what you came for. This is what's failing. And from the darkness between the cracks, something watches you with ancient hunger.`,
    },
    {
      input: {
        locationName: 'Mountain Pass',
        locationType: 'exterior path',
        depth: 'surface',
        crystalFeatures: 'veins of crystal in the rock',
        currentDanger: 'weather, guardians',
      },
      output: `The path winds upward through crystalline veins in the mountainside, the stone glittering with embedded minerals. The air grows thin and cold, each breath burning slightly. You can see Dragon's Peak above, wreathed in clouds that move wrong - not with wind, but with something else. Occasionally, you catch glimpses of movement among the rocks: stone guardians, ancient and patient, watching you climb. They haven't moved to stop you yet.`,
    },
  ],
};

/**
 * Template for Shadow Temple locations
 */
export const SHADOW_TEMPLE_TEMPLATE: PromptTemplate = {
  id: 'forgotten-realm-shadow-temple',
  system: `You are a D&D dungeon master describing locations in the Shadow Temple for The Forgotten Realm campaign. This is a place of corruption, where Malachar's influence is strongest. Make descriptions dark, oppressive, and genuinely unsettling while providing clear navigable elements.`,
  template: `Describe a location in the Shadow Temple.

Location: {{locationName}}
Area: {{area}}
Corruption: {{corruptionLevel}}

{{#if shadowFeatures}}
Shadow features: {{shadowFeatures}}
{{/if}}

{{#if enemiesPresent}}
Enemies: {{enemiesPresent}}
{{/if}}

{{#if storyContext}}
Story context: {{storyContext}}
{{/if}}

Create a description (3-5 sentences) that:
- Establishes overwhelming darkness and corruption
- Uses horror elements appropriately (not gratuitous)
- Maintains clear navigable elements for players
- Hints at the temple's original purpose
- Builds toward the final confrontation`,
  examples: [
    {
      input: {
        locationName: 'Temple Entrance',
        area: 'outer temple',
        corruptionLevel: 'moderate',
        shadowFeatures: 'moving shadows, cold air',
        storyContext: 'first entering the temple',
      },
      output: `The temple's entrance yawns before you, a massive stone doorway carved with warnings in a language half-remembered. The darkness within isn't the absence of light - it's something thicker, something that presses against you as you approach. The carved figures on either side of the door have been defaced, their features worn away by centuries of shadow. Inside, the shadows move with purpose, and the whispers start before you even cross the threshold.`,
    },
    {
      input: {
        locationName: 'Temple Hall',
        area: 'inner temple',
        corruptionLevel: 'high',
        shadowFeatures: 'corrupted statues, whispering walls',
        enemiesPresent: 'shadow lurkers possible',
      },
      output: `A long hall stretches before you, lined with statues that were once guardians of this place. Now they twist and warp in the darkness, their features running like wax, expressions of agony carved where nobility once stood. The floor is cold stone, but you can feel something beneath it - a pulse, like a heartbeat, slow and patient. The walls whisper in languages you almost understand, and the shadows pool around your feet, testing.`,
    },
    {
      input: {
        locationName: 'Inner Sanctum',
        area: 'final chamber',
        corruptionLevel: 'extreme',
        shadowFeatures: 'reality-warping, darkness manifest',
        storyContext: 'final confrontation',
      },
      output: `The inner sanctum is wrong in ways that hurt to perceive. The darkness here isn't empty - it's full, heavy with malevolence that presses against your mind. At the center, a rift tears through reality, a wound in the world where shadow bleeds through. This is where the seal was meant to hold. This is where it failed. Something moves in the darkness, something vast, and it knows you're here. "At last," the whispers say in unison, "they come to complete what was begun."`,
    },
  ],
};

/**
 * Template for Dragon's Peak locations
 */
export const DRAGONS_PEAK_TEMPLATE: PromptTemplate = {
  id: 'forgotten-realm-dragons-peak',
  system: `You are a D&D dungeon master describing locations in Dragon's Peak for The Forgotten Realm campaign. This is the domain of Valdrelth, the ancient guardian. Mix majesty with ancient weariness, beauty with weight of ages.`,
  template: `Describe a location at Dragon's Peak.

Location: {{locationName}}
Type: {{locationType}}
Height: {{height}}

{{#if ancientFeatures}}
Ancient features: {{ancientFeatures}}
{{/if}}

{{#if guardianPresence}}
Guardian presence: {{guardianPresence}}
{{/if}}

{{#if treasurePresent}}
Treasure: {{treasurePresent}}
{{/if}}

Create a description (3-5 sentences) that:
- Captures the majesty and age of the dragon's domain
- Shows the weight of centuries on this place
- Balances wonder with the underlying purpose
- Respects the dragon's role as guardian, not enemy
- Provides environmental details for interaction`,
  examples: [
    {
      input: {
        locationName: 'Ancient Hall',
        locationType: 'carved passage',
        height: 'mid-mountain',
        ancientFeatures: 'statues of forgotten heroes, carved murals',
        guardianPresence: 'stone guardians at entrance',
      },
      output: `The hall has been carved from the mountain itself, its walls lined with statues of heroes long forgotten by history. Each figure stands in silent vigil, their faces worn but still noble, weapons raised against threats that no longer exist. Murals trace a story across the ceiling - heroes standing against shadow, a dragon at their side, a great seal being placed. The air is cold and still, and you feel the weight of ages pressing down. This place was built for a purpose, and that purpose hasn't ended.`,
    },
    {
      input: {
        locationName: "Dragon's Chamber",
        locationType: 'great cavern',
        height: 'peak summit',
        ancientFeatures: 'carved throne, ancient wards',
        guardianPresence: 'Valdrelth the Ancient Dragon',
        treasurePresent: 'vast hoard of gold and artifacts',
      },
      output: `The chamber opens into a cavern so vast its ceiling is lost in shadow, lit only by the glow of scales and the gleam of gold. Treasure covers the floor in drifts - coins, gems, artifacts from ages beyond counting. But your eyes are drawn to the center, where scales like burnished copper gleam, where a form larger than any living thing draws breath. Valdrelth. The ancient dragon's eyes open, gold meeting yours, patient and sad. "So," the voice resonates in your mind, "the little ones have finally come."`,
    },
  ],
};

/**
 * Template for dynamic room descriptions based on game state
 */
export const DYNAMIC_ROOM_TEMPLATE: PromptTemplate = {
  id: 'forgotten-realm-dynamic-room',
  system: `You are a D&D dungeon master adapting room descriptions based on the current game state. Modify descriptions to reflect changes, time progression, player actions, and story progression while maintaining consistency.`,
  template: `Adapt a room description for The Forgotten Realm based on current state.

Base location: {{baseLocation}}
Original description: {{originalDescription}}

{{#if timeChange}}
Time of day change: {{timeChange}}
{{/if}}

{{#if playerActions}}
Recent player actions: {{playerActions}}
{{/if}}

{{#if storyProgress}}
Story progress: {{storyProgress}}
{{/if}}

{{#if npcChanges}}
NPC changes: {{npcChanges}}
{{/if}}

Create an updated description that reflects the changes while maintaining the location's core character.`,
  examples: [
    {
      input: {
        baseLocation: 'Westhaven Town Square',
        originalDescription: 'The square bustles with midday activity...',
        timeChange: 'evening',
        storyProgress: 'Chapter 2 - player has entered Shadow Forest',
      },
      output: `The evening shadows stretch long across the town square, and fewer villagers venture out now. The Rusty Tankard's windows glow with warm light, but the streets are emptier than they should be. Guards patrol in pairs, their faces tight with worry. Word has spread about your venture into the forest, and eyes follow you with a mixture of hope and fear. The village is holding its breath, waiting to see what you'll bring back.`,
    },
    {
      input: {
        baseLocation: 'Shadow Forest Edge',
        originalDescription: 'The trees twist unnaturally...',
        playerActions: 'defeated shadow creatures, rescued Elena',
        storyProgress: 'Chapter 2 - Elena rescued',
      },
      output: `The forest's edge still looms dark and twisted, but something has shifted. Elena, the rescued miller's daughter, clings to your arm as you emerge, her face pale but alive. The shadows retreat slightly, as if testing whether you'll pursue. A path through the corruption seems clearer now - the forest recognizes your strength. Perhaps not all shadows here serve Malachar.`,
    },
  ],
};

/**
 * Export all room prompts
 */
export const roomPrompts = {
  westhaven: WESTHAVEN_ROOM_TEMPLATE,
  shadowForest: SHADOW_FOREST_TEMPLATE,
  crystalCaves: CRYSTAL_CAVES_TEMPLATE,
  shadowTemple: SHADOW_TEMPLE_TEMPLATE,
  dragonsPeak: DRAGONS_PEAK_TEMPLATE,
  dynamic: DYNAMIC_ROOM_TEMPLATE,
};

export default roomPrompts;