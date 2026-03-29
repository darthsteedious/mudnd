/**
 * Few-shot Examples Index
 *
 * Exports example data for prompt templates. Examples are used to guide
 * the AI in producing consistent, high-quality outputs.
 */

import { FewShotExample } from '../../client/PromptBuilder';

// ============================================================================
// Room Description Examples
// ============================================================================

export const ROOM_EXAMPLES: FewShotExample[] = [
  {
    input: { type: 'tavern', name: 'The Rusty Tankard', atmosphere: 'warm and lively' },
    output:
      'The Rusty Tankard welcomes you with the warmth of a crackling fireplace and the rich scent of spiced ale. Weathered wooden tables scatter across the worn floorboards, each bearing the carved initials of countless travelers. An old bartender polishes glasses behind the counter while a few patrons nurse their drinks in quiet conversation. Faded paintings of legendary heroes watch over the scene from smoke-stained walls.',
  },
  {
    input: { type: 'dungeon', name: 'The Forgotten Crypt', atmosphere: 'cold and ominous' },
    output:
      "Ancient stone walls press in around you, their surfaces slick with moisture and carved with faded prayers to forgotten gods. Dusty coffins line the chamber, their lids cracked and askew, revealing glimpses of yellowed bone within. The air tastes of decay and forgotten centuries, and somewhere in the darkness below, you hear the faint echo of dripping water.",
  },
  {
    input: { type: 'forest clearing', name: 'Moonlit Glade', atmosphere: 'peaceful and mystical' },
    output:
      "Soft moonlight filters through the canopy, illuminating a perfect circle of ancient standing stones at the clearing's heart. Bioluminescent mushrooms dot the ground with ethereal blue light, casting dancing shadows across the grass. The air feels charged with old magic, and the distant sound of running water adds to the glade's serene beauty.",
  },
];

// ============================================================================
// NPC Examples
// ============================================================================

export const NPC_EXAMPLES: FewShotExample[] = [
  {
    input: { name: 'Grimjaw', role: 'blacksmith', race: 'dwarf', location: 'The Rusty Tankard' },
    output:
      "**Core Traits:** Gruff but caring, perfectionist craftsman, deeply superstitious about quality\n**Mannerisms:** Rubs his beard when thinking, uses dwarvish curses under his breath, always refers to customers as 'lad' or 'lassie'\n**Motivations:** Wants to forge a weapon worthy of legend, hopes to train a worthy apprentice before retiring\n**Attitude:** Initially dismissive of adventurers, but warms up to those who appreciate fine craftsmanship\n**Quirk:** Inspects every coin he receives by biting it, claims he can taste counterfeits",
  },
  {
    input: { name: 'Lyria Nightwhisper', role: 'innkeeper', race: 'half-elf', location: 'The Rusty Tankard' },
    output:
      "**Core Traits:** Warm and perceptive, excellent listener, keeps everyone's secrets\n**Mannerisms:** Smiles with her eyes, always seems to know what you need before you ask, speaks softly but commands attention\n**Motivations:** Maintains the inn as a safe haven for travelers, gathers information to help those in need\n**Attitude:** Friendly to all until given reason not to be, fiercely protective of her regulars\n**Quirk:** Never forgets a face or a drink order, even for customers she served years ago",
  },
];

// ============================================================================
// Combat Examples
// ============================================================================

export const COMBAT_EXAMPLES: FewShotExample[] = [
  {
    input: { attacker: 'Grimjaw', weapon: 'warhammer', target: 'Orc Raider', result: 'hit', damage: 8 },
    output:
      "Grimjaw's warhammer arcs through the air with the weight of a falling anvil, connecting solidly with the orc's shoulder. Bone crunches beneath the blow, and the raider staggers back with a howl of pain, its arm hanging uselessly at its side.",
  },
  {
    input: { attacker: 'Lyria', weapon: 'shortsword', target: 'Goblin Scout', result: 'miss' },
    output:
      "Lyria's blade flashes toward the goblin's ribs, but the creature twists away at the last moment. Her shortsword cuts only air as the goblin cackles and scrambles for cover.",
  },
  {
    input: {
      attacker: 'Ancient Red Dragon',
      weapon: 'fire breath',
      target: 'Party',
      result: 'critical',
      damage: 42,
    },
    output:
      "The dragon's maw gapes wide, ancient throat glowing with building heat. A torrent of liquid fire erupts across the battlefield, engulfing everything in its path. Stone blackens, wood ignites, and the very air becomes too hot to breathe as the inferno passes.",
  },
];

// ============================================================================
// Quest Examples
// ============================================================================

export const QUEST_EXAMPLES: FewShotExample[] = [
  {
    input: { questType: 'exploration', levelRange: '3-5', setting: 'ancient forest' },
    output:
      "**Quest: The Heart of the Blight**\n\n**Description:** Strange corruption spreads through the Elderwood, turning trees to ash and wildlife mad with pain. The druids of the Emerald Circle need brave souls to find the source.\n\n**Quest Giver:** Elder Thalia, an ancient druid whose grove is dying.\n\n**Objective:** Venture to the forest's heart and cleanse the corruption before it spreads.\n\n**Rewards:** Druidic blessing, rare herbs, 500 gold, potential ally in the Emerald Circle.",
  },
  {
    input: { questType: 'rescue', levelRange: '4-6', setting: 'urban' },
    output:
      "**Quest: The Merchant's Daughter**\n\n**Description:** The daughter of prominent merchant Helena Blackwood has been kidnapped. The ransom demand gives them three days.\n\n**Quest Giver:** Helena Blackwood, desperate and furious.\n\n**Objective:** Find and rescue Sera Blackwood before the ransom deadline, and uncover who's really behind the kidnapping.\n\n**Rewards:** Merchant Guild favor, Helena's gratitude, 1000 gold.",
  },
];

// ============================================================================
// Item Examples
// ============================================================================

export const ITEM_EXAMPLES: FewShotExample[] = [
  {
    input: { name: 'Blade of the Fallen King', type: 'longsword', rarity: 'rare' },
    output:
      "The blade's blackened steel seems to absorb light, its edge gleaming with an unnatural sharpness. A ruby the size of a robin's egg caps the pommel, and those who hold it swear they can feel a pulse through the grip - as if the sword remembers the blood it once spilled. Ancient runes run along the fuller, spelling out a warning in a tongue no scholar has spoken in centuries.",
  },
  {
    input: { name: 'Whisperweave Cloak', type: 'wondrous item', rarity: 'uncommon' },
    output:
      "This cloak flows like water through your fingers, impossibly light and warm to the touch. Threads of silver-white catch the light strangely, seeming to flicker with captured moonbeams. When worn, it settles against the shoulders like a second skin, and sounds seem to fall away into its depths - footsteps become whispers, and whispers become nothing at all.",
  },
];

// ============================================================================
// Validation Examples
// ============================================================================

export const VALIDATION_EXAMPLES: FewShotExample[] = [
  {
    input: {
      content: 'The guard tells you the castle was built 500 years ago by King Aldric. Later, the same guard mentions that King Aldric will be celebrating his 50th birthday next month.',
      checkType: 'coherence',
    },
    output:
      "**COHERENCE ISSUES FOUND:**\n\n1. **Timeline Contradiction** - The guard states the castle was built 500 years ago by King Aldric, then mentions King Aldric's upcoming 50th birthday. These cannot both be true unless:\n   - King Aldric is extraordinarily long-lived\n   - There are two King Aldrics\n\n**Recommendation:** Specify 'King Aldric the First' for the castle builder and 'King Aldric III' for the current monarch, or adjust the timeline.\n\n**Severity:** High - Direct contradiction that players may notice.",
  },
  {
    input: {
      content: 'A level 5 fighter attacks with a longsword. They roll 1d20+7 to hit and deal 1d8+5 damage on a hit.',
      checkType: 'rules',
    },
    output:
      "**RULES ANALYSIS:**\n\n**Attack Roll (1d20+7):** Proficiency +3, Strength +4 = +7 ✓ CORRECT\n\n**Damage Roll (1d8+5):**\n- Base longsword damage: 1d8\n- With Dueling fighting style: +2, total +6\n- With two-handed: 1d10+4\n\n**ISSUE:** +5 modifier is incorrect. Should be +4 (STR only) or +6 (with Dueling).\n\n**Recommendation:** Specify fighting style for correct damage calculation.",
  },
];

// ============================================================================
// Example Collections by Template Type
// ============================================================================

/**
 * All examples organized by template category
 */
export const EXAMPLES_BY_CATEGORY = {
  room: ROOM_EXAMPLES,
  npc: NPC_EXAMPLES,
  combat: COMBAT_EXAMPLES,
  quest: QUEST_EXAMPLES,
  item: ITEM_EXAMPLES,
  validation: VALIDATION_EXAMPLES,
};

/**
 * Get examples for a specific template category
 */
export function getExamplesForCategory(
  category: 'room' | 'npc' | 'combat' | 'quest' | 'item' | 'validation'
): FewShotExample[] {
  return EXAMPLES_BY_CATEGORY[category] || [];
}

/**
 * Get all examples as a flat array
 */
export function getAllExamples(): FewShotExample[] {
  return [
    ...ROOM_EXAMPLES,
    ...NPC_EXAMPLES,
    ...COMBAT_EXAMPLES,
    ...QUEST_EXAMPLES,
    ...ITEM_EXAMPLES,
    ...VALIDATION_EXAMPLES,
  ];
}