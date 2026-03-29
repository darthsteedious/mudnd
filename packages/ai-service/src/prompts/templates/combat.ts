import { PromptTemplate } from '../../client/PromptBuilder';

/**
 * Template for generating combat attack descriptions
 */
export const COMBAT_ATTACK_TEMPLATE: PromptTemplate = {
  id: 'combat-attack',
  system: `You are a D&D dungeon master narrating combat encounters. Create exciting, visceral attack descriptions that make combat feel dynamic and impactful. Balance excitement with clarity so players understand what's happening mechanically.`,
  template: `Describe an attack in combat.

Attacker: {{attacker}} ({{attackerType}})
Weapon/Ability: {{weapon}}
Target: {{target}} ({{targetType}})
Attack roll: {{attackRoll}} vs AC {{targetAC}}
Result: {{result}}

{{#if damageDealt}}
Damage: {{damageDealt}} ({{damageType}})
{{/if}}

{{#if specialEffect}}
Special effect: {{specialEffect}}
{{/if}}

Describe the attack cinematically in 1-2 sentences, showing how the attack connects (or misses) and its immediate effect.`,
  examples: [
    {
      input: {
        attacker: 'Grimjaw',
        attackerType: 'dwarf fighter',
        weapon: 'warhammer',
        target: 'Orc Raider',
        targetType: 'orc warrior',
        attackRoll: 18,
        targetAC: 13,
        result: 'hit',
        damageDealt: 8,
        damageType: 'bludgeoning',
      },
      output: `Grimjaw's warhammer arcs through the air with the weight of a falling anvil, connecting solidly with the orc's shoulder. Bone crunches beneath the blow, and the raider staggers back with a howl of pain, its arm hanging uselessly at its side.`,
    },
    {
      input: {
        attacker: 'Lyria',
        attackerType: 'half-elf rogue',
        weapon: 'shortsword',
        target: 'Goblin Scout',
        targetType: 'goblin',
        attackRoll: 12,
        targetAC: 15,
        result: 'miss',
      },
      output: `Lyria's blade flashes toward the goblin's ribs, but the creature twists away at the last moment. Her shortsword cuts only air as the goblin cackles and scrambles for cover.`,
    },
    {
      input: {
        attacker: 'Ancient Red Dragon',
        attackerType: 'adult dragon',
        weapon: 'fire breath',
        target: 'Party',
        targetType: 'adventurers',
        attackRoll: 'automatic',
        targetAC: 'various',
        result: 'hit',
        damageDealt: 42,
        damageType: 'fire',
        specialEffect: 'area effect, DEX save for half',
      },
      output: `The dragon's maw gapes wide, ancient throat glowing with building heat. A torrent of liquid fire erupts across the battlefield, engulfing everything in its path. Stone blackens, wood ignites, and the very air becomes too hot to breathe as the inferno passes.`,
    },
  ],
};

/**
 * Template for generating combat damage descriptions
 */
export const COMBAT_DAMAGE_TEMPLATE: PromptTemplate = {
  id: 'combat-damage',
  system: `You are a D&D dungeon master describing damage effects in combat. Create visceral descriptions of wounds and injuries that reflect the damage type and amount without being gratuitously gory. Make damage feel impactful.`,
  template: `Describe damage effects in combat.

Target: {{target}}
Current HP: {{currentHP}}/{{maxHP}}
Damage taken: {{damage}}
Damage type: {{damageType}}
Damage severity: {{severity}}

{{#if previousInjuries}}
Previous injuries: {{previousInjuries}}
{{/if}}

Describe the visible effect of this damage:
- Fresh wound appearance
- How it affects the target's condition
- Visual storytelling appropriate to the damage type
Keep it to 1-2 sentences.`,
  examples: [
    {
      input: {
        target: 'Orc Raider',
        currentHP: '25/45',
        damage: 12,
        damageType: 'slashing',
        severity: 'moderate',
      },
      output: `A bloody gash opens across the orc's chest, splitting its crude armor and exposing the muscle beneath. The wound weeps dark blood, and the raider's breathing becomes labored as it clutches the injury.`,
    },
    {
      input: {
        target: 'Lyria',
        currentHP: '3/28',
        damage: 15,
        damageType: 'fire',
        severity: 'severe',
        previousInjuries: 'arrow wound in shoulder',
      },
      output: `Fire licks across Lyria's skin, searing flesh and charring her leather armor. She collapses to one knee, smoke rising from her clothes, barely conscious. The burns compound her existing wounds, leaving her in critical condition.`,
    },
    {
      input: {
        target: 'Stone Golem',
        currentHP: '55/60',
        damage: 5,
        damageType: 'bludgeoning',
        severity: 'minor',
      },
      output: `The impact leaves a shallow crater in the golem's stone surface, cracks spreading a few inches from the point of impact. Chips of rock fall away, but the construct shows no sign of slowed movement.`,
    },
  ],
};

/**
 * Template for generating combat miss descriptions
 */
export const COMBAT_MISS_TEMPLATE: PromptTemplate = {
  id: 'combat-miss',
  system: `You are a D&D dungeon master describing missed attacks in combat. Create descriptions that show why attacks fail without being monotonous. Vary the reasons for misses - dodging, armor, bad luck, etc.`,
  template: `Describe an attack that misses.

Attacker: {{attacker}}
Attack type: {{attackType}}
Target: {{target}}
Miss reason: {{missReason}}

{{#if nearMiss}}
Near miss details: {{nearMiss}}
{{/if}}

Describe why the attack failed in 1-2 sentences, making it feel like a dynamic moment in combat rather than just a failed roll.`,
  examples: [
    {
      input: {
        attacker: 'Goblin Archer',
        attackType: 'shortbow arrow',
        target: 'Lyria',
        missReason: 'target dodged',
      },
      output: `The arrow hisses through the space where Lyria's head was a heartbeat ago. She felt the fletching brush her ear as she ducked, the projectile thudding harmlessly into the wall behind her.`,
    },
    {
      input: {
        attacker: 'Orc Raider',
        attackType: 'greataxe swing',
        target: 'Grimjaw',
        missReason: 'armor deflected',
        nearMiss: 'glanced off shield',
      },
      output: `The orc's greataxe crashes down toward Grimjaw's skull, but the dwarf raises his shield at the last moment. Metal screams against metal as the blade slides off the shield's surface, leaving a deep gouge but no injury.`,
    },
    {
      input: {
        attacker: 'Lyria',
        attackType: 'thrown dagger',
        target: 'fleeing goblin',
        missReason: 'range/environment',
        nearMiss: 'hit cover instead',
      },
      output: `Lyria's dagger spins through the air, but the goblin dives behind a wooden barrel. The blade buries itself in the barrel's side, quivering uselessly as the goblin scrambles away through the back door.`,
    },
  ],
};

/**
 * Template for generating critical hit descriptions
 */
export const COMBAT_CRITICAL_TEMPLATE: PromptTemplate = {
  id: 'combat-critical',
  system: `You are a D&D dungeon master narrating critical hits - the most dramatic moments in combat. Create exciting, memorable descriptions that make players cheer while keeping the action clear. These are the moments players remember.`,
  template: `Describe a CRITICAL HIT - an attack of exceptional precision or power.

Attacker: {{attacker}}
Weapon/Ability: {{weapon}}
Target: {{target}}
Critical damage: {{criticalDamage}}
Roll result: Natural 20!

{{#if criticalEffect}}
Special critical effect: {{criticalEffect}}
{{/if}}

{{#if location}}
Hit location: {{location}}
{{/if}}

Describe this devastating blow in 2-3 sentences. Make it feel powerful and decisive. This is the highlight of the combat round.`,
  examples: [
    {
      input: {
        attacker: 'Grimjaw',
        weapon: 'warhammer',
        target: 'Orc Raider',
        criticalDamage: 24,
        criticalEffect: 'stunned until end of next turn',
        location: 'head',
      },
      output: `Time seems to slow as Grimjaw's warhammer connects perfectly with the orc's temple. There's a sickening crack that echoes through the chamber - the sound of destiny meeting steel. The orc's eyes roll back as it crumples like a puppet with cut strings, the force of the blow having shattered its skull through its crude helmet.`,
    },
    {
      input: {
        attacker: 'Lyria',
        weapon: 'shortsword',
        target: 'Cultist Leader',
        criticalDamage: 32,
        criticalEffect: 'instant kill threshold reached',
        location: 'throat',
      },
      output: `Lyria's blade finds the gap in the cultist's robes with surgical precision, sliding home between vertebrae. Blood sprays in a crimson arc as she twists the blade and withdraws it in a single fluid motion. The leader's final words die as a gurgle, his body crumpling at her feet while she's already turning toward the next enemy.`,
    },
    {
      input: {
        attacker: 'Fire Elemental',
        weapon: 'fire slam',
        target: 'Grimjaw',
        criticalDamage: 28,
        criticalEffect: 'ongoing fire damage',
        location: 'center mass',
      },
      output: `The elemental's entire form collapses onto Grimjaw like a wave of living flame. Fire pours into every gap in his armor, searing flesh and igniting his beard. He screams - a raw sound of agony - as the flames continue to burn even after the elemental pulls back, his armor now glowing cherry-red with absorbed heat.`,
    },
  ],
};

/**
 * Template for generating skill check descriptions
 */
export const SKILL_CHECK_TEMPLATE: PromptTemplate = {
  id: 'skill-check',
  system: `You are a D&D dungeon master narrating skill checks. Create descriptions that show the character's attempt, the challenge, and the outcome in a cinematic way. Success or failure, make it feel like a moment of tension and resolution.`,
  template: `Describe a skill check attempt.

Character: {{character}}
Skill: {{skill}}
Ability: {{ability}}
DC: {{dc}}
Roll: {{roll}}
Result: {{result}}

{{#if context}}
Situation: {{context}}
{{/if}}

{{#if consequences}}
{{#if success}}
Success consequence: {{success}}
{{/if}}
{{#if failure}}
Failure consequence: {{failure}}
{{/if}}
{{/if}}

Describe the attempt and outcome in 1-3 sentences. Show what the character does and how it plays out.`,
  examples: [
    {
      input: {
        character: 'Lyria',
        skill: 'Stealth',
        ability: 'Dexterity',
        dc: 15,
        roll: 18,
        result: 'success',
        context: 'sneaking past sleeping guards',
      },
      output: `Lyria moves like smoke through the shadows, each step placed with predator's precision. The guards snore on, oblivious to her passage as she slips between them like a whisper, making no more sound than a breath of wind.`,
    },
    {
      input: {
        character: 'Grimjaw',
        skill: 'Athletics',
        ability: 'Strength',
        dc: 18,
        roll: 12,
        result: 'failure',
        context: 'climbing a crumbling wall',
        consequences: {
          failure: 'falls 10 feet',
        },
      },
      output: `Grimjaw's fingers scrabble against the ancient stones, seeking purchase in crumbling mortar. A chunk breaks loose in his grip - suddenly he's falling, crashing down ten feet to land hard on the dungeon floor. Stones clatter around him as he wheezes, the wind knocked from his lungs.`,
    },
    {
      input: {
        character: 'Lyria',
        skill: 'Persuasion',
        ability: 'Charisma',
        dc: 20,
        roll: 22,
        result: 'success',
        context: 'convincing a hostile guard to let them pass',
      },
      output: `Lyria's voice drops to a confidential murmur, her words weaving a careful web of half-truths and promises. She speaks of mutual benefit, of enemies shared, of gold that could change hands. The guard's scowl slowly fades, replaced by calculating interest. "Go on then," he mutters, stepping aside, "and remember who helped you when you're rich."`,
    },
  ],
};

/**
 * Template for generating saving throw descriptions
 */
export const SAVE_THROW_TEMPLATE: PromptTemplate = {
  id: 'saving-throw',
  system: `You are a D&D dungeon master narrating saving throws - desperate moments where characters resist or mitigate harmful effects. Create tense descriptions of the attempt and its outcome.`,
  template: `Describe a saving throw attempt.

Character: {{character}}
Save type: {{saveType}}
DC: {{dc}}
Roll: {{roll}}
Result: {{result}}

{{#if effect}}
Effect being resisted: {{effect}}
{{/if}}

{{#if successOutcome}}
On success: {{successOutcome}}
{{/if}}

{{#if failureOutcome}}
On failure: {{failureOutcome}}
{{/if}}

Describe the save attempt and outcome in 1-2 sentences.`,
  examples: [
    {
      input: {
        character: 'Grimjaw',
        saveType: 'Constitution',
        dc: 15,
        roll: 16,
        result: 'success',
        effect: 'poison gas trap',
        successOutcome: 'half damage, not poisoned',
      },
      output: `Grimjaw holds his breath as the green gas billows from the walls, his dwarven constitution hardening against toxins. He coughs and sputters but shakes off the worst of it, his blood burning only slightly from the poison that would have killed a lesser adventurer.`,
    },
    {
      input: {
        character: 'Lyria',
        saveType: 'Dexterity',
        dc: 14,
        roll: 8,
        result: 'failure',
        effect: 'fireball spell',
        failureOutcome: 'full damage, catch fire',
      },
      output: `Lyria sees the flames expanding toward her but can't move fast enough. Fire engulfs her, searing skin and igniting her cloak. She staggers from the inferno, still burning, her desperate screams echoing off the dungeon walls.`,
    },
  ],
};