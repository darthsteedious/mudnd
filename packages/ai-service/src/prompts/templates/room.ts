import { PromptTemplate } from '../../client/PromptBuilder';

/**
 * Template for generating room descriptions
 */
export const ROOM_DESCRIPTION_TEMPLATE: PromptTemplate = {
  id: 'room-description',
  system: `You are a D&D dungeon master creating immersive room descriptions for a text adventure game. Keep descriptions vivid but concise (2-4 sentences). Focus on sensory details - what players see, hear, smell, and feel. Use evocative language that brings the environment to life without being overly verbose.`,
  template: `Create a description for a {{type}} room called "{{name}}".

Atmosphere: {{atmosphere}}
Time of day: {{time}}

{{#if items}}
Items visible: {{items}}
{{/if}}

{{#if exits}}
Exits: {{exits}}
{{/if}}

{{#if npcs}}
NPCs present: {{npcs}}
{{/if}}

{{#if hazards}}
Hazards: {{hazards}}
{{/if}}

Describe what the player sees, hears, and smells. Make it feel alive and immersive.`,
  examples: [
    {
      input: {
        type: 'tavern',
        name: 'The Rusty Tankard',
        atmosphere: 'warm and lively',
        time: 'evening',
        items: 'wooden tables, crackling fireplace, old paintings',
        exits: 'north to street, east to kitchen',
        npcs: 'bartender, few patrons',
      },
      output: `The Rusty Tankard welcomes you with the warmth of a crackling fireplace and the rich scent of spiced ale. Weathered wooden tables scatter across the worn floorboards, each bearing the carved initials of countless travelers. An old bartender polishes glasses behind the counter while a few patrons nurse their drinks in quiet conversation. Faded paintings of legendary heroes watch over the scene from smoke-stained walls.`,
    },
    {
      input: {
        type: 'dungeon',
        name: 'The Forgotten Crypt',
        atmosphere: 'cold and ominous',
        time: 'timeless',
        items: 'ancient coffins, scattered bones, rusted weapons',
        exits: 'south to entrance, down to lower crypts',
        hazards: 'unstable floor, trap triggers',
      },
      output: `Ancient stone walls press in around you, their surfaces slick with moisture and carved with faded prayers to forgotten gods. Dusty coffins line the chamber, their lids cracked and askew, revealing glimpses of yellowed bone within. The air tastes of decay and forgotten centuries, and somewhere in the darkness below, you hear the faint echo of dripping water.`,
    },
    {
      input: {
        type: 'forest clearing',
        name: 'Moonlit Glade',
        atmosphere: 'peaceful and mystical',
        time: 'night',
        items: 'glowing mushrooms, ancient stone circle',
        exits: 'north to forest path, east to stream',
      },
      output: `Soft moonlight filters through the canopy, illuminating a perfect circle of ancient standing stones at the clearing's heart. Bioluminescent mushrooms dot the ground with ethereal blue light, casting dancing shadows across the grass. The air feels charged with old magic, and the distant sound of running water adds to the glade's serene beauty.`,
    },
  ],
};

/**
 * Template for generating room exit descriptions
 */
export const ROOM_EXIT_TEMPLATE: PromptTemplate = {
  id: 'room-exit',
  system: `You are a D&D dungeon master describing passages and exits between rooms. Create brief but evocative descriptions of what lies beyond each exit, giving players just enough information to make interesting choices. Focus on what can be seen, heard, or sensed from the current room.`,
  template: `Describe the exit leading {{direction}} from the current room.

Current room: {{currentRoom}}
Next room type: {{nextRoomType}}
Next room name: {{nextRoomName}}

{{#if hint}}
Hint: {{hint}}
{{/if}}

What does the player notice about this exit? (1-2 sentences)`,
  examples: [
    {
      input: {
        direction: 'north',
        currentRoom: 'The Rusty Tankard tavern',
        nextRoomType: 'street',
        nextRoomName: 'Cobblestone Street',
        hint: 'busy street outside',
      },
      output: `A heavy oak door leads north to the bustling street outside. You can hear merchants hawking their wares and the clatter of cart wheels on cobblestones.`,
    },
    {
      input: {
        direction: 'down',
        currentRoom: 'The Forgotten Crypt entrance',
        nextRoomType: 'dungeon',
        nextRoomName: 'Lower Catacombs',
        hint: 'darkness below',
      },
      output: `A narrow spiral staircase descends into impenetrable darkness. Cold air rises from below, carrying the faint scent of sulfur.`,
    },
  ],
};

/**
 * Template for generating room atmosphere details
 */
export const ROOM_ATMOSPHERE_TEMPLATE: PromptTemplate = {
  id: 'room-atmosphere',
  system: `You are a D&D dungeon master generating atmospheric details for rooms. Create sensory descriptions of the ambient conditions - sounds, smells, temperature, lighting, and mood. These details should enhance immersion without overshadowing the main room description.`,
  template: `Generate atmospheric details for a {{type}} room.

Setting: {{setting}}
Mood: {{mood}}
Lighting: {{lighting}}

{{#if weather}}
Weather influence: {{weather}}
{{/if}}

Describe the ambient atmosphere focusing on:
- Background sounds
- Distinctive smells
- Temperature and air quality
- Lighting quality

Keep it to 2-3 sentences.`,
  examples: [
    {
      input: {
        type: 'cave',
        setting: 'underground cavern',
        mood: 'mysterious',
        lighting: 'dim bioluminescence',
      },
      output: `The cave hums with the faint sound of underground streams echoing through unseen chambers. Mineral-rich air tastes of copper and ancient stone, while pale blue lichen casts dancing shadows on the walls. The temperature is surprisingly mild, though occasional cold drafts whisper from the deeper tunnels.`,
    },
    {
      input: {
        type: 'temple',
        setting: 'ancient shrine',
        mood: 'reverent',
        lighting: 'candlelit',
        weather: 'storm outside',
      },
      output: `Flickering candles cast warm pools of light across weathered stone, their flames dancing as storm winds push through cracks in the ancient walls. Incense smoke curls lazily toward the vaulted ceiling, mixing with the faint smell of rain-soaked stone. Distant thunder rolls overhead, making the candles flicker.`,
    },
  ],
};

/**
 * Template for generating dynamic room transitions
 */
export const ROOM_TRANSITION_TEMPLATE: PromptTemplate = {
  id: 'room-transition',
  system: `You are a D&D dungeon master describing the transition between rooms. Create brief, immersive descriptions of the journey from one room to another, focusing on the physical movement and changing environment. Keep transitions fluid and evocative.`,
  template: `Describe the transition from one room to another.

From: {{fromRoom}} ({{fromType}})
To: {{toRoom}} ({{toType}})
{{#if distance}}Distance: {{distance}}{{/if}}
{{#if obstacles}}Obstacles: {{obstacles}}{{/if}}

Describe the journey between these locations in 1-2 sentences.`,
  examples: [
    {
      input: {
        fromRoom: 'The Rusty Tankard',
        fromType: 'tavern',
        toRoom: 'Cobblestone Street',
        toType: 'street',
      },
      output: `You push through the heavy oak door and step into the cool evening air, leaving the warmth and noise of the tavern behind.`,
    },
    {
      input: {
        fromRoom: 'Upper Crypt',
        fromType: 'dungeon',
        toRoom: 'Lower Catacombs',
        toType: 'dungeon',
        distance: 'steep descent',
        obstacles: 'narrow passage',
      },
      output: `The ancient spiral stairs descend sharply into cold darkness, the walls pressing close around you as the air grows thick with the smell of age and decay.`,
    },
  ],
};