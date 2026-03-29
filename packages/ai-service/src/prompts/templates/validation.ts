import { PromptTemplate } from '../../client/PromptBuilder';

/**
 * Template for checking story coherence
 */
export const COHERENCE_CHECK_TEMPLATE: PromptTemplate = {
  id: 'coherence-check',
  system: `You are a D&D rules validator and story consistency checker. Analyze content for internal consistency, logical flow, and narrative coherence. Flag contradictions, impossible sequences, or elements that don't fit the established world.`,
  template: `Check the following content for story coherence.

Content to check:
{{content}}

{{#if worldContext}}
World context: {{worldContext}}
{{/if}}

{{#if previousEvents}}
Previous events: {{previousEvents}}
{{/if}}

{{#if establishedFacts}}
Established facts: {{establishedFacts}}
{{/if}}

Analyze for:
- Internal consistency (does anything contradict itself?)
- Timeline coherence (do events happen in logical order?)
- Character consistency (do actions match established traits?)
- World consistency (does it fit the setting?)
- Causal logic (do consequences make sense?)

Provide your analysis and flag any issues.`,
  examples: [
    {
      input: {
        content: 'The guard tells you the castle was built 500 years ago by King Aldric. Later, the same guard mentions that King Aldric will be celebrating his 50th birthday next month.',
        worldContext: 'Medieval fantasy setting',
      },
      output: `**COHERENCE ISSUES FOUND:**

1. **Timeline Contradiction** - The guard states the castle was built 500 years ago by King Aldric, then mentions King Aldric's upcoming 50th birthday. These cannot both be true unless:
   - King Aldric is extraordinarily long-lived (not established)
   - There are two King Aldrics (not clarified)
   - The castle builder was a different Aldric

**Recommendation:** Either specify "King Aldric the First" for the castle builder and "King Aldric III" for the current monarch, or adjust the timeline to be consistent.

**Severity:** High - This is a direct contradiction that players may notice.`,
    },
    {
      input: {
        content: 'Lyria enters the room and immediately attacks the goblin. Before entering, Lyria had declared she wanted to negotiate peacefully.',
        worldContext: 'D&D adventure',
        previousEvents: 'Lyria negotiated with the previous guard successfully',
      },
      output: `**COHERENCE ISSUES FOUND:**

1. **Character Behavior Inconsistency** - Lyria previously demonstrated a preference for peaceful negotiation and successfully talked her way past the previous guard. Her immediate attack on the goblin without attempting dialogue contradicts this established behavior pattern.

**Possible Justifications:**
- Lyria recognizes this goblin as hostile beyond negotiation (not stated)
- The goblin attacks first (not mentioned in content)
- Something about this situation specifically triggers Lyria (not established)

**Recommendation:** Add context for why Lyria's approach changes - perhaps the goblin is already mid-attack, or Lyria recognizes it as a particular enemy.

**Severity:** Medium - Inconsistent but could be explained with minor additions.`,
    },
    {
      input: {
        content: 'The party travels from the coastal city of Saltmarsh to the mountain stronghold of Ironpeak. The journey takes two hours.',
        worldContext: 'Standard D&D travel times, medieval world',
        establishedFacts: 'Saltmarsh is on the southern coast, Ironpeak is in the northern mountains (300+ miles)',
      },
      output: `**COHERENCE ISSUES FOUND:**

1. **Travel Time Impossibility** - A journey from a coastal city to northern mountains (300+ miles) in two hours is impossible under normal D&D travel rules:
   - Normal mounted travel: ~24 miles/day = 12.5 days
   - Forced march: ~32 miles/day = 9-10 days
   - Even magical teleportation would need established capability

**Recommendation:** Either:
- Increase travel time to realistic duration (1-2 weeks)
- Establish magical transportation (teleport circle, flying mount)
- Reduce the distance if the journey must be quick

**Severity:** High - Breaks immersion and world consistency for players familiar with travel times.`,
    },
  ],
};

/**
 * Template for checking rules compliance
 */
export const RULES_CHECK_TEMPLATE: PromptTemplate = {
  id: 'rules-check',
  system: `You are a D&D 5th Edition rules expert. Validate game mechanics for compliance with official rules while allowing for reasonable house rules. Flag mechanical errors while noting common variants.`,
  template: `Validate the following game content for D&D 5th Edition rules compliance.

Content to validate:
{{content}}

Content type: {{contentType}}

{{#if level}}
Character/creature level: {{level}}
{{/if}}

{{#if class}}
Class: {{class}}
{{/if}}

Check for:
- Correct dice and modifiers
- Valid spell slots and spell use
- Appropriate ability modifiers
- Correct proficiency bonuses
- Valid action economy
- Reasonable DCs and checks
- Valid creature statistics

Note any issues and suggest corrections.`,
  examples: [
    {
      input: {
        content: 'A level 5 fighter attacks with a longsword. They roll 1d20+7 to hit and deal 1d8+5 damage on a hit.',
        contentType: 'combat',
        level: 5,
        class: 'fighter',
      },
      output: `**RULES ANALYSIS:**

**Attack Roll (1d20+7):**
- Base proficiency bonus at level 5: +3 ✓
- Strength modifier (assuming +4): +4 ✓
- Total: +7 ✓ **CORRECT**

**Damage Roll (1d8+5):**
- Longsword base damage: 1d8 ✓
- Strength modifier: +5 (assuming two-handed or Dueling fighting style)
- If one-handed without Dueling: Should be +4 (STR only)
- If two-handed: Still +4 (longsword is versatile 1d10 two-handed, not +STR bonus)

**ISSUE FOUND:**
- Longsword wielded one-handed: Damage should be 1d8+STR (likely +4)
- Longsword wielded two-handed: Damage should be 1d10+STR
- +5 damage modifier requires either Dueling fighting style (+2) or Great Weapon Fighting (reroll 1-2s)

**Recommendation:** Specify fighting style. If Dueling style, then 1d8+4+2=1d8+6 would be correct.`,
    },
    {
      input: {
        content: 'The wizard casts Fireball at 4th level, dealing 8d6 fire damage. The wizard is level 6 and has two 3rd-level spell slots available.',
        contentType: 'spell',
        level: 6,
        class: 'wizard',
      },
      output: `**RULES ANALYSIS:**

**Spell Slot Availability:**
- Level 6 wizard has four 1st-level, three 2nd-level, and three 3rd-level slots ✓
- Fireball is a 3rd-level spell ✓
- Using a 3rd-level slot: Correct ✓
- Casting at 4th level would require upcasting with a 4th-level slot

**ISSUE FOUND:**
- Level 6 wizards do NOT have 4th-level spell slots
- 4th-level slots unlock at character level 7
- Cannot cast Fireball at 4th level at character level 6

**Damage Calculation:**
- Base Fireball (3rd level): 8d6 ✓
- Upcast to 4th level would be: 9d6 (not 8d6)
- Current content shows 8d6 at "4th level" which is inconsistent

**Recommendation:** Either:
1. Cast at 3rd level (8d6 damage) - valid for level 6 wizard
2. Increase wizard level to 7+ for 4th-level slots and 9d6 damage

**Severity:** High - Character cannot perform described action at current level.`,
    },
    {
      input: {
        content: 'The rogue attempts to pick a lock. DC is 25. They have a Dexterity of 16 and proficiency in Thieves Tools, rolling 1d20+5.',
        contentType: 'skill check',
        class: 'rogue',
      },
      output: `**RULES ANALYSIS:**

**DC 25 Lock:**
- DC 25 is "Very Hard" difficulty ✓
- Appropriate for high-quality or magical locks ✓

**Rogue's Modifier:**
- Dexterity 16 gives +3 modifier ✓
- Proficiency in Thieves' Tools required for reliable lockpicking ✓
- Proficiency bonus depends on level (not specified)
- At level 1-4: +2 proficiency = +5 total ✓
- At level 5-8: +3 proficiency = +6 total
- At level 9-12: +4 proficiency = +7 total

**ISSUE FOUND:**
- Modifier should specify proficiency bonus
- If level 1-4: 1d20+5 is correct ✓
- If higher level, modifier should be higher

**Note:** Rogues may have Expertise in Thieves' Tools, doubling proficiency bonus. This would give:
- Level 1-4: +4 (doubled +2) = +7 total
- Level 5-8: +6 (doubled +3) = +9 total

**Recommendation:** Clarify the rogue's level and whether they have Expertise. Current roll is valid for low-level rogue without Expertise.`,
    },
  ],
};

/**
 * Template for quality checks on generated content
 */
export const QUALITY_CHECK_TEMPLATE: PromptTemplate = {
  id: 'quality-check',
  system: `You are a D&D content quality reviewer. Evaluate generated content for clarity, engagement, tone consistency, and player experience. Identify issues that could confuse players or break immersion.`,
  template: `Review the following D&D content for quality.

Content:
{{content}}

Content type: {{contentType}}

{{#if targetAudience}}
Target audience: {{targetAudience}}
{{/if}}

{{#if campaignTone}}
Campaign tone: {{campaignTone}}
{{/if}}

Evaluate for:
- Clarity and readability
- Engagement and interest level
- Tone consistency
- Player agency and choice
- Potential confusion points
- Sensory detail balance

Provide specific feedback and improvement suggestions.`,
  examples: [
    {
      input: {
        content: 'You enter the room. There is a goblin. The goblin attacks. Roll initiative.',
        contentType: 'room description',
        targetAudience: 'new players',
        campaignTone: 'heroic adventure',
      },
      output: `**QUALITY ISSUES:**

1. **Lack of Detail** - The description is bare-bones and misses opportunities for immersion:
   - No sensory details (what does the room look/sound/smell like?)
   - No context for why the goblin is there
   - No opportunity for player choice before combat

2. **Missing Player Agency** - Players are forced into combat with no warning or alternatives:
   - No chance to notice the goblin first
   - No option to negotiate, sneak, or flee
   - No environmental details that might offer tactical options

3. **Tone Mismatch** - "Heroic adventure" tone requires more evocative language:
   - Combat shouldn't be the only option
   - Even threats should feel like part of a larger story

**IMPROVED VERSION:**
"The door creaks open to reveal a small, damp chamber lit by a single guttering torch. Crates and barrels line the walls, and the smell of old meat fills the air. A goblin jumps from behind a crate, knife drawn, its yellow eyes wide with surprise. 'You're not supposed to be here!' it hisses, crouching defensively. It hasn't attacked yet - what do you do?"

**Recommendations:**
- Add environmental details for tactical interest
- Create opportunity for player choice
- Provide context for the encounter`,
    },
    {
      input: {
        content: 'The ancient dragon Bahamut appears before you. He is metallic gold and beautiful. He tells you that you are the chosen ones destined to save the world from Tiamat. He gives you each a +5 sword and sends you on your quest. You feel honored.',
        contentType: 'NPC encounter',
        campaignTone: 'classic high fantasy',
      },
      output: `**QUALITY ISSUES:**

1. **Overpowered Rewards** - +5 swords are extremely powerful (legendary tier):
   - Break game balance at most levels
   - Remove challenge from future encounters
   - Make player choices about equipment meaningless

2. **Forced Narrative** - "You feel honored" dictates player emotions:
   - Removes player agency
   - Tells players how to react instead of letting them decide
   - Reduces roleplay opportunities

3. **Missing Dramatic Tension** - The chosen one trope is delivered without buildup:
   - No quest to earn Bahamut's favor
   - No tests of worthiness
   - No dramatic revelation

4. **Pacing Issues** - Major lore dump and rewards in one encounter:
   - Too much, too fast
   - No time for players to process or react
   - Skips the journey aspect of the story

**IMPROVED VERSION:**
"The air shimmers with golden light, and a presence fills the chamber - ancient, wise, impossibly vast. When the dragon manifests, his scales catch the light like hammered gold, and his eyes hold depths that make you feel you're being weighed and measured.

'At last,' Bahamut's voice resonates in your minds, 'those who might stand against the darkness. But potential alone is not enough. You must prove yourselves worthy of what I would entrust to you.'

His gaze falls on each of you in turn. 'Three trials await. Complete them, and you may yet have a chance to face Tiamat. Fail...' He doesn't finish the sentence. 'Do you accept this burden?'"

**Recommendations:**
- Reduce or remove automatic rewards
- Let players determine their own feelings
- Create meaningful choices and trials`,
    },
  ],
};

/**
 * Template for checking content appropriateness
 */
export const CONTENT_APPROPRIATENESS_TEMPLATE: PromptTemplate = {
  id: 'content-appropriateness',
  system: `You are a D&D content appropriateness reviewer. Evaluate content for suitability based on the table's comfort level, ensuring the game remains fun and inclusive for all participants.`,
  template: `Evaluate the following content for appropriateness.

Content:
{{content}}

{{#if tableGuidelines}}
Table guidelines: {{tableGuidelines}}
{{/if}}

{{#if playerComfort}}
Player comfort notes: {{playerComfort}}
{{/if}}

Check for:
- Graphic violence levels
- Horror/disturbing content
- Inclusion and representation
- Player agency in difficult situations
- Content warnings needed
- Safe alternatives if issues found

Provide recommendations for any adjustments needed.`,
  examples: [
    {
      input: {
        content: 'The cultist ritual involves sacrificing a living prisoner. The victim screams as the knife descends, and blood pools across the altar as their life force feeds the dark god.',
        tableGuidelines: 'Standard D&D violence acceptable, avoid graphic descriptions',
        playerComfort: 'One player uncomfortable with detailed gore',
      },
      output: `**CONTENT ANALYSIS:**

1. **Violence Level:** Standard D&D combat violence ✓
2. **Gore Factor:** Blood pooling description is moderately graphic
3. **Horror Elements:** Ritual sacrifice can be disturbing

**ISSUES:**
- The detailed description of the sacrifice may be too intense given player comfort notes
- No content warning provided for body horror/gore

**RECOMMENDED ADJUSTMENTS:**

**Option A - Fade to Black:**
"The cultists begin their dark ritual. As the knife rises, you can choose to act or look away. What do you do?"
(Let players prevent or skip the description)

**Option B - Mild Description:**
"The cultist raises a knife over the bound prisoner. Dark energy begins to swirl as the ritual commences - you have moments to intervene."
(Describes threat without graphic details)

**Option C - Off-Screen:**
"You find evidence of a completed ritual - the altar is stained, the victim beyond help. Cultists are completing their preparations."
(Removes active violence from player view)

**Recommendation:** Use Option A or B to maintain agency while allowing players to control their exposure level. Always give players opportunity to intervene in disturbing situations.`,
    },
    {
      input: {
        content: 'The NPC bartender is a cheerful woman named Bella who flirts with all the handsome male characters, offering them free drinks and winking suggestively.',
        tableGuidelines: 'Inclusive play environment, equal representation',
        playerComfort: 'Mixed gender table',
      },
      output: `**CONTENT ANALYSIS:**

1. **Representation:** NPC behavior is gender-specific
2. **Inclusivity:** Only responds to "handsome male" characters
3. **Player Experience:** May exclude or make uncomfortable non-male or non-hetero players

**ISSUES:**
- The NPC's behavior is exclusionary toward some players
- Reinforces gender stereotypes in gaming
- May make players uncomfortable or feel unwelcome

**RECOMMENDED ADJUSTMENTS:**

**Option A - Inclusive Flirtation:**
"NPC bartender Bella is a cheerful soul who flirts with everyone she finds attractive - regardless of gender. She offers complimentary drinks to anyone who catches her eye."

**Option B - Personality Focus:**
"NPC bartender Bella is known for her warm hospitality. She treats all travelers with kindness, offering local gossip along with reasonably priced ale."

**Option C - Professional NPC:**
"The bartender is a retired adventurer named Bella. She's seen enough of the world to be unimpressed by most travelers, but she knows the value of good information and fair prices."

**Recommendation:** Use Option A or B for inclusive play. If using a flirtatious NPC, make sure their attention spans all orientations equally. Consider whether flirtation adds to the story or could make players uncomfortable.`,
    },
  ],
};

/**
 * Template for narrative flow validation
 */
export const NARRATIVE_FLOW_TEMPLATE: PromptTemplate = {
  id: 'narrative-flow',
  system: `You are a D&D narrative consultant. Evaluate story flow, pacing, and structure to ensure engaging gameplay experiences. Check for proper setup, climax, and resolution.`,
  template: `Evaluate the narrative flow of the following content.

Content:
{{content}}

{{#if storyArc}}
Story arc position: {{storyArc}}
{{/if}}

{{#if sessionType}}
Session type: {{sessionType}}
{{/if}}

Analyze:
- Pacing and tension building
- Scene transitions
- Player engagement hooks
- Information delivery timing
- Climax and resolution structure
- Opportunities for player choice

Provide specific pacing and structural recommendations.`,
  examples: [
    {
      input: {
        content: `Session outline:
1. Players arrive at village (5 min)
2. Village elder explains the problem (10 min)
3. Players investigate the cave (30 min)
4. Players fight the boss (15 min)
5. Players return for reward (5 min)`,
        storyArc: 'single session side quest',
        sessionType: 'combat-focused one-shot',
      },
      output: `**NARRATIVE FLOW ANALYSIS:**

**PACING ISSUES:**

1. **Rushed Introduction (5 min):** Too brief to establish stakes or build investment:
   - No time for atmosphere
   - Players won't care about the village
   - Recommend: 10-15 min with sensory details and NPC interaction

2. **Investigation Balance (30 min):** Good length for exploration, but:
   - No social encounter time budgeted
   - Should include discovery beats, not just combat prep
   - Recommend: Split into exploration (15 min) and social/puzzle (15 min)

3. **Boss Fight Too Short (15 min):** For a combat-focused session:
   - Average D&D combat takes 20-40 min
   - Boss should feel epic
   - Recommend: 30-45 min for satisfying climax

4. **Abrupt Resolution (5 min):** No time for:
   - Looting/exploration aftermath
   - NPC reactions to success
   - Player reflection on choices
   - Recommend: 10-15 min

**RESTRUCTURED SESSION:**
   1. Arrival and Atmosphere (15 min) - Hook players
   2. Elder Meeting (10 min) - Establish stakes, choices
   3. Investigation (20 min) - Social/puzzle elements
   4. Boss Confrontation (35 min) - Epic climax
   5. Resolution (15 min) - Aftermath and rewards
   Total: ~95 min (typical session is 3-4 hours, allowing for table chatter, roleplay, and breaks)

**Recommendation:** Add a "twist" element in the investigation phase that changes the nature of the quest, creating more engagement.`,
    },
  ],
};