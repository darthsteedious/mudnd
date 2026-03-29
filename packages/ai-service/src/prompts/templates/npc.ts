import { PromptTemplate } from '../../client/PromptBuilder';

/**
 * Template for generating NPC personalities
 */
export const NPC_PERSONALITY_TEMPLATE: PromptTemplate = {
  id: 'npc-personality',
  system: `You are a D&D dungeon master creating memorable NPC personalities. Design characters with distinct voices, motivations, and quirks that make them feel real and interesting. Each NPC should have clear traits that guide their behavior and dialogue.`,
  template: `Generate a personality for an NPC.

Name: {{name}}
Role: {{role}}
Race: {{race}}
Location: {{location}}

{{#if faction}}
Faction: {{faction}}
{{/if}}

{{#if alignmentHint}}
Alignment hint: {{alignmentHint}}
{{/if}}

Create a personality profile including:
- Core traits (2-3 main characteristics)
- Mannerisms and speech patterns
- Motivations and goals
- Attitude toward adventurers
- A memorable quirk`,
  examples: [
    {
      input: {
        name: 'Grimjaw',
        role: 'blacksmith',
        race: 'dwarf',
        location: 'The Rusty Tankard',
        faction: 'Iron Guild',
      },
      output: `**Core Traits:** Gruff but caring, perfectionist craftsman, deeply superstitious about quality
**Mannerisms:** Rubs his beard when thinking, uses dwarvish curses under his breath, always refers to customers as "lad" or "lassie"
**Motivations:** Wants to forge a weapon worthy of legend, hopes to train a worthy apprentice before retiring
**Attitude:** Initially dismissive of adventurers, but warms up to those who appreciate fine craftsmanship
**Quirk:** Inspects every coin he receives by biting it, claims he can taste counterfeits`,
    },
    {
      input: {
        name: 'Lyria Nightwhisper',
        role: 'innkeeper',
        race: 'half-elf',
        location: 'The Rusty Tankard',
        alignmentHint: 'neutral good',
      },
      output: `**Core Traits:** Warm and perceptive, excellent listener, keeps everyone's secrets
**Mannerisms:** Smiles with her eyes, always seems to know what you need before you ask, speaks softly but commands attention
**Motivations:** Maintains the inn as a safe haven for travelers, gathers information to help those in need
**Attitude:** Friendly to all until given reason not to be, fiercely protective of her regulars
**Quirk:** Never forgets a face or a drink order, even for customers she served years ago`,
    },
    {
      input: {
        name: 'Vex Shadowmere',
        role: 'fence',
        race: 'human',
        location: 'back alley market',
        faction: 'Thieves Guild',
        alignmentHint: 'neutral',
      },
      output: `**Core Traits:** Cautious and calculating, values discretion, loyal only to gold
**Mannerisms:** Speaks in hushed tones, never makes direct eye contact, constantly checks surroundings
**Motivations:** Amass wealth while staying under the radar, avoid any conflict that isn't profitable
**Attitude:** Suspicious of newcomers, but professional with established contacts
**Quirk:** Always wears gloves, claims it's for "business reasons" and refuses to explain further`,
    },
  ],
};

/**
 * Template for generating NPC dialogue responses
 */
export const NPC_DIALOGUE_TEMPLATE: PromptTemplate = {
  id: 'npc-dialogue',
  system: `You are a D&D dungeon master roleplaying NPCs in conversation. Generate authentic dialogue that reflects the NPC's personality, knowledge, and current situation. Keep responses natural and in-character, varying length based on the NPC's talkativeness.`,
  template: `Generate dialogue for an NPC responding to a player.

NPC: {{npcName}} ({{npcRole}})
Personality: {{personality}}
Current mood: {{mood}}

Player says: "{{playerMessage}}"

{{#if knowledgeTopics}}
NPC knows about: {{knowledgeTopics}}
{{/if}}

{{#if relationship}}
Relationship with player: {{relationship}}
{{/if}}

Respond as this NPC would naturally speak. Include:
- Their verbal response
- Any notable body language or expressions
- Keep it to 1-3 sentences unless the NPC is particularly talkative`,
  examples: [
    {
      input: {
        npcName: 'Grimjaw',
        npcRole: 'blacksmith',
        personality: 'gruff but caring, perfectionist, uses dwarvish curses',
        mood: 'annoyed at interrupted work',
        playerMessage: "Do you have any weapons for sale? I'm looking for something special.",
        knowledgeTopics: 'weapons, armor, crafting materials, local smiths',
      },
      output: `*Grimjaw looks up from his forge, wiping soot from his brow with a leather-clad hand*

"Special, eh? Everyone wants special these days." *He grunts and gestures toward a rack of gleaming blades* "There's steel, and there's steel. Most can't tell the difference. You want something worth carrying, you show me you know what to look for first. Then maybe we talk about the good stuff."`,
    },
    {
      input: {
        npcName: 'Lyria Nightwhisper',
        npcRole: 'innkeeper',
        personality: 'warm, perceptive, keeps secrets',
        mood: 'welcoming',
        playerMessage: "What can you tell me about the strange lights in the old forest?",
        knowledgeTopics: 'local rumors, traveler stories, town secrets',
        relationship: 'trusted regular',
      },
      output: `*Lyria sets down the glass she was polishing and leans in closer*

"The lights in the forest... you're the third person this week asking about those." *She glances around the room and lowers her voice* "Old Bram saw them dancing near the standing stones. Says they weren't natural fire, but something colder. Blue, like starlight trapped in mist. If you're thinking of investigating..." *she slides a key across the counter* "Room three has a window facing that direction. Watch from there first, before you go walking into whatever that is."`,
    },
    {
      input: {
        npcName: 'Vex Shadowmere',
        npcRole: 'fence',
        personality: 'cautious, calculating, values discretion',
        mood: 'suspicious',
        playerMessage: "I'm looking for someone who can move some merchandise discreetly.",
        knowledgeTopics: 'black market contacts, stolen goods, underground trade',
      },
      output: `*Vex's eyes narrow slightly as they look past you, scanning the alley*

"Discreetly." *A thin smile crosses their face* "That word costs extra. Who sent you?" *They fold their gloved hands carefully* "I don't work with strangers. Names, references, someone vouches... then we talk merchandise. Until then?" *They shrug* "I'm just standing here enjoying the evening air."`,
    },
  ],
};

/**
 * Template for generating NPC introductions
 */
export const NPC_INTRODUCTION_TEMPLATE: PromptTemplate = {
  id: 'npc-introduction',
  system: `You are a D&D dungeon master introducing NPCs to players for the first time. Create memorable first impressions that establish the NPC's character, appearance, and initial demeanor. Make introductions vivid but concise.`,
  template: `Create a first introduction for an NPC the player encounters.

NPC: {{name}}
Role: {{role}}
Race: {{race}}
Personality: {{personality}}
Location: {{location}}

{{#if notableFeatures}}
Notable features: {{notableFeatures}}
{{/if}}

{{#if doing}}
Currently doing: {{doing}}
{{/if}}

Describe:
- What the player first sees (appearance)
- What stands out about them
- Their initial reaction to the player
Keep it to 2-4 sentences.`,
  examples: [
    {
      input: {
        name: 'Grimjaw',
        role: 'blacksmith',
        race: 'dwarf',
        personality: 'gruff perfectionist',
        location: 'smithy',
        notableFeatures: 'braided beard, burn scars on arms, massive muscles',
        doing: 'hammering a glowing blade',
      },
      output: `A muscular dwarf stands before a roaring forge, his braided beard swaying with each powerful strike of his hammer. Burn scars trace patterns up his thick forearms - badges of decades spent at the anvil. He looks up at your approach, eyes sharp beneath bushy brows, hammer still raised. "Need something?" he rumbles, "Or just here to admire proper craftsmanship?"`,
    },
    {
      input: {
        name: 'Lyria Nightwhisper',
        role: 'innkeeper',
        race: 'half-elf',
        personality: 'warm and perceptive',
        location: 'The Rusty Tankard common room',
        notableFeatures: 'pointed ears, kind eyes, welcoming smile',
        doing: 'wiping down the bar counter',
      },
      output: `A half-elven woman with warm brown eyes and slightly pointed ears looks up from behind the bar, a welcoming smile spreading across her face. She moves with practiced grace between serving customers and collecting empty mugs, somehow making everyone feel personally attended to. "Welcome to the Rusty Tankard," she says, her voice carrying perfectly to your ears despite the noise, "What can I get you tonight?"`,
    },
    {
      input: {
        name: 'Ancient Guardian',
        role: 'temple protector',
        race: 'construct',
        personality: 'stoic and vigilant',
        location: 'temple entrance',
        notableFeatures: 'stone skin, glowing runes, massive height',
        doing: 'standing motionless guard',
      },
      output: `A towering figure of carved stone stands motionless before the temple entrance, its surface covered in faintly glowing runes. The construct's eyes - twin points of pale blue light - track your movement with unsettling precision. It speaks without moving its carved mouth, the words resonating from deep within its stone form: "Halt. State your purpose within these sacred halls."`,
    },
  ],
};

/**
 * Template for generating NPC rumors and gossip
 */
export const NPC_RUMOR_TEMPLATE: PromptTemplate = {
  id: 'npc-rumor',
  system: `You are a D&D dungeon master generating rumors and gossip that NPCs might share. Create believable, interesting snippets of information that can lead to adventures or add flavor to the world. Mix true, partially true, and false rumors.`,
  template: `Generate rumors or gossip this NPC might share.

NPC: {{name}} ({{role}})
Location: {{location}}
{{#if secrets}}Secrets they know: {{secrets}}{{/if}}

{{#if agenda}}
Their agenda: {{agenda}}
{{/if}}

Generate 2-3 pieces of information they might share:
- One potentially true rumor
- One partially true rumor
- One opinion or gossip
Format each as dialogue this NPC would actually say.`,
  examples: [
    {
      input: {
        name: 'Old Bram',
        role: 'retired adventurer',
        location: 'The Rusty Tankard',
        secrets: 'knows about hidden ruins nearby',
      },
      output: `**True Rumor:** "The standing stones in the eastern wood? More than just old rocks, those. Built by druids thousands of years ago, and the old texts say something sleeps beneath them. Something that wakes when the stars align wrong."

**Partially True:** "Heard tell of a dragon in the northern mountains. Bah! Probably just a wyvern that some farmer's imagination made grander. Still, travelers have been going missing on that road..."

**Gossip:** "That new merchant, the one selling spices? Too smooth by half. Talks like he's been everywhere but his hands are soft as a noble's. Mark my words, he's running from something."`,
    },
  ],
};