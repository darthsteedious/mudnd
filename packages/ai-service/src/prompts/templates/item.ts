import { PromptTemplate } from '../../client/PromptBuilder';

/**
 * Template for generating item flavor text
 */
export const ITEM_FLAVOR_TEMPLATE: PromptTemplate = {
  id: 'item-flavor',
  system: `You are a D&D dungeon master creating flavorful descriptions for items. Write descriptions that bring items to life through history, appearance, and sensory details. Make players want to pick items up and learn more about them.`,
  template: `Generate flavor text for an item.

Item name: {{name}}
Item type: {{type}}
Rarity: {{rarity}}

{{#if origin}}
Origin: {{origin}}
{{/if}}

{{#if materials}}
Materials: {{materials}}
{{/if}}

{{#if previousOwner}}
Previous owner: {{previousOwner}}
{{/if}}

Create flavor text including:
- Physical description (appearance, weight, texture)
- Sensory details (sounds, smells, feelings)
- Historical significance
- What makes it special or unique
Keep it to 2-4 sentences that evoke the item's essence.`,
  examples: [
    {
      input: {
        name: 'Blade of the Fallen King',
        type: 'longsword',
        rarity: 'rare',
        origin: 'ancient kingdom',
        materials: 'blackened steel, ruby pommel',
        previousOwner: 'King Aldric the Mad',
      },
      output: `The blade's blackened steel seems to absorb light, its edge gleaming with an unnatural sharpness. A ruby the size of a robin's egg caps the pommel, and those who hold it swear they can feel a pulse through the grip - as if the sword remembers the blood it once spilled. Ancient runes run along the fuller, spelling out a warning in a tongue no scholar has spoken in centuries.`,
    },
    {
      input: {
        name: 'Whisperweave Cloak',
        type: 'wondrous item',
        rarity: 'uncommon',
        origin: 'elven enclave',
        materials: 'spider silk, moonlight threads',
      },
      output: `This cloak flows like water through your fingers, impossibly light and warm to the touch. Threads of silver-white catch the light strangely, seeming to flicker with captured moonbeams. When worn, it settles against the shoulders like a second skin, and sounds seem to fall away into its depths - footsteps become whispers, and whispers become nothing at all.`,
    },
    {
      input: {
        name: 'Brambleheart Staff',
        type: 'staff',
        rarity: 'rare',
        origin: 'corrupted grove',
        materials: 'twisted oak, thorns',
      },
      output: `Thick thorns spiral around this gnarled staff, their points somehow dull enough to hold without bleeding. The wood pulses with a faint green glow, and leaves that should be dead rustle with inner life. When planted in soil, tiny roots immediately reach from its base - this staff wants to grow, wants to spread, wants to transform wherever it touches.`,
    },
  ],
};

/**
 * Template for generating item descriptions (examine action)
 */
export const ITEM_DESCRIPTION_TEMPLATE: PromptTemplate = {
  id: 'item-description',
  system: `You are a D&D dungeon master creating detailed item descriptions for when players examine items closely. Provide comprehensive information about what a thorough inspection reveals.`,
  template: `Create a detailed examination description for an item.

Item: {{name}}
Type: {{type}}
Quality: {{quality}}

{{#if identified}}
Known properties: {{knownProperties}}
{{/if}}

{{#if damage}}
Condition issues: {{damage}}
{{/if}}

{{#if enchantments}}
Magical indicators: {{enchantments}}
{{/if}}

Describe what thorough examination reveals:
- Craftsmanship details
- Wear patterns and condition
- Hidden features or compartments
- Magical properties (if any)
- What an expert might notice
Provide enough detail for informed decisions.`,
  examples: [
    {
      input: {
        name: 'Blade of the Fallen King',
        type: 'longsword',
        quality: 'excellent',
        identified: true,
        knownProperties: '+1 to attack and damage, advantage vs. undead',
        damage: 'minor pommel scratches',
      },
      output: `The blade's balance is perfect despite its age - whoever forged this understood the art of swordcraft intimately. Runes along the fuller glow faintly when undead are near, the sword's warning system for the cautious wielder. The ruby pommel has small scratches from rough handling, but its mounting is secure. The leather grip shows wear from centuries of use, yet remains intact and comfortable. This blade was made for war and well-maintained since - its previous owners treasured it.`,
    },
    {
      input: {
        name: 'Old Merchant\'s Ledger',
        type: 'book',
        quality: 'poor',
        identified: false,
        damage: 'water damage, torn pages',
      },
      output: `This ledger has seen better days. Water damage has blurred many entries, and several pages have been torn out - likely the most incriminating ones. The remaining entries show a merchant's business dealings from months past, names and amounts carefully recorded. A trained eye might notice coded references in some entries, and the torn pages' edges suggest they were removed deliberately and recently. Someone didn't want all this information known.`,
    },
    {
      input: {
        name: 'Mysterious Amulet',
        type: 'amulet',
        quality: 'good',
        enchantments: 'faint magical aura',
      },
      output: `The amulet's silver setting holds a stone that shifts color depending on the viewing angle - blue, then purple, then something darker. No seams or marks suggest how it was crafted; it appears to have grown into its shape rather than been made. A faint warmth emanates from it, and when held, you sense a low hum - not audible, but felt in the bones. The chain links are too small to have been made by human hands, and the clasp has no mechanism you can see. This is magical, but its nature isn't obvious without proper identification.`,
    },
  ],
};

/**
 * Template for generating magical item properties
 */
export const ITEM_MAGICAL_TEMPLATE: PromptTemplate = {
  id: 'item-magical',
  system: `You are a D&D dungeon master describing magical items and their properties. Create descriptions that hint at power without giving away all secrets, and design effects that feel wonderous and mysterious.`,
  template: `Generate magical properties for an item.

Item: {{name}}
Base type: {{type}}
Rarity: {{rarity}}
Power level: {{powerLevel}}

{{#if theme}}
Magical theme: {{theme}}
{{/if}}

{{#if creator}}
Creator: {{creator}}
{{/if}}

{{#if curse}}
Has curse: {{curse}}
{{/if}}

Create:
- Activation method and requirements
- Primary magical effect
- Secondary or passive effects
- Visual/audible manifestations when used
- Any drawbacks or limitations
Balance power with interesting mechanics.`,
  examples: [
    {
      input: {
        name: 'Blade of the Fallen King',
        type: 'longsword',
        rarity: 'rare',
        powerLevel: 'moderate',
        theme: 'necrotic royalty',
        creator: 'Court Necromancer',
      },
      output: `**Activation:** Attunement required. The blade must accept its wielder through a brief communion where the wielder's blood touches the ruby pommel.

**Primary Effect:** +1 bonus to attack and damage rolls. When hitting undead creatures, the wielder rolls the damage twice and takes the higher result - the blade remembers its original purpose.

**Passive Effect:** The sword glows with pale light when undead are within 60 feet, warning its wielder of nearby threats.

**Manifestations:** When striking true, shadowy wisps trail from the blade. The wielder sometimes hears whispers of fallen warriors urging them to fight.

**Limitations:** The sword hungers for battle. After three days without combat, the wielder must make a DC 12 Wisdom save or become irritable and aggressive until they draw blood. The sword refuses to harm the undead that were its original enemies - the king's loyal guards, risen as his eternal protectors.`,
    },
    {
      input: {
        name: 'Whisperweave Cloak',
        type: 'wondrous item',
        rarity: 'uncommon',
        powerLevel: 'minor',
        theme: 'stealth and shadow',
        creator: 'Deep Forest Elves',
      },
      output: `**Activation:** No attunement required. The cloak responds to the wearer's intent to remain unseen.

**Primary Effect:** While wearing this cloak, the wearer has advantage on Stealth checks. In dim light or darkness, the wearer can attempt to hide even when directly observed.

**Passive Effect:** Sounds made by the wearer are muffled - footsteps softer, voices harder to hear. This grants advantage on checks to move silently.

**Manifestations:** In low light, the cloak's edges blur and seem to fold into shadow. When hiding, the wearer's outline becomes difficult to focus on.

**Limitations:** In bright light, the cloak's stealth benefits are reduced (no advantage on Stealth). The muffled sound effect only applies to intentional sounds, not combat noise or breaking objects. The cloak also muffles the wearer's perception - they have disadvantage on Perception checks to hear others while wearing it.`,
    },
    {
      input: {
        name: 'Staff of the Blighted Heart',
        type: 'staff',
        rarity: 'rare',
        powerLevel: 'moderate',
        theme: 'nature corruption',
        creator: 'Unknown',
        curse: true,
      },
      output: `**Activation:** Attunement required by a spellcaster. The staff binds to its wielder through their connection to nature.

**Primary Effect:** Holds 5 charges, regaining 1d4+1 daily at dawn. Spells that deal poison or necrotic damage can be cast using charges (1-3 depending on spell level). Additionally, the wielder can drain a living plant to regain 1 charge (destroys the plant).

**Passive Effect:** Plants within 10 feet slowly corrupt and die over hours. The wielder gains resistance to poison damage.

**Manifestations:** When casting, thorny vines briefly spiral from the staff. The corruption aura is visible as a faint brownish miasma. Living things near the wielder feel slightly ill.

**Limitations (Curse):** The staff hungers for life. Each day without using its drain ability, the wielder must succeed on a DC 13 Wisdom save or use the drain ability on the nearest living plant. The corruption aura makes it difficult to track in natural environments (animals sense the wrongness). Druids and rangers may recognize the corruption and react poorly.`,
    },
  ],
};

/**
 * Template for generating item value and trade information
 */
export const ITEM_VALUE_TEMPLATE: PromptTemplate = {
  id: 'item-value',
  system: `You are a D&D dungeon master providing item valuation and trade information. Create realistic assessments of worth based on rarity, condition, and market factors.`,
  template: `Assess the value and trade potential of an item.

Item: {{name}}
Type: {{type}}
Rarity: {{rarity}}
Condition: {{condition}}

{{#if knownValue}}
Known base value: {{knownValue}}
{{/if}}

{{#if market}}
Current market: {{market}}
{{/if}}

Provide:
- Estimated gold value range
- Factors affecting price
- Who would buy this item
- How hard it is to sell
- Potential trading opportunities`,
  examples: [
    {
      input: {
        name: 'Blade of the Fallen King',
        type: 'magic weapon',
        rarity: 'rare',
        condition: 'good (minor cosmetic damage)',
        knownValue: 'rare items typically 500-5000 gold',
        market: 'large city with adventurer presence',
      },
      output: `**Estimated Value:** 2,500 - 4,000 gold pieces

**Price Factors:**
- Rare magical weapons command high prices
- Historical significance adds collector value
- Minor pommel damage slightly reduces price
- Provenance (Fallen King connection) could increase or decrease value depending on buyer

**Potential Buyers:**
- Adventurers seeking enchanted weapons
- Collectors of historical artifacts
- Nobles with interest in ancient kingdoms
- Museums or archives (payment in favors)

**Difficulty:** Moderate. Rare items need the right buyer. In small towns, impossible to sell at fair value. Major cities with adventurer guilds are ideal.

**Opportunities:** The sword's history with undead slaying makes it valuable in areas with necromancer problems. Guilds might offer services in trade.`,
    },
    {
      input: {
        name: 'Old Merchant\'s Ledger',
        type: 'book',
        rarity: 'mundane',
        condition: 'poor (water damage, torn pages)',
        market: 'small town',
      },
      output: `**Estimated Value:** 2-10 gold pieces (or potentially much more to the right person)

**Price Factors:**
- Water damage reduces readability
- Torn pages suggest someone removed important information
- Mundane item with no magical value
- Information value unknown

**Potential Buyers:**
- Local authorities (if it reveals crimes)
- The merchant's competitors
- Investigators or curious parties
- Historians (for business records)

**Difficulty:** Easy to sell for gold value, hard to get true value. In a small town, most won't care. The real value is in the information it contains.

**Opportunities:** If the coded entries or torn pages reveal useful information, this could be priceless to the right party. Consider who might want the secrets hidden in these records.`,
    },
  ],
};