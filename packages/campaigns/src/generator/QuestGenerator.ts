/**
 * QuestGenerator - AI-powered quest generation for campaigns
 *
 * Generates quest lines, chapters, objectives, rewards, and story progression
 * using the AIService for dynamic content creation.
 */

import { AIService } from '@mudnd/ai-service';
import {
  QuestLine,
  QuestObjective,
  QuestReward,
  QuestDifficulty,
  QuestType,
  QuestStatus,
  CampaignTone,
  CampaignTheme,
} from '../built-in/Campaign';

/**
 * Quest objective types
 */
export type QuestObjectiveType = 'kill' | 'fetch' | 'explore' | 'talk' | 'defend' | 'escort';

/**
 * Quest chapter within a quest line
 */
export interface QuestChapter {
  /** Unique chapter identifier */
  id: string;
  /** Chapter number in sequence */
  chapterNumber: number;
  /** Chapter name */
  name: string;
  /** Chapter description */
  description: string;
  /** Chapter objectives */
  objectives: QuestObjective[];
  /** Recommended level for this chapter */
  recommendedLevel: number;
  /** Story text for chapter introduction */
  introduction?: string;
  /** Story text for chapter completion */
  conclusion?: string;
}

/**
 * Story beat - narrative moments that can be triggered
 */
export interface StoryBeat {
  /** Unique beat identifier */
  id: string;
  /** Beat name */
  name: string;
  /** Beat description */
  description: string;
  /** Trigger condition for the beat */
  triggerCondition: string;
  /** Type of story beat */
  type: 'reveal' | 'consequence' | 'twist' | 'milestone' | 'climax';
  /** What the beat reveals or changes */
  effects?: string[];
  /** Related chapter ID (if applicable) */
  relatedChapterId?: string;
}

/**
 * Options for quest line generation
 */
export interface QuestGenerationOptions {
  /** Campaign tone */
  tone: CampaignTone;
  /** Campaign theme */
  theme: CampaignTheme;
  /** Quest type */
  type: QuestType;
  /** Minimum character level */
  minLevel: number;
  /** Maximum character level */
  maxLevel: number;
  /** NPCs involved in the quest */
  involvedNPCs: string[];
  /** Locations involved in the quest */
  locations: string[];
  /** Number of chapters (optional) */
  chapterCount?: number;
  /** Quest name hint (optional) */
  questNameHint?: string;
}

/**
 * Result of quest generation
 */
export interface QuestGenerationResult {
  /** The generated quest line */
  quest: QuestLine;
  /** Story beats for the quest */
  storyBeats: StoryBeat[];
  /** Recommended NPCs for this quest */
  recommendedNPCs: string[];
  /** Recommended locations for this quest */
  recommendedLocations: string[];
}

/**
 * Options for chapter generation
 */
export interface ChapterGenerationOptions {
  /** Quest context/description */
  questContext: string;
  /** Chapter number */
  chapterNumber: number;
  /** Campaign tone */
  tone: CampaignTone;
  /** Recommended level */
  recommendedLevel: number;
}

/**
 * Options for objective generation
 */
export interface ObjectiveGenerationOptions {
  /** Chapter context */
  chapterContext: string;
  /** Types of objectives to generate */
  types: QuestObjectiveType[];
  /** Target level for difficulty */
  level: number;
}

/**
 * Options for story beat generation
 */
export interface StoryBeatGenerationOptions {
  /** Chapter context */
  chapter: QuestChapter;
  /** Campaign tone */
  tone: CampaignTone;
  /** Beat types to include */
  beatTypes?: StoryBeat['type'][];
}

/**
 * QuestGenerator - Generates campaign quests using AI
 *
 * @example
 * ```typescript
 * const aiService = new AIService();
 * const generator = new QuestGenerator(aiService);
 *
 * const result = await generator.generateQuestLine({
 *   tone: 'heroic',
 *   theme: 'fantasy',
 *   type: 'main',
 *   minLevel: 1,
 *   maxLevel: 5,
 *   involvedNPCs: ['Mayor Thorin'],
 *   locations: ['Riverdale']
 * });
 * ```
 */
export class QuestGenerator {
  private aiService: AIService;

  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * Generate a complete quest line with all components
   *
   * @param options - Quest generation options
   * @returns Promise resolving to quest generation result
   */
  async generateQuestLine(options: QuestGenerationOptions): Promise<QuestGenerationResult> {
    const questId = this.generateQuestId(options.type);

    // Generate quest name
    const name = await this.suggestQuestName(options.theme, options.type);

    // Determine number of chapters
    const chapterCount = options.chapterCount ?? this.determineChapterCount(options.minLevel, options.maxLevel);

    // Generate chapters
    const chapters: QuestChapter[] = [];
    const allStoryBeats: StoryBeat[] = [];
    const allObjectives: QuestObjective[] = [];

    const levelRange = options.maxLevel - options.minLevel;
    const levelPerChapter = levelRange / chapterCount;

    for (let i = 0; i < chapterCount; i++) {
      const chapterLevel = Math.round(options.minLevel + levelPerChapter * i + levelPerChapter / 2);
      const chapter = await this.generateChapter({
        questContext: `Quest: ${name}, Type: ${options.type}, Theme: ${options.theme}`,
        chapterNumber: i + 1,
        tone: options.tone,
        recommendedLevel: chapterLevel,
      });
      chapters.push(chapter);
      allObjectives.push(...chapter.objectives);

      // Generate story beats for each chapter
      const beats = await this.generateStoryBeats({
        chapter,
        tone: options.tone,
      });
      allStoryBeats.push(...beats);
    }

    // Generate rewards
    const rewards = await this.generateRewards(
      Math.round((options.minLevel + options.maxLevel) / 2),
      options.type
    );

    // Calculate difficulty
    const difficulty = this.estimateDifficulty(allObjectives, Math.round((options.minLevel + options.maxLevel) / 2));

    // Generate hook and conclusion
    const questLine: QuestLine = {
      id: questId,
      name: options.questNameHint ?? name,
      type: options.type,
      status: 'available',
      description: await this.generateQuestDescription(options),
      objectives: allObjectives,
      rewards,
      difficulty,
      requiredLevel: options.minLevel,
      location: options.locations[0],
      questGiver: options.involvedNPCs[0],
      estimatedTime: chapterCount * 2, // ~2 hours per chapter
    };

    return {
      quest: questLine,
      storyBeats: allStoryBeats,
      recommendedNPCs: this.extractUniqueNPCs(allStoryBeats, options.involvedNPCs),
      recommendedLocations: this.extractUniqueLocations(chapters, options.locations),
    };
  }

  /**
   * Generate a specific chapter for a quest
   *
   * @param questContext - Context about the quest
   * @param chapterNumber - Chapter number in sequence
   * @param tone - Campaign tone
   * @returns Promise resolving to QuestChapter
   */
  async generateChapter(
    questContext: string,
    chapterNumber: number,
    tone: CampaignTone
  ): Promise<QuestChapter>;
  async generateChapter(options: ChapterGenerationOptions): Promise<QuestChapter>;
  async generateChapter(
    questContextOrOptions: string | ChapterGenerationOptions,
    chapterNumber?: number,
    tone?: CampaignTone
  ): Promise<QuestChapter> {
    let options: ChapterGenerationOptions;

    if (typeof questContextOrOptions === 'string') {
      options = {
        questContext: questContextOrOptions,
        chapterNumber: chapterNumber ?? 1,
        tone: tone ?? 'heroic',
        recommendedLevel: 1,
      };
    } else {
      options = questContextOrOptions;
    }

    const chapterId = `chapter_${Date.now()}_${options.chapterNumber}`;

    // Generate chapter name using AI
    const chapterName = await this.generateChapterName(options.questContext, options.chapterNumber, options.tone);

    // Generate objectives for this chapter
    const objectiveTypes: QuestObjectiveType[] = this.selectObjectiveTypes(options.chapterNumber);
    const objectives = await this.generateObjectives(
      `Chapter ${options.chapterNumber}: ${chapterName}. ${options.questContext}`,
      objectiveTypes
    );

    // Generate introduction and conclusion
    const introduction = await this.generateChapterIntro(options, chapterName);
    const conclusion = await this.generateChapterConclusion(options, chapterName);

    return {
      id: chapterId,
      chapterNumber: options.chapterNumber,
      name: chapterName,
      description: await this.generateChapterDescription(options, chapterName),
      objectives,
      recommendedLevel: options.recommendedLevel,
      introduction,
      conclusion,
    };
  }

  /**
   * Generate objectives for a chapter
   *
   * @param chapterContext - Context about the chapter
   * @param types - Types of objectives to generate
   * @returns Promise resolving to array of QuestObjective
   */
  async generateObjectives(chapterContext: string, types: QuestObjectiveType[]): Promise<QuestObjective[]>;
  async generateObjectives(options: ObjectiveGenerationOptions): Promise<QuestObjective[]>;
  async generateObjectives(
    chapterContextOrOptions: string | ObjectiveGenerationOptions,
    types?: QuestObjectiveType[]
  ): Promise<QuestObjective[]> {
    let options: ObjectiveGenerationOptions;

    if (typeof chapterContextOrOptions === 'string') {
      options = {
        chapterContext: chapterContextOrOptions,
        types: types ?? ['explore', 'talk'],
        level: 1,
      };
    } else {
      options = chapterContextOrOptions;
    }

    const objectives: QuestObjective[] = [];
    const objectiveDescriptions: Record<QuestObjectiveType, string[]> = {
      kill: [
        'Defeat the enemies guarding the area',
        'Eliminate the hostile creatures',
        'Slay the corrupted beast',
        'Clear out the monster den',
      ],
      fetch: [
        'Retrieve the lost artifact',
        'Collect the required items',
        'Find and return the stolen goods',
        'Obtain the rare ingredient',
      ],
      explore: [
        'Discover the hidden location',
        'Investigate the mysterious area',
        'Map the unknown territory',
        'Find the secret entrance',
      ],
      talk: [
        'Speak with the contact',
        'Gather information from the locals',
        'Negotiate with the faction leader',
        'Convince the witness to talk',
      ],
      defend: [
        'Protect the NPC from attack',
        'Hold the defensive position',
        'Guard the objective point',
        'Defend the settlement',
      ],
      escort: [
        'Guide the NPC to safety',
        'Escort the caravan to its destination',
        'Lead the refugees to shelter',
        'Accompany the VIP safely',
      ],
    };

    // Generate objectives based on selected types
    for (let i = 0; i < options.types.length; i++) {
      const type = options.types[i];
      const descriptions = objectiveDescriptions[type];
      const description = descriptions[Math.floor(Math.random() * descriptions.length)];

      objectives.push({
        id: `obj_${Date.now()}_${i}`,
        description: await this.customizeObjectiveDescription(description, options.chapterContext, type),
        completed: false,
        optional: i > 0 && Math.random() > 0.7, // First objective is never optional
        hints: await this.generateObjectiveHints(description, options.level),
      });
    }

    return objectives;
  }

  /**
   * Generate rewards for a quest
   *
   * @param level - Character level for scaling
   * @param questType - Type of quest
   * @returns Promise resolving to QuestReward
   */
  async generateRewards(level: number, questType: QuestType): Promise<QuestReward> {
    const baseRewards = this.calculateRewards(this.getDifficultyForLevel(level), level);

    // Adjust rewards based on quest type
    const typeMultipliers: Record<QuestType, number> = {
      main: 1.5,
      side: 1.0,
      optional: 0.75,
      hidden: 1.25,
    };

    const multiplier = typeMultipliers[questType];

    return {
      xp: Math.round(baseRewards.xp * multiplier),
      gold: Math.round(baseRewards.gold * multiplier),
      items: questType === 'main' ? this.generateRewardItems(level) : undefined,
    };
  }

  /**
   * Generate story beats for a chapter
   *
   * @param chapter - The chapter to generate beats for
   * @param tone - Campaign tone
   * @returns Promise resolving to array of StoryBeat
   */
  async generateStoryBeats(chapter: QuestChapter, tone: CampaignTone): Promise<StoryBeat[]>;
  async generateStoryBeats(options: StoryBeatGenerationOptions): Promise<StoryBeat[]>;
  async generateStoryBeats(
    chapterOrOptions: QuestChapter | StoryBeatGenerationOptions,
    tone?: CampaignTone
  ): Promise<StoryBeat[]> {
    let options: StoryBeatGenerationOptions;

    if ('chapterNumber' in chapterOrOptions) {
      options = {
        chapter: chapterOrOptions,
        tone: tone ?? 'heroic',
      };
    } else {
      options = chapterOrOptions;
    }

    const beats: StoryBeat[] = [];
    const beatTypes = options.beatTypes ?? ['reveal', 'milestone'];

    // Generate 1-2 story beats per chapter
    const numBeats = Math.min(beatTypes.length, Math.floor(Math.random() * 2) + 1);

    for (let i = 0; i < numBeats; i++) {
      const beatType = beatTypes[i % beatTypes.length];
      const beat = await this.generateSingleStoryBeat(options.chapter, beatType, options.tone);
      beats.push(beat);
    }

    return beats;
  }

  /**
   * Generate a quest hook - the introduction text
   *
   * @param quest - The quest to generate a hook for
   * @param tone - Campaign tone
   * @returns Promise resolving to hook text
   */
  async generateQuestHook(quest: QuestLine, tone: CampaignTone): Promise<string> {
    const hookTemplates: Record<CampaignTone, string[]> = {
      heroic: [
        `A call to adventure awaits! ${quest.questGiver ?? 'A mysterious figure'} seeks brave souls to ${quest.description.toLowerCase()}`,
        `Word spreads of a new opportunity for heroes. ${quest.name} promises glory and reward.`,
        `The realm needs champions. Will you answer the call of ${quest.name}?`,
      ],
      dark: [
        `Shadows grow longer as ${quest.questGiver ?? 'a hooded figure'} whispers of ${quest.name}.`,
        `In these troubled times, even the desperate seek aid. ${quest.description}`,
        `A grim task awaits those willing to face the darkness of ${quest.name}.`,
      ],
      mysterious: [
        `Strange tidings bring whispers of ${quest.name}. What secrets lie beneath?`,
        `${quest.questGiver ?? 'An enigmatic contact'} approaches with cryptic words about ${quest.name}.`,
        `The threads of fate intertwine around ${quest.name}. Will you pull them?`,
      ],
      whimsical: [
        `What luck! A most peculiar opportunity presents itself: ${quest.name}!`,
        `Adventure calls in the most unexpected way. ${quest.questGiver ?? 'Someone'} has quite the tale to share!`,
        `Oh, what fun awaits! ${quest.name} promises surprises at every turn.`,
      ],
      gritty: [
        `Another job, another coin. ${quest.name} pays well, they say.`,
        `The work is hard, but the pay is harder. ${quest.questGiver ?? 'The contract'} mentions ${quest.name}.`,
        `Nobody said it would be easy. ${quest.name} is worth the risk.`,
      ],
    };

    const templates = hookTemplates[tone];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Generate a quest conclusion text
   *
   * @param quest - The quest to generate a conclusion for
   * @param tone - Campaign tone
   * @returns Promise resolving to conclusion text
   */
  async generateQuestConclusion(quest: QuestLine, tone: CampaignTone): Promise<string> {
    const conclusionTemplates: Record<CampaignTone, string[]> = {
      heroic: [
        `Victory! ${quest.name} is complete. The realm is safer because of your valor.`,
        `Triumph echoes through the land as ${quest.name} reaches its conclusion. Songs will be sung of this day!`,
        `The forces of good prevail! ${quest.name} has been resolved thanks to your heroism.`,
      ],
      dark: [
        `The task is done, but at what cost? ${quest.name} leaves its mark on your soul.`,
        `Finished. ${quest.name} claimed its price. Perhaps some things are better left undone.`,
        `${quest.name} is resolved, but the shadows remember. This will have consequences.`,
      ],
      mysterious: [
        `The pieces fall into place. ${quest.name} concludes, but questions remain.`,
        `One mystery solved, but others emerge. ${quest.name} was merely the beginning.`,
        `The veil parts slightly. ${quest.name} has ended, revealing deeper truths.`,
      ],
      whimsical: [
        `What a splendid adventure! ${quest.name} concludes with joy and wonder!`,
        `All's well that ends well! ${quest.name} finishes with a flourish!`,
        `How delightful! ${quest.name} is complete, leaving smiles all around!`,
      ],
      gritty: [
        `The job's done. ${quest.name} paid out, and that's what matters.`,
        `Another day, another completed contract. ${quest.name} is finished.`,
        `Survived and paid. ${quest.name} is done. Time to move on.`,
      ],
    };

    const templates = conclusionTemplates[tone];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Suggest a quest name based on theme and type
   *
   * @param theme - Campaign theme
   * @param type - Quest type
   * @returns Promise resolving to suggested quest name
   */
  async suggestQuestName(theme: CampaignTheme, type: string): Promise<string> {
    const nameTemplates: Record<CampaignTheme, Record<string, string[]>> = {
      fantasy: {
        main: ['The Dragon\'s Legacy', 'Shadows of the Crown', 'The Last Artifact', 'Rise of the Fallen'],
        side: ['Lost Heirloom', 'The Missing Merchant', 'Goblin Troubles', 'The Haunted Mill'],
        optional: ['The Forgotten Tomb', 'Whispers in the Woods', 'The Duelist\'s Challenge'],
        hidden: ['The Secret Society', 'Beneath the Surface', 'The Double Agent'],
      },
      horror: {
        main: ['The Crimson Curse', 'Whispers from Beyond', 'The Hollow Ones', 'Nightmare\'s End'],
        side: ['The Vanishing Village', 'Shadows in the Mist', 'The Cursed Heirloom'],
        optional: ['The Seance', 'Midnight Visitor', 'The Abandoned Manor'],
        hidden: ['The Cult\'s Secret', 'The Dark Passenger', 'What Lurks Below'],
      },
      'sci-fi': {
        main: ['The Quantum Paradox', 'Rogue AI Protocol', 'The Last Starship', 'Galactic Convergence'],
        side: ['Cargo Run Alpha', 'Station Maintenance', 'The Derelict Signal'],
        optional: ['The AI\'s Request', 'Hidden Cache', 'The Time Anomaly'],
        hidden: ['The Conspiracy', 'Double Agent Protocol', 'The Hidden Fleet'],
      },
      'post-apocalyptic': {
        main: ['The Last Hope', 'Water Wars', 'The Sanctuary Quest', 'Rebuilding Tomorrow'],
        side: ['Supply Run', 'The Lost Cache', 'Raiders\' Bane'],
        optional: ['The Old World Ruins', 'A Mysterious Signal', 'The Lone Survivor'],
        hidden: ['The Underground Network', 'The Government Remnant', 'Secret Technology'],
      },
      steampunk: {
        main: ['The Clockwork Conspiracy', 'The Airship Armada', 'The Inventor\'s Legacy', 'Steam and Steel'],
        side: ['Gearbox Maintenance', 'The Missing Blueprint', 'Airship Cargo Run'],
        optional: ['The Automaton Tournament', 'The Exposition Mystery', 'Underground Market'],
        hidden: ['The Guild\'s Secret', 'The Master Artificer', 'Cogwork Shadows'],
      },
      pirate: {
        main: ['The Treasure of Skull Island', 'The Kraken\'s Curse', 'The Pirate King\'s Legacy', 'The Seven Seas'],
        side: ['The Smuggler\'s Run', 'Mutiny on the Bounty', 'The Lost Galleon'],
        optional: ['The Mermaid\'s Song', 'Davy Jones\' Locker', 'The Hidden Cove'],
        hidden: ['The Pirate Code', 'The Double Cross', 'The Navy Spy'],
      },
    };

    const templates = nameTemplates[theme]?.[type] ?? nameTemplates.fantasy[type] ?? nameTemplates.fantasy.main;
    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Estimate difficulty based on objectives and level
   *
   * @param objectives - Array of objectives
   * @param level - Character level
   * @returns Difficulty rating
   */
  estimateDifficulty(objectives: QuestObjective[], level: number): QuestDifficulty {
    const baseDifficulty = this.getDifficultyForLevel(level);
    const objectiveCount = objectives.length;
    const optionalCount = objectives.filter((o) => o.optional).length;

    // More objectives = harder
    // More optional objectives = slightly easier (flexibility)
    const score = objectiveCount - optionalCount * 0.5;

    if (score <= 2) return 'easy';
    if (score <= 4) return 'medium';
    if (score <= 6) return 'hard';
    return 'deadly';
  }

  /**
   * Calculate rewards based on difficulty and level
   *
   * @param difficulty - Difficulty rating
   * @param level - Character level
   * @returns Quest reward structure
   */
  calculateRewards(difficulty: string, level: number): QuestReward {
    const difficultyMultipliers: Record<string, number> = {
      easy: 1.0,
      medium: 1.5,
      hard: 2.0,
      deadly: 3.0,
    };

    const multiplier = difficultyMultipliers[difficulty] ?? 1.0;

    // Base XP and gold scale with level
    const baseXP = 100 * level;
    const baseGold = 50 * level;

    return {
      xp: Math.round(baseXP * multiplier),
      gold: Math.round(baseGold * multiplier),
    };
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Generate a unique quest ID
   */
  private generateQuestId(type: QuestType): string {
    const timestamp = Date.now().toString(36);
    const typePart = type.substring(0, 4);
    const randomPart = Math.random().toString(36).substring(2, 8);
    return `quest_${typePart}_${timestamp}_${randomPart}`;
  }

  /**
   * Determine chapter count based on level range
   */
  private determineChapterCount(minLevel: number, maxLevel: number): number {
    const levelRange = maxLevel - minLevel;
    if (levelRange <= 3) return 2;
    if (levelRange <= 6) return 3;
    if (levelRange <= 10) return 4;
    return 5;
  }

  /**
   * Get difficulty based on level
   */
  private getDifficultyForLevel(level: number): QuestDifficulty {
    if (level <= 4) return 'easy';
    if (level <= 10) return 'medium';
    if (level <= 16) return 'hard';
    return 'deadly';
  }

  /**
   * Generate quest description
   */
  private async generateQuestDescription(options: QuestGenerationOptions): Promise<string> {
    const typeDescriptions: Record<QuestType, string> = {
      main: 'A pivotal quest that shapes the fate of the realm.',
      side: 'An additional task that offers valuable rewards.',
      optional: 'An optional challenge for those seeking extra glory.',
      hidden: 'A secret undertaking known only to a select few.',
    };

    const baseDescription = typeDescriptions[options.type];
    return `${baseDescription} Set in ${options.locations[0] ?? 'a mysterious location'}, involving ${options.involvedNPCs[0] ?? 'unknown figures'}.`;
  }

  /**
   * Generate chapter name
   */
  private async generateChapterName(questContext: string, chapterNumber: number, tone: CampaignTone): Promise<string> {
    const chapterNames: Record<CampaignTone, string[]> = {
      heroic: ['The Beginning', 'Rising Action', 'The Challenge', 'The Turning Point', 'Triumphant Finale'],
      dark: ['Dark Omens', 'Growing Shadows', 'The Abyss', 'Descent', 'The Final Darkness'],
      mysterious: ['First Clues', 'Deeper Mystery', 'Revelations', 'The Hidden Truth', 'Answers'],
      whimsical: ['A Curious Start', 'Delightful Discoveries', 'The Puzzle Pieces', 'Almost There!', 'The Grand Finale'],
      gritty: ['The Job', 'Complications', 'Getting Paid', 'Loose Ends', 'Final Payoff'],
    };

    const names = chapterNames[tone];
    return names[Math.min(chapterNumber - 1, names.length - 1)];
  }

  /**
   * Generate chapter description
   */
  private async generateChapterDescription(options: ChapterGenerationOptions, chapterName: string): Promise<string> {
    return `Chapter ${options.chapterNumber}: ${chapterName}. Recommended for level ${options.recommendedLevel} adventurers.`;
  }

  /**
   * Generate chapter introduction
   */
  private async generateChapterIntro(options: ChapterGenerationOptions, chapterName: string): Promise<string> {
    return `As you begin ${chapterName}, a new chapter of your adventure unfolds...`;
  }

  /**
   * Generate chapter conclusion
   */
  private async generateChapterConclusion(options: ChapterGenerationOptions, chapterName: string): Promise<string> {
    return `With ${chapterName} complete, you have grown in experience and wisdom.`;
  }

  /**
   * Select objective types for a chapter
   */
  private selectObjectiveTypes(chapterNumber: number): QuestObjectiveType[] {
    // Early chapters: exploration and talk
    // Middle chapters: mixed
    // Late chapters: combat and defend

    if (chapterNumber === 1) {
      return ['explore', 'talk'];
    }

    if (chapterNumber === 2) {
      return ['explore', 'fetch', 'talk'];
    }

    if (chapterNumber >= 3) {
      const combatTypes: QuestObjectiveType[] = ['kill', 'defend', 'escort'];
      const supportTypes: QuestObjectiveType[] = ['fetch', 'explore', 'talk'];

      // Mix combat and support objectives
      const selected: QuestObjectiveType[] = [];
      selected.push(combatTypes[Math.floor(Math.random() * combatTypes.length)]);
      selected.push(supportTypes[Math.floor(Math.random() * supportTypes.length)]);

      // Add one more random objective
      const allTypes: QuestObjectiveType[] = [...combatTypes, ...supportTypes];
      selected.push(allTypes[Math.floor(Math.random() * allTypes.length)]);

      return selected;
    }

    return ['explore', 'talk'];
  }

  /**
   * Customize objective description based on context
   */
  private async customizeObjectiveDescription(
    baseDescription: string,
    context: string,
    type: QuestObjectiveType
  ): Promise<string> {
    // In a real implementation, this would use AI to customize the description
    // For now, return the base description
    return baseDescription;
  }

  /**
   * Generate hints for an objective
   */
  private async generateObjectiveHints(description: string, level: number): Promise<string[]> {
    const hints: string[] = [];

    // Generate context-appropriate hints
    hints.push('Investigate the area thoroughly.');
    hints.push('Talk to locals for additional information.');
    hints.push('Consider your resources before proceeding.');

    return hints;
  }

  /**
   * Generate reward items for a quest
   */
  private generateRewardItems(level: number): string[] {
    const items: string[] = [];

    // Scale items with level
    if (level <= 5) {
      items.push('Potion of Healing');
      items.push('Minor Magic Item');
    } else if (level <= 10) {
      items.push('Potion of Greater Healing');
      items.push('Uncommon Magic Item');
    } else {
      items.push('Potion of Superior Healing');
      items.push('Rare Magic Item');
    }

    return items;
  }

  /**
   * Generate a single story beat
   */
  private async generateSingleStoryBeat(
    chapter: QuestChapter,
    beatType: StoryBeat['type'],
    tone: CampaignTone
  ): Promise<StoryBeat> {
    const beatDescriptions: Record<StoryBeat['type'], Record<CampaignTone, string[]>> = {
      reveal: {
        heroic: ['The truth behind the quest is revealed!', 'A hidden ally emerges from the shadows.'],
        dark: ['The horrible truth cannot be unseen.', 'What you feared most is confirmed.'],
        mysterious: ['The puzzle pieces finally align.', 'A secret long buried comes to light.'],
        whimsical: ['What a delightful discovery!', 'The most unexpected thing happens!'],
        gritty: ['The facts finally add up.', 'Now you know the real story.'],
      },
      consequence: {
        heroic: ['Your actions have inspired others to act!', 'The tide turns in your favor.'],
        dark: ['The cost of your choices becomes clear.', 'Consequences ripple outward.'],
        mysterious: ['Events have been set in motion.', 'The web of fate grows more complex.'],
        whimsical: ['Everything works out perfectly!', 'A happy consequence emerges!'],
        gritty: ['The fallout is immediate and costly.', 'You\'ll be dealing with this for a while.'],
      },
      twist: {
        heroic: ['An unexpected ally becomes an enemy!', 'The real villain is revealed!'],
        dark: ['Your ally was the traitor all along.', 'Nothing was as it seemed.'],
        mysterious: ['The obvious answer was wrong all along.', 'A new perspective changes everything.'],
        whimsical: ['Plot twist! And it\'s wonderful!', 'Surprise! But a good surprise!'],
        gritty: ['The job was a setup from the start.', 'You were played from day one.'],
      },
      milestone: {
        heroic: ['A major victory is achieved!', 'Progress toward the goal is made.'],
        dark: ['A small victory, at great cost.', 'You survive to fight another day.'],
        mysterious: ['One mystery solved, many remain.', 'A significant piece of the puzzle.'],
        whimsical: ['Hooray! You did it!', 'A wonderful milestone reached!'],
        gritty: ['One step closer to getting paid.', 'At least that part is done.'],
      },
      climax: {
        heroic: ['The final confrontation awaits!', 'Everything has led to this moment!'],
        dark: ['The darkness must be faced.', 'The ultimate test is here.'],
        mysterious: ['All threads converge at last.', 'The final mystery unfolds.'],
        whimsical: ['The grand finale begins!', 'Time for the big finish!'],
        gritty: ['Time to finish the job.', 'The final showdown approaches.'],
      },
    };

    const descriptions = beatDescriptions[beatType][tone];
    const description = descriptions[Math.floor(Math.random() * descriptions.length)];

    return {
      id: `beat_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      name: `${beatType.charAt(0).toUpperCase() + beatType.slice(1)} Beat`,
      description,
      triggerCondition: `Complete chapter ${chapter.chapterNumber}`,
      type: beatType,
      effects: this.generateBeatEffects(beatType),
      relatedChapterId: chapter.id,
    };
  }

  /**
   * Generate effects for a story beat
   */
  private generateBeatEffects(beatType: StoryBeat['type']): string[] {
    const effects: Record<StoryBeat['type'], string[]> = {
      reveal: ['New location unlocked', 'New NPC available', 'Quest updated'],
      consequence: ['World state changed', 'NPC attitude shifted', 'New threat emerges'],
      twist: ['Enemy revealed', 'Ally compromised', 'Objective changed'],
      milestone: ['Experience gained', 'Reward available', 'Next chapter unlocked'],
      climax: ['Boss encounter available', 'Final decision required', 'Campaign conclusion'],
    };

    return effects[beatType];
  }

  /**
   * Extract unique NPCs from story beats and provided list
   */
  private extractUniqueNPCs(beats: StoryBeat[], existingNPCs: string[]): string[] {
    const npcs = new Set<string>(existingNPCs);
    // In a full implementation, we'd extract NPCs from beat effects
    return Array.from(npcs);
  }

  /**
   * Extract unique locations from chapters and provided list
   */
  private extractUniqueLocations(chapters: QuestChapter[], existingLocations: string[]): string[] {
    const locations = new Set<string>(existingLocations);
    // In a full implementation, we'd extract locations from chapter descriptions
    return Array.from(locations);
  }
}

export default QuestGenerator;