/**
 * NPCGenerator - Campaign NPC generation with backstories, motivations, relationships
 *
 * Generates complete NPCs for campaigns including detailed backstories,
 * character motivations, relationships with other NPCs, and quest involvement.
 */

import { AIService } from '@mudnd/ai-service';
import {
  CampaignNPC,
  CampaignTone,
  CampaignTheme,
  DialogueTree,
  NPCSchedule,
  DialogueNode,
  DialogueResponse,
} from '../built-in/Campaign';

/**
 * NPC role in the campaign
 */
export type NPCRole = 'quest-giver' | 'merchant' | 'ally' | 'enemy' | 'neutral';

/**
 * NPC involvement level in the campaign
 */
export type NPCInvolvement = 'major' | 'minor' | 'background';

/**
 * Options for generating an NPC
 */
export interface NPCGenerationOptions {
  /** Campaign tone */
  tone: CampaignTone;
  /** Campaign theme */
  theme: CampaignTheme;
  /** Location where NPC is found */
  location: string;
  /** NPC role in the campaign */
  role: NPCRole;
  /** Level of involvement in the campaign */
  involvement: NPCInvolvement;
  /** NPC race (optional) */
  race?: string;
  /** NPC class (optional) */
  class?: string;
  /** Existing NPCs to create relationships with */
  existingNPCs?: CampaignNPC[];
  /** Available quests to potentially involve */
  availableQuests?: string[];
}

/**
 * NPC relationship definition
 */
export interface NPCRelationship {
  /** Target NPC name or ID */
  targetNPC: string;
  /** Relationship type */
  relationshipType: 'friend' | 'enemy' | 'family' | 'rival' | 'romantic' | 'professional';
  /** Description of the relationship */
  description: string;
  /** How this relationship affects gameplay */
  gameplayImpact?: string;
}

/**
 * Result of NPC generation
 */
export interface NPCGenerationResult {
  /** Generated NPC data */
  npc: CampaignNPC;
  /** Detailed backstory */
  backstory: string;
  /** Character motivations */
  motivations: string[];
  /** Relationships with other NPCs */
  relationships: NPCRelationship[];
  /** Quest IDs this NPC is involved in */
  quests: string[];
  /** Generated dialogue tree */
  dialogue?: DialogueTree;
  /** NPC schedule */
  schedule?: NPCSchedule;
}

/**
 * NPCGenerator - Creates detailed NPCs for campaigns
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const generator = new NPCGenerator(aiService);
 *
 * const result = await generator.generateNPC({
 *   tone: 'heroic',
 *   theme: 'fantasy',
 *   location: 'Riverdale',
 *   role: 'quest-giver',
 *   involvement: 'major'
 * });
 *
 * console.log(result.npc.name);
 * console.log(result.backstory);
 * console.log(result.motivations);
 * ```
 */
export class NPCGenerator {
  private aiService: AIService;

  /**
   * Create a new NPCGenerator
   *
   * @param aiService - AIService instance for AI-powered generation
   */
  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * Generate a complete NPC with backstory, motivations, relationships, and quest involvement
   *
   * @param options - Generation options
   * @returns Promise resolving to complete NPC generation result
   */
  async generateNPC(options: NPCGenerationOptions): Promise<NPCGenerationResult> {
    // Generate name and basic info
    const name = options.race
      ? await this.suggestNPCName(options.race, options.class)
      : this.generateFallbackName(options.role);

    // Generate appearance
    const appearance = await this.generateNPCAppearance(options.race ?? 'human', options.class);

    // Generate backstory based on tone and theme
    const backstory = await this.generateBackstory(
      {
        name,
        race: options.race ?? 'human',
        role: options.role,
        location: options.location,
      },
      options.theme,
      options.tone
    );

    // Generate motivations
    const motivations = await this.generateMotivations(
      { name, role: options.role },
      options.tone,
      options.involvement
    );

    // Generate relationships if existing NPCs provided
    const relationships =
      options.existingNPCs && options.existingNPCs.length > 0
        ? await this.generateRelationships(
            { name, race: options.race, role: options.role, backstory },
            options.existingNPCs
          )
        : [];

    // Suggest quest involvement
    const quests =
      options.availableQuests && options.availableQuests.length > 0
        ? await this.suggestQuestInvolvement(
            { name, role: options.role },
            options.availableQuests
          )
        : [];

    // Generate dialogue
    const dialogue = await this.generateDialogue(
      {
        id: `npc_${name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`,
        name,
        race: options.race ?? 'human',
        class: options.class,
        role: options.role,
        location: options.location,
        dialogue: { greeting: '', nodes: [] },
        quests: [],
      },
      options.tone
    );

    // Generate schedule
    const schedule = await this.generateSchedule(options.role, options.location);

    // Create the NPC object
    const npc: CampaignNPC = {
      id: `npc_${name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`,
      name,
      race: options.race ?? 'human',
      class: options.class,
      role: options.role,
      location: options.location,
      dialogue,
      quests,
      schedule,
    };

    return {
      npc,
      backstory,
      motivations,
      relationships,
      quests,
      dialogue,
      schedule,
    };
  }

  /**
   * Generate a backstory for an NPC
   *
   * @param npc - Partial NPC data
   * @param theme - Campaign theme
   * @param tone - Campaign tone (optional)
   * @returns Promise resolving to backstory text
   */
  async generateBackstory(
    npc: Partial<CampaignNPC> & { role?: string },
    theme: CampaignTheme,
    tone?: CampaignTone
  ): Promise<string> {
    try {
      const prompt = this.buildBackstoryPrompt(npc, theme, tone);
      // Attempt to use AI service for generation
      const response = await this.aiService.generateRoom({
        name: npc.name ?? 'Unknown',
        type: 'backstory',
      });

      // Use the response or generate a fallback
      if (response && response.length > 0) {
        return response;
      }

      return this.generateFallbackBackstory(npc, theme);
    } catch (error) {
      console.error('Backstory generation failed:', error instanceof Error ? error.message : 'Unknown error');
      return this.generateFallbackBackstory(npc, theme);
    }
  }

  /**
   * Generate a dialogue tree for an NPC
   *
   * @param npc - NPC data
   * @param tone - Campaign tone
   * @returns Promise resolving to dialogue tree
   */
  async generateDialogue(npc: CampaignNPC, tone: CampaignTone): Promise<DialogueTree> {
    // Generate greeting based on role and tone
    const greeting = await this.generateGreeting(npc, tone);

    // Generate dialogue nodes based on NPC role and tone
    const nodes: DialogueNode[] = [];

    // Add role-specific nodes
    const roleNodes = await this.generateRoleDialogueNodes(npc, tone);
    nodes.push(...roleNodes);

    return {
      greeting,
      nodes,
    };
  }

  /**
   * Generate a daily schedule for an NPC
   *
   * @param role - NPC role
   * @param location - NPC's primary location
   * @returns Promise resolving to NPC schedule
   */
  async generateSchedule(role: string, location: string): Promise<NPCSchedule> {
    // Generate schedule based on NPC role
    return this.getDefaultScheduleForRole(role, location);
  }

  /**
   * Generate relationships between an NPC and existing NPCs
   *
   * @param npc - New NPC data
   * @param existingNPCs - Existing NPCs to create relationships with
   * @returns Promise resolving to array of relationships
   */
  async generateRelationships(
    npc: Partial<CampaignNPC> & { role?: string; backstory?: string },
    existingNPCs: CampaignNPC[]
  ): Promise<NPCRelationship[]> {
    const relationships: NPCRelationship[] = [];

    // Determine relationships based on role compatibility and randomness
    for (const existing of existingNPCs) {
      const relationship = this.determineRelationship(npc, existing);
      if (relationship) {
        relationships.push(relationship);
      }
    }

    return relationships;
  }

  /**
   * Suggest quests for an NPC to be involved in
   *
   * @param npc - NPC data
   * @param availableQuests - Available quest IDs
   * @returns Promise resolving to suggested quest IDs
   */
  async suggestQuestInvolvement(
    npc: Partial<CampaignNPC> & { role?: string },
    availableQuests: string[]
  ): Promise<string[]> {
    // NPCs with quest-giver role should be involved in more quests
    const role = npc.role;
    const maxQuests = role === 'quest-giver' ? 3 : role === 'ally' ? 2 : 1;

    // Return subset of available quests
    const shuffled = [...availableQuests].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(maxQuests, shuffled.length));
  }

  /**
   * Suggest a name for an NPC
   *
   * @param race - NPC race
   * @param npcClass - NPC class (optional)
   * @returns Promise resolving to suggested name
   */
  async suggestNPCName(race: string, npcClass?: string): Promise<string> {
    // Name suggestions by race
    const namesByRace: Record<string, string[]> = {
      human: ['Marcus', 'Elena', 'Thomas', 'Isabella', 'William', 'Catherine', 'Richard', 'Margaret'],
      elf: ['Aelindel', 'Galadriel', 'Thranduil', 'Arwen', 'Legolas', 'Elrond', 'Celebrian', 'Finrod'],
      dwarf: ['Thorin', 'Gimli', 'Balin', 'Dis', 'Durin', 'Helga', 'Gromli', 'Brunhild'],
      halfling: ['Bilbo', 'Rosie', 'Samwise', 'Pippin', 'Merry', 'Lobelia', 'Drogo', 'Petunia'],
      gnome: ['Fizzwiddle', 'Zook', 'Warryn', 'Lilli', 'Glim', 'Nissa', 'Tik', 'Vex'],
      'half-elf': ['Arathorn', 'Elizara', 'Kaelen', 'Miriel', 'Theron', 'Lyra', 'Dorian', 'Sylas'],
      'half-orc': ['Grom', 'Krug', 'Grishnak', 'Ushas', 'Morg', 'Zagra', 'Thok', 'Vorka'],
      tiefling: ['Kallista', 'Damion', 'Zekiel', 'Mavara', 'Casmir', 'Lilith', 'Nyx', 'Oberon'],
      dragonborn: ['Krynn', 'Bahamut', 'Tiamat', 'Arjhan', 'Balasar', 'Ghesh', 'Kava', 'Mishann'],
    };

    const raceNames = namesByRace[race.toLowerCase()] ?? namesByRace.human;
    const firstName = raceNames[Math.floor(Math.random() * raceNames.length)];

    // Add a surname occasionally
    if (Math.random() > 0.5) {
      const surnames = ['the Brave', 'Ironheart', 'Shadowmere', 'Lightbringer', 'Stormwind', 'Blackwood', 'Silvermoon', 'Goldleaf'];
      const surname = surnames[Math.floor(Math.random() * surnames.length)];
      return `${firstName} ${surname}`;
    }

    return firstName;
  }

  /**
   * Generate an appearance description for an NPC
   *
   * @param race - NPC race
   * @param npcClass - NPC class (optional)
   * @returns Promise resolving to appearance description
   */
  async generateNPCAppearance(race: string, npcClass?: string): Promise<string> {
    // Appearance traits by race
    const appearanceByRace: Record<string, string[]> = {
      human: [
        'A tall figure with weathered features and determined eyes',
        'A short, stocky person with a warm smile and calloused hands',
        'A slender individual with sharp features and an intense gaze',
        'A middle-aged person with kind eyes and laugh lines',
      ],
      elf: [
        'A graceful figure with flowing silver hair and luminous eyes',
        'A lithe individual with pointed ears and an otherworldly presence',
        'An elegant person with delicate features and ancient wisdom in their eyes',
        'A tall elf with angular features and silver-streaked hair',
      ],
      dwarf: [
        'A stout, muscular figure with a braided beard and fierce eyes',
        'A compact individual with broad shoulders and weathered skin',
        'A sturdy dwarf with intricate tattoos and a ready grin',
        'A stocky figure with strong arms and a no-nonsense expression',
      ],
      halfling: [
        'A small, cheerful person with curly hair and bright eyes',
        'A diminutive figure with quick fingers and an innocent expression',
        'A short individual with rosy cheeks and mischievous eyes',
        'A tiny person with nimble movements and a ready smile',
      ],
      gnome: [
        'A small figure with bright eyes and wild, colorful hair',
        'A diminutive individual with an expressive face and quick smile',
        'A tiny person with elaborate goggles and ink-stained fingers',
        'A small gnome with twinkling eyes and an infectious laugh',
      ],
      'half-elf': [
        'A striking figure with subtly pointed ears and graceful movements',
        'An attractive individual with human features and elven grace',
        'A person of mixed heritage with exotic features and sad eyes',
        'A lithe figure with a mix of human and elven characteristics',
      ],
      'half-orc': [
        'A towering figure with grayish-green skin and prominent tusks',
        'A muscular individual with orcish features and a scarred visage',
        'A powerful person with greenish skin and yellow eyes',
        'A broad-shouldered figure with prominent brow and tusks',
      ],
      tiefling: [
        'A striking figure with curved horns and a sinuous tail',
        'An exotic individual with red skin and glowing eyes',
        'A mysterious person with fiendish features and an alluring presence',
        'A distinctive figure with horns and an otherworldly aura',
      ],
      dragonborn: [
        'A tall, scaled figure with draconic features and noble bearing',
        'A powerful individual with dragon-like head and claws',
        'A striking person with colorful scales and reptilian eyes',
        'An imposing figure with draconic features and a warrior stance',
      ],
    };

    const appearances = appearanceByRace[race.toLowerCase()] ?? appearanceByRace.human;
    let description = appearances[Math.floor(Math.random() * appearances.length)];

    // Add class-specific details
    if (npcClass) {
      const classDetails = this.getClassAppearanceDetails(npcClass);
      description += `. ${classDetails}`;
    }

    return description;
  }

  /**
   * Generate a voice description for an NPC
   *
   * @param tone - Campaign tone
   * @param role - NPC role
   * @returns Promise resolving to voice description
   */
  async generateNPCVoice(tone: CampaignTone, role: NPCRole): Promise<string> {
    const voicesByRoleAndTone: Record<CampaignTone, Record<NPCRole, string>> = {
      heroic: {
        'quest-giver': 'A bold, inspiring voice filled with conviction and purpose',
        merchant: 'A cheerful, welcoming voice with enthusiasm for their wares',
        ally: 'A warm, supportive tone that encourages camaraderie',
        enemy: 'A menacing growl that challenges heroes to prove their worth',
        neutral: 'A measured, diplomatic tone befitting a mediator',
      },
      dark: {
        'quest-giver': 'A hushed, urgent whisper carrying weight of grave matters',
        merchant: 'A cautious, calculating tone wary of every transaction',
        ally: 'A grim, determined voice hardened by dark experiences',
        enemy: 'A cold, cruel voice dripping with malice',
        neutral: 'A weary, world-weary tone showing signs of past trauma',
      },
      serious: {
        'quest-giver': 'A formal, measured tone conveying importance and gravitas',
        merchant: 'A professional, businesslike voice focused on fair trade',
        ally: 'A loyal, steadfast voice of reliable support',
        enemy: 'A cold, calculating tone of focused opposition',
        neutral: 'A neutral, observant tone of careful assessment',
      },
      lighthearted: {
        'quest-giver': 'A cheerful, excited voice eager to share opportunities',
        merchant: 'A jovial, welcoming tone always ready for a good deal',
        ally: 'A friendly, encouraging voice full of optimism',
        enemy: 'A dramatic, theatrical tone of mock villainy',
        neutral: 'A casual, friendly tone of easy conversation',
      },
      horror: {
        'quest-giver': 'A nervous, frightened voice barely concealing terror',
        merchant: 'A paranoid, suspicious tone checking every shadow',
        ally: 'A trembling, desperate voice of someone barely holding on',
        enemy: 'A terrifying, inhuman voice that chills the soul',
        neutral: 'A haunted, distant tone of someone who has seen too much',
      },
      whimsical: {
        'quest-giver': 'A playful, energetic voice full of wonder and excitement',
        merchant: 'A singsong tone with rhymes and riddles',
        ally: 'A cheerful, mischievous voice that laughs often',
        enemy: 'A mocking, taunting voice that toys with opponents',
        neutral: 'A flighty, distracted tone that jumps between topics',
      },
    };

    return voicesByRoleAndTone[tone]?.[role] ?? 'A distinctive voice befitting their role';
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Build a prompt for backstory generation
   */
  private buildBackstoryPrompt(
    npc: Partial<CampaignNPC> & { role?: string },
    theme: CampaignTheme,
    tone?: CampaignTone
  ): string {
    const parts: string[] = [];

    if (npc.name) parts.push(`Name: ${npc.name}`);
    if (npc.race) parts.push(`Race: ${npc.race}`);
    if (npc.role) parts.push(`Role: ${npc.role}`);
    parts.push(`Theme: ${theme}`);
    if (tone) parts.push(`Tone: ${tone}`);

    return `Generate a compelling D&D backstory for an NPC with these characteristics:\n${parts.join('\n')}`;
  }

  /**
   * Generate a fallback backstory when AI generation fails
   */
  private generateFallbackBackstory(
    npc: Partial<CampaignNPC> & { role?: string },
    _theme: CampaignTheme
  ): string {
    const name = npc.name ?? 'This NPC';
    const race = npc.race ?? 'unknown origins';
    const role = npc.role ?? 'neutral';

    const templates = [
      `${name} was born into a ${race} community and trained as a ${role}. Through years of experience, they have become known for their skills and reliability.`,
      `${name}'s past is shrouded in mystery, but their reputation as a ${role} speaks for itself. Many seek their counsel in matters of importance.`,
      `${name} grew up in difficult circumstances but rose above them to become a respected ${role}. Their journey has shaped them into who they are today.`,
      `${name} has traveled far from their ${race} homeland to pursue their calling as a ${role}. Their experiences have given them a unique perspective on life.`,
    ];

    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Generate motivations for an NPC
   */
  private async generateMotivations(
    npc: { name: string; role: NPCRole | string },
    tone: CampaignTone,
    involvement: NPCInvolvement
  ): Promise<string[]> {
    // Base motivations by role
    const motivationsByRole: Record<string, string[]> = {
      'quest-giver': ['Seek help for a pressing problem', 'Protect their community', 'Uncover the truth about a mystery'],
      merchant: ['Make profitable deals', 'Expand their business', 'Find rare items for customers'],
      ally: ['Support the party\'s goals', 'Prove their worth as an ally', 'Protect those they care about'],
      enemy: ['Accumulate power', 'Defeat their rivals', 'Achieve their dark goals'],
      neutral: ['Maintain their independence', 'Stay out of conflicts', 'Preserve their way of life'],
    };

    const roleKey = npc.role as string;
    const baseMotivations = motivationsByRole[roleKey] ?? ['Survive and thrive in their circumstances'];

    // Adjust motivation count based on involvement
    const count = involvement === 'major' ? 3 : involvement === 'minor' ? 2 : 1;

    return baseMotivations.slice(0, count);
  }

  /**
   * Determine a relationship between two NPCs
   */
  private determineRelationship(
    newNPC: Partial<CampaignNPC> & { role?: string },
    existing: CampaignNPC
  ): NPCRelationship | null {
    // Role compatibility for relationships
    const compatibleRoles: Record<string, Record<string, 'friend' | 'enemy' | 'rival' | 'professional'>> = {
      'quest-giver': {
        ally: 'friend',
        enemy: 'enemy',
        merchant: 'professional',
        neutral: 'professional',
        'quest-giver': 'professional',
      },
      merchant: {
        'quest-giver': 'professional',
        ally: 'friend',
        merchant: 'rival',
        neutral: 'professional',
        enemy: 'enemy',
      },
      ally: {
        'quest-giver': 'professional',
        ally: 'friend',
        enemy: 'enemy',
        merchant: 'friend',
        neutral: 'friend',
      },
      enemy: {
        'quest-giver': 'enemy',
        ally: 'enemy',
        enemy: 'friend',
        merchant: 'rival',
        neutral: 'enemy',
      },
      neutral: {
        'quest-giver': 'professional',
        ally: 'friend',
        enemy: 'enemy',
        merchant: 'professional',
        neutral: 'friend',
      },
    };

    const newRole = newNPC.role ?? 'neutral';
    const existingRole = existing.role;
    const relationshipType = compatibleRoles[newRole]?.[existingRole] ?? 'professional';

    const descriptions: Record<string, string[]> = {
      friend: [
        `${newNPC.name} and ${existing.name} have been allies for years`,
        `${newNPC.name} trusts ${existing.name} implicitly`,
        `${newNPC.name} owes ${existing.name} a debt of gratitude`,
      ],
      enemy: [
        `${newNPC.name} and ${existing.name} have a long-standing conflict`,
        `${newNPC.name} actively opposes ${existing.name}'s goals`,
        `${newNPC.name} has been wronged by ${existing.name} in the past`,
      ],
      rival: [
        `${newNPC.name} competes with ${existing.name} for influence`,
        `${newNPC.name} and ${existing.name} have a professional rivalry`,
      ],
      professional: [
        `${newNPC.name} has worked with ${existing.name} in the past`,
        `${newNPC.name} knows ${existing.name} by reputation`,
      ],
    };

    const descriptionOptions = descriptions[relationshipType] ?? [`${newNPC.name} knows ${existing.name}`];
    const description = descriptionOptions[Math.floor(Math.random() * descriptionOptions.length)];

    return {
      targetNPC: existing.name,
      relationshipType: relationshipType as NPCRelationship['relationshipType'],
      description,
    };
  }

  /**
   * Generate a greeting for an NPC
   */
  private async generateGreeting(npc: CampaignNPC, tone: CampaignTone): Promise<string> {
    const greetingsByRole: Record<string, Record<CampaignTone, string>> = {
      'quest-giver': {
        heroic: `"Greetings, brave adventurer! I have an important task that requires your skills."`,
        dark: `"We need to talk. Come closer, and watch the shadows."`,
        serious: `"I have a matter of some importance to discuss with you."`,
        lighthearted: `"Hello there! Looking for adventure? I've got just the thing!"`,
        horror: `"You shouldn't be here... but since you are, perhaps you can help."`,
        whimsical: `"Oh my! A traveler! How wonderful! I have the most peculiar request for you!"`,
      },
      merchant: {
        heroic: `"Welcome, friend! Looking for quality goods? You've come to the right place!"`,
        dark: `"Step carefully. I've got what you need, but nothing's free in this world."`,
        serious: `"I offer fair prices for quality goods. What are you looking for?"`,
        lighthearted: `"Welcome, welcome! Come see my amazing wares!"`,
        horror: `"Hurry, buy what you need and go. It's not safe to linger."`,
        whimsical: `"Hello hello! I've got widgets and gadgets and things that go zoom!"`,
      },
      ally: {
        heroic: `"Good to see you again! How can I help with your noble quest?"`,
        dark: `"You survived. Good. We have work to do."`,
        serious: `"I'm here to help. What do you need?"`,
        lighthearted: `"Hey friend! Ready for another adventure?"`,
        horror: `"You're still alive... that's something. Let's keep it that way."`,
        whimsical: `"Yay, friends! What adventure shall we embark on today?"`,
      },
      enemy: {
        heroic: `"So, the hero arrives. Let's see what you're made of."`,
        dark: `"You shouldn't have come here. But since you have..."`,
        serious: `"Our paths cross again. This was inevitable."`,
        lighthearted: `"Oh look, my favorite adversary! Let's play!"`,
        horror: `"I've been waiting for you... in the dark."`,
        whimsical: `"Dun dun dun! The villain appears! What's your move, hero?"`,
      },
      neutral: {
        heroic: `"Greetings! I hope you're having a productive day."`,
        dark: `"I see you. What do you want?"`,
        serious: `"Can I help you with something?"`,
        lighthearted: `"Oh! A visitor! How lovely! What brings you by?"`,
        horror: `"Don't... don't talk to me. Just don't."`,
        whimsical: `"Hello hello! Isn't this a fine day for... whatever you're doing?"`,
      },
    };

    const roleKey = npc.role;
    return greetingsByRole[roleKey]?.[tone] ?? `"Hello there."`;
  }

  /**
   * Generate role-specific dialogue nodes
   */
  private async generateRoleDialogueNodes(npc: CampaignNPC, tone: CampaignTone): Promise<DialogueNode[]> {
    const nodes: DialogueNode[] = [];
    const role = npc.role;

    // About node
    nodes.push({
      id: 'about',
      text: `${npc.name} considers your question. "What would you like to know?"`,
      responses: [
        { text: 'Tell me about yourself.', nextNode: 'about_details' },
        { text: 'What can you tell me about this area?', nextNode: 'location' },
        { text: 'I should go.', nextNode: undefined },
      ],
    });

    // About details node
    nodes.push({
      id: 'about_details',
      text: `I've had my share of adventures and quiet moments, just like anyone else.`,
      responses: [{ text: 'I understand. Thank you.', nextNode: 'about' }],
    });

    // Location node
    nodes.push({
      id: 'location',
      text: `${npc.name} looks around. "This place has its own stories. What would you like to know?"`,
      responses: [
        { text: 'What dangers should I be aware of?', nextNode: 'dangers' },
        { text: 'Are there any interesting places to visit?', nextNode: 'interests' },
        { text: 'I think I have enough information.', nextNode: 'about' },
      ],
    });

    // Dangers and interests nodes
    nodes.push({
      id: 'dangers',
      text: `There are always dangers to be aware of. Stay alert and you should be fine.`,
      responses: [{ text: 'Thank you for the warning.', nextNode: 'about' }],
    });

    nodes.push({
      id: 'interests',
      text: `There are several points of interest nearby. I'm sure you'll find something worth your time.`,
      responses: [{ text: 'I\'ll explore them. Thanks.', nextNode: 'about' }],
    });

    // Role-specific nodes
    if (role === 'quest-giver') {
      nodes.push({
        id: 'quests',
        text: `I do have something that needs doing. It requires someone with your particular skills.`,
        responses: [
          { text: 'Tell me more about this task.', nextNode: 'quest_details' },
          { text: 'Not right now, perhaps later.', nextNode: 'about' },
        ],
      });
      nodes.push({
        id: 'quest_details',
        text: `The task is important. I can offer you fair compensation for your efforts.`,
        responses: [
          { text: 'I accept.', nextNode: 'about' },
          { text: 'I need to think about it.', nextNode: 'about' },
        ],
      });
    }

    if (role === 'merchant') {
      nodes.push({
        id: 'trade',
        text: `${npc.name} displays their goods. "Take a look! I have quality items at fair prices."`,
        responses: [
          { text: 'Show me your weapons.', nextNode: 'weapons' },
          { text: 'Do you have any rare items?', nextNode: 'rare' },
          { text: 'Just browsing for now.', nextNode: 'about' },
        ],
      });
      nodes.push({
        id: 'weapons',
        text: `I have swords, axes, bows... all well-made and tested.`,
        responses: [{ text: 'I\'ll consider my options.', nextNode: 'trade' }],
      });
      nodes.push({
        id: 'rare',
        text: `Rare items? That depends on what you're willing to pay.`,
        responses: [{ text: 'I\'ll keep that in mind.', nextNode: 'trade' }],
      });
    }

    return nodes;
  }

  /**
   * Get default schedule based on role
   */
  private getDefaultScheduleForRole(role: string, location: string): NPCSchedule {
    const schedulesByRole: Record<string, NPCSchedule> = {
      'quest-giver': {
        morning: `Planning and preparation at ${location}`,
        afternoon: `Meeting with potential helpers at ${location}`,
        evening: `Research and correspondence at ${location}`,
        night: 'Rest',
      },
      merchant: {
        morning: `Setting up shop at ${location}`,
        afternoon: `Trading and sales at ${location}`,
        evening: `Inventory and accounting at ${location}`,
        night: 'Rest',
      },
      ally: {
        morning: `Training at ${location}`,
        afternoon: `Patrolling and helping at ${location}`,
        evening: `Planning and discussion at ${location}`,
        night: 'Rest',
      },
      enemy: {
        morning: `Plotting and scheming at ${location}`,
        afternoon: `Executing plans at ${location}`,
        evening: `Monitoring territory at ${location}`,
        night: 'Restless activities',
      },
      neutral: {
        morning: `Daily routines at ${location}`,
        afternoon: `Various activities at ${location}`,
        evening: `Social time at ${location}`,
        night: 'Rest',
      },
    };

    return schedulesByRole[role] ?? schedulesByRole.neutral;
  }

  /**
   * Get class-specific appearance details
   */
  private getClassAppearanceDetails(npcClass: string): string {
    const classDetails: Record<string, string> = {
      fighter: 'They wear well-maintained armor and carry themselves with military precision',
      wizard: 'They wear scholarly robes with arcane symbols and carry a well-worn spellbook',
      rogue: 'They wear practical leather gear and move with practiced stealth',
      cleric: 'They wear religious vestments and carry a holy symbol prominently',
      ranger: 'They wear practical outdoor gear and carry a longbow',
      paladin: 'They wear shining armor with religious insignia and radiate confidence',
      barbarian: 'They have a wild appearance with tribal markings and powerful build',
      bard: 'They wear colorful, fashionable clothes and carry a musical instrument',
      druid: 'They wear natural, earthy clothing and have a deep connection to nature',
      monk: 'They wear simple robes and move with fluid, practiced grace',
      sorcerer: 'They have an otherworldly presence and seem to shimmer with innate power',
      warlock: 'They have a dark, mysterious aura and eyes that seem to see beyond the mortal realm',
    };

    return classDetails[npcClass.toLowerCase()] ?? 'They carry themselves with purpose';
  }

  /**
   * Generate a fallback name when AI generation fails
   */
  private generateFallbackName(role: NPCRole): string {
    const firstNames = ['Aldric', 'Brianna', 'Cedric', 'Diana', 'Edmund', 'Fiona', 'Gregory', 'Helena'];
    const roleTitles: Record<NPCRole, string[]> = {
      'quest-giver': ['the Seeker', 'the Determined', 'the Resolute'],
      merchant: ['the Trader', 'the Merchant', 'the Shopkeeper'],
      ally: ['the Loyal', 'the Faithful', 'the Steadfast'],
      enemy: ['the Ruthless', 'the Cunning', 'the Dangerous'],
      neutral: ['the Observer', 'the Quiet', 'the Watchful'],
    };

    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const titles = roleTitles[role];
    const title = titles[Math.floor(Math.random() * titles.length)];

    return `${firstName} ${title}`;
  }
}

export default NPCGenerator;