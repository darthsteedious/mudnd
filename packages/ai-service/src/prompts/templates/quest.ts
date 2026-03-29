import { PromptTemplate } from '../../client/PromptBuilder';

/**
 * Template for generating quest descriptions
 */
export const QUEST_GENERATION_TEMPLATE: PromptTemplate = {
  id: 'quest-generation',
  system: `You are a D&D dungeon master creating compelling quests for adventurers. Design quests with clear objectives, interesting obstacles, meaningful choices, and appropriate rewards. Quests should feel like they belong in a living world.`,
  template: `Generate a quest for adventurers.

Quest type: {{questType}}
Level range: {{levelRange}}
Setting: {{setting}}

{{#if faction}}
Connected faction: {{faction}}
{{/if}}

{{#if themes}}
Themes: {{themes}}
{{/if}}

Create a quest including:
- Title and brief description
- Quest giver and their motivation
- Main objective
- Key obstacles or challenges
- Potential complications
- Reward structure
Keep it concise but evocative.`,
  examples: [
    {
      input: {
        questType: 'exploration',
        levelRange: '3-5',
        setting: 'ancient forest',
        themes: 'mystery, nature magic, corruption',
      },
      output: `**Quest: The Heart of the Blight**

**Description:** Strange corruption spreads through the Elderwood, turning trees to ash and wildlife mad with pain. The druids of the Emerald Circle need brave souls to find the source.

**Quest Giver:** Elder Thalia, an ancient druid whose grove is dying. Her desperation is palpable - she's seen centuries of growth wither in weeks.

**Objective:** Venture to the forest's heart and cleanse the corruption before it spreads beyond the Elderwood's borders.

**Obstacles:**
- Corrupted wildlife attacking anything that moves
- Plants turned carnivorous by the blight
- Navigation through a forest that changes its paths
- The source: a wounded earth elemental, bleeding corruption

**Complications:**
- Loggers want to clear the "sick" forest entirely
- A necromancer is harvesting corrupted creatures
- The druids' ritual might require a sacrifice

**Rewards:**
- Druidic blessing (temporary nature resistance)
- Rare herbs and components
- 500 gold pieces from the Circle
- Potential ally in the Emerald Circle`,
    },
    {
      input: {
        questType: 'rescue',
        levelRange: '4-6',
        setting: 'urban',
        faction: 'Merchant Guild',
        themes: 'politics, corruption, time pressure',
      },
      output: `**Quest: The Merchant's Daughter**

**Description:** The daughter of prominent merchant Helena Blackwood has been kidnapped. The ransom demand gives them three days before... consequences. The city watch seem curiously uninterested.

**Quest Giver:** Helena Blackwood, desperate and furious. She suspects her rivals orchestrated this but needs proof before acting.

**Objective:** Find and rescue Sera Blackwood before the ransom deadline, and uncover who's really behind the kidnapping.

**Obstacles:**
- The ransom drop is a trap
- Multiple factions may be involved
- Sera isn't where they say she is
- Time is running out

**Complications:**
- The daughter may not want to be "rescued"
- The Merchant Guild is split - some benefit from her absence
- The city watch captain is on someone's payroll
- Helena has enemies who'll use this chaos

**Rewards:**
- Merchant Guild favor and trade discounts
- Helena's personal gratitude (and gold)
- Information about other plots
- Potential ally in city politics`,
    },
    {
      input: {
        questType: 'heist',
        levelRange: '5-7',
        setting: 'noble estate',
        themes: 'stealth, social intrigue, moral choice',
      },
      output: `**Quest: The Velvet Vault**

**Description:** Lord Aldric possesses an artifact stolen from your client's family generations ago. Legal avenues have failed - now they want it back. The item is kept in his private vault, under magical wards.

**Quest Giver:** Lady Mirielle, last of her line, seeking to recover her family's legacy. The artifact is a mirror that shows truth - dangerous in wrong hands.

**Objective:** Infiltrate Aldric's estate during his grand masquerade, reach the vault, and retrieve the Mirror of Reveille without alerting anyone.

**Obstacles:**
- Layered security: guards, magical wards, locks
- Aldric's sorcerer advisor who watches for magical intrusion
- The vault requires specific keys held by different people
- The masquerade means witnesses everywhere

**Complications:**
- Aldric may not be the villain - the mirror shows his wife's betrayal
- Other thieves are targeting the same party
- The mirror wants to be found (it's sentient)
- Mirielle's motives aren't pure either

**Rewards:**
- The Mirror itself (powerful divination tool)
- Lady Mirielle's patronage and resources
- Entry into a secret society of information brokers
- Aldric's gratitude if handled diplomatically`,
    },
  ],
};

/**
 * Template for generating quest objectives
 */
export const QUEST_OBJECTIVE_TEMPLATE: PromptTemplate = {
  id: 'quest-objective',
  system: `You are a D&D dungeon master creating specific objectives for quests. Design objectives that are clear, achievable, and interesting. Each objective should feel like a meaningful step in a larger story.`,
  template: `Create objectives for a quest.

Quest: {{questName}}
Quest type: {{questType}}
Current objective number: {{objectiveNumber}}
Previous objectives completed: {{previousCompleted}}

{{#if location}}
Location: {{location}}
{{/if}}

{{#if context}}
Story context: {{context}}
{{/if}}

Create 1-3 specific objectives that:
- Build toward the main goal
- Offer clear success criteria
- Present interesting choices
- Can be completed in sequence`,
  examples: [
    {
      input: {
        questName: 'The Heart of the Blight',
        questType: 'exploration',
        objectiveNumber: 1,
        previousCompleted: 'none',
        location: 'Elderwood Forest',
        context: 'Corruption spreading from unknown source',
      },
      output: `**Objective 1: Enter the Blight**
Navigate to the Elderwood's edge and find a way through the corrupted outer ring.

- Success: Reach the druid shrine 2 miles into the forest
- Challenge: Corrupted animals attack on sight; paths shift constantly
- Choice: Take the faster dangerous path or the slower safe route?

**Objective 2: Seek the Grove**
Find the Emerald Circle's forward camp within the forest.

- Success: Locate the druids and learn what they've discovered
- Challenge: Corrupted treants block the main path
- Choice: Fight through, negotiate, or find another way?

**Objective 3: Discover the Source**
Reach the forest's heart and identify the corruption's origin.

- Success: Find and assess the source of corruption
- Challenge: The closer to the source, the stronger the corruption effects
- Choice: Report back for reinforcements or press forward alone?`,
    },
    {
      input: {
        questName: 'The Merchant\'s Daughter',
        questType: 'rescue',
        objectiveNumber: 2,
        previousCompleted: 'infiltrated warehouse district',
        location: 'warehouse district',
        context: 'kidnapped merchant\'s daughter, ransom in 3 days',
      },
      output: `**Objective 2: Trace the Trail**
Follow leads through the warehouse district to find where Sera is being held.

- Success: Identify the building where she's imprisoned
- Challenge: Multiple false trails; gang members watching for investigators
- Choice: Intimidate locals for information or investigate quietly?

**Objective 3: Infiltrate the Hideout**
Enter the kidnappers' base and locate Sera.

- Success: Reach Sera's location without triggering alarms
- Challenge: Guards, locks, and a paranoid leader
- Choice: Create a distraction, use stealth, or pose as reinforcements?

**Objective 4: Extract the Prisoner**
Get Sera out safely - she may not be able to move quickly.

- Success: Escape the district with Sera
- Challenge: May need to carry her; alarm might be raised
- Choice: Fight through, create chaos, or negotiate passage?`,
    },
  ],
};

/**
 * Template for generating quest rewards
 */
export const QUEST_REWARD_TEMPLATE: PromptTemplate = {
  id: 'quest-reward',
  system: `You are a D&D dungeon master designing quest rewards. Create meaningful rewards that feel earned and exciting. Balance gold, items, story benefits, and character growth opportunities.`,
  template: `Create rewards for completing a quest.

Quest: {{questName}}
Quest type: {{questType}}
Level: {{level}}
Difficulty: {{difficulty}}

{{#if questGiver}}
Quest giver: {{questGiver}}
{{/if}}

{{#if specialCircumstances}}
Special circumstances: {{specialCircumstances}}
{{/if}}

Create a reward package including:
- Gold reward (appropriate to difficulty)
- Magic items (if any)
- Story/roleplay rewards
- Reputation gains
- Potential future benefits
Keep rewards balanced but satisfying.`,
  examples: [
    {
      input: {
        questName: 'The Heart of the Blight',
        questType: 'exploration',
        level: 4,
        difficulty: 'medium',
        questGiver: 'Elder Thalia (druid)',
        specialCircumstances: 'saved the earth elemental',
      },
      output: `**Gold:** 750 gold pieces (500 from Circle, 250 from saved loggers)

**Magic Items:**
- *Blight-Resistant Cloak* - Grants advantage on saves against disease and poison
- *Corrupted Heartstone* - A stone pulsing with contained corruption; can be purified for crafting

**Story Rewards:**
- Emerald Circle ally: Druids provide healing and natural shelter in their territory
- The earth elemental owes the party a favor - it can be summoned once for aid
- The forest's gratitude: animals in the Elderwood will not attack party members

**Reputation:**
- Heroes of the Elderwood (respected by druids and forest folk)
- Enemies of the Necromancer (if they encountered one)

**Future Benefits:**
- Access to druidic ritual sites for certain ceremonies
- Elder Thalia offers to teach nature-based cantrips
- The purified Heartstone could become a powerful magic item component`,
    },
    {
      input: {
        questName: 'The Velvet Vault',
        questType: 'heist',
        level: 6,
        difficulty: 'hard',
        questGiver: 'Lady Mirielle',
        specialCircumstances: 'succeeded without alerting anyone',
      },
      output: `**Gold:** 1,200 gold pieces from Lady Mirielle

**Magic Items:**
- *Mirror of Reveille* - Shows truth of any scene reflected; limited uses per day
- *Mask of the Masquerade* - Grants the appearance of any attendee at noble events
- *Velvet Rope Bracelet* - Grants advantage on Persuasion checks with nobility

**Story Rewards:**
- Lady Mirielle's patronage: Access to her network of informants
- Secret Society membership: The Veiled Lantern offers occasional profitable jobs
- Aldric's respect (if handled diplomatically): A future ally among nobility

**Reputation:**
- Masterful Thieves (among the underworld)
- Nobility's Shadow (rumored to have powerful enemies and allies)

**Future Benefits:**
- Invitation to other high-society events
- Access to noble quarter without suspicion
- The Mirror's entity may offer guidance on important matters`,
    },
  ],
};

/**
 * Template for generating quest hooks
 */
export const QUEST_HOOK_TEMPLATE: PromptTemplate = {
  id: 'quest-hook',
  system: `You are a D&D dungeon master creating quest hooks - the moments when players first learn about a quest. Create compelling, mysterious, or urgent introductions that make players want to investigate further.`,
  template: `Create a quest hook for adventurers.

Quest: {{questName}}
Quest type: {{questType}}
Hook method: {{hookMethod}}

{{#if location}}
Where: {{location}}
{{/if}}

{{#if urgency}}
Urgency: {{urgency}}
{{/if}}

Create:
- An opening line or scene that grabs attention
- Enough mystery to prompt investigation
- A clear call to action
Keep it brief (2-4 sentences) but intriguing.`,
  examples: [
    {
      input: {
        questName: 'The Heart of the Blight',
        questType: 'exploration',
        hookMethod: 'desperate plea',
        location: 'tavern',
        urgency: 'high - forest dying',
      },
      output: `The tavern door slams open, and a robed figure stumbles in, clutching a dead sapling. "The Elderwood is dying," the druid gasps, bark-like skin peeling from their hands. "By week's end, the corruption will reach the village. We need heroes who'll go where we cannot." Behind them, through the door, you see a distant forest turning black against the setting sun.`,
    },
    {
      input: {
        questName: 'The Merchant\'s Daughter',
        questType: 'rescue',
        hookMethod: 'poster/bulletin',
        location: 'town square',
        urgency: 'medium - deadline approaching',
      },
      output: `A tear-stained notice catches your eye among the market's chaos: "DAUGHTER KIDNAPPED. Reward for safe return. Discretion required. Inquire at the Blackwood Warehouse, third pier." The date shows three days have passed since posting, and the ransom note stapled to it reads simply: "5,000 gold by midnight on the third day. Or she suffers."`,
    },
    {
      input: {
        questName: 'The Velvet Vault',
        questType: 'heist',
        hookMethod: 'mysterious contact',
        location: 'private meeting',
        urgency: 'low - but time-sensitive opportunity',
      },
      output: `The woman in the grey cloak slides into your booth uninvited, placing a sealed envelope on the table. "Lord Aldric's annual masquerade is in three nights," she murmurs. "His vault holds something my client wants returned. Something stolen from her family sixty years ago." She tilts her head. "Your skills would be generously compensated. Interested?"`,
    },
  ],
};