/**
 * NPCGenerator - Generates NPC personalities and dialogue responses
 *
 * Uses the OllamaClient and PromptBuilder to create rich NPC personalities
 * and maintain character-consistent dialogue throughout conversations.
 */

import { OllamaClient, ChatMessage } from '../client/OllamaClient.js';
import { PromptBuilder } from '../client/PromptBuilder.js';
import {
  NPC_PERSONALITY_TEMPLATE,
  NPC_DIALOGUE_TEMPLATE,
  NPC_INTRODUCTION_TEMPLATE,
} from '../prompts/templates/npc.js';

/**
 * Context for generating NPC personalities
 */
export interface NPCContext {
  /** NPC name */
  name: string;
  /** NPC race (e.g., human, elf, dwarf) */
  race: string;
  /** NPC role in the world */
  role: 'merchant' | 'quest-giver' | 'enemy' | 'neutral' | 'ally';
  /** Optional personality description */
  personality?: string;
  /** NPC's current mood */
  mood?: 'friendly' | 'neutral' | 'hostile' | 'suspicious';
  /** Where the NPC is currently located */
  currentLocation?: string;
  /** Quest-related context if applicable */
  questContext?: string;
  /** NPC's backstory */
  backstory?: string;
  /** NPC's faction affiliation */
  faction?: string;
  /** Alignment hint for the NPC */
  alignmentHint?: string;
}

/**
 * Options for generating NPC dialogue
 */
export interface NPCDialogueOptions {
  /** The NPC to generate dialogue for */
  npc: NPCContext;
  /** The player's input message */
  playerInput: string;
  /** Previous conversation messages for context */
  conversationHistory?: ChatMessage[];
  /** Topics the NPC knows about */
  knowledgeTopics?: string[];
  /** Relationship status with the player */
  relationship?: string;
}

/**
 * Result of generating an NPC personality
 */
export interface NPCPersonalityResult {
  /** NPC name */
  name: string;
  /** Generated personality description */
  personality: string;
  /** Voice and speaking style */
  voiceStyle: string;
  /** NPC's motivations */
  motivations: string[];
  /** Memorable quirks */
  quirks: string[];
}

/**
 * NPCGenerator - Generates NPC personalities and dialogue responses
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([NPC_PERSONALITY_TEMPLATE, NPC_DIALOGUE_TEMPLATE]);
 * const generator = new NPCGenerator(client, builder);
 *
 * // Generate personality
 * const personality = await generator.generatePersonality({
 *   name: 'Grimjaw',
 *   race: 'dwarf',
 *   role: 'merchant',
 *   currentLocation: 'The Rusty Tankard'
 * });
 *
 * // Generate dialogue
 * const dialogue = await generator.generateDialogue({
 *   npc: { name: 'Grimjaw', race: 'dwarf', role: 'merchant' },
 *   playerInput: 'What do you have for sale?'
 * });
 * ```
 */
export class NPCGenerator {
  private client: OllamaClient;
  private builder: PromptBuilder;

  constructor(client: OllamaClient, builder: PromptBuilder) {
    this.client = client;
    this.builder = builder;
  }

  /**
   * Generate a personality profile for an NPC
   *
   * @param context - NPC context including name, race, role, etc.
   * @param model - Model to use for generation (default: 'llama2')
   * @returns Generated personality result
   */
  async generatePersonality(
    context: NPCContext,
    model: string = 'llama2'
  ): Promise<NPCPersonalityResult> {
    // Build the prompt using the template
    const { system, prompt } = this.builder.build({
      templateId: NPC_PERSONALITY_TEMPLATE.id,
      variables: {
        name: context.name,
        role: context.role,
        race: context.race,
        location: context.currentLocation ?? 'unknown',
        faction: context.faction,
        alignmentHint: context.alignmentHint,
      },
    });

    try {
      // Generate response using the LLM
      const response = await this.client.generate({
        model,
        prompt,
        system,
        options: {
          temperature: 0.8, // Higher temperature for creative personalities
        },
      });

      // Parse the generated response
      return this.parsePersonalityResponse(context.name, response.response);
    } catch (error) {
      // Provide a fallback personality on error
      return this.getFallbackPersonality(context);
    }
  }

  /**
   * Generate dialogue for an NPC responding to a player
   *
   * @param options - Dialogue options including NPC context and player input
   * @param model - Model to use for generation (default: 'llama2')
   * @returns Generated dialogue response
   */
  async generateDialogue(
    options: NPCDialogueOptions,
    model: string = 'llama2'
  ): Promise<string> {
    // Build the prompt using the dialogue template
    const { system, prompt } = this.builder.build({
      templateId: NPC_DIALOGUE_TEMPLATE.id,
      variables: {
        npcName: options.npc.name,
        npcRole: options.npc.role,
        personality: options.npc.personality ?? 'neutral',
        mood: options.npc.mood ?? 'neutral',
        playerMessage: options.playerInput,
        knowledgeTopics: options.knowledgeTopics?.join(', '),
        relationship: options.relationship,
      },
    });

    // Build conversation messages
    const messages: ChatMessage[] = [
      { role: 'system', content: system },
    ];

    // Add conversation history if provided
    if (options.conversationHistory && options.conversationHistory.length > 0) {
      messages.push(...options.conversationHistory);
    }

    // Add the current player message
    messages.push({ role: 'user', content: prompt });

    try {
      // Generate chat response
      const response = await this.client.chat({
        model,
        messages,
        options: {
          temperature: 0.7, // Moderate temperature for natural dialogue
        },
      });

      return response.message.content;
    } catch (error) {
      // Provide a fallback response on error
      return this.getFallbackDialogue(options);
    }
  }

  /**
   * Generate an introduction for an NPC when first encountered
   *
   * @param npc - NPC context
   * @param model - Model to use for generation (default: 'llama2')
   * @returns Generated introduction description
   */
  async generateIntroduction(
    npc: NPCContext,
    model: string = 'llama2'
  ): Promise<string> {
    // Build the prompt using the introduction template
    const { system, prompt } = this.builder.build({
      templateId: NPC_INTRODUCTION_TEMPLATE.id,
      variables: {
        name: npc.name,
        role: npc.role,
        race: npc.race,
        personality: npc.personality ?? 'unknown',
        location: npc.currentLocation ?? 'unknown',
        notableFeatures: npc.backstory,
        doing: undefined,
      },
    });

    try {
      // Generate response using the LLM
      const response = await this.client.generate({
        model,
        prompt,
        system,
        options: {
          temperature: 0.8, // Higher temperature for creative introductions
        },
      });

      return response.response.trim();
    } catch (error) {
      // Provide a fallback introduction on error
      return this.getFallbackIntroduction(npc);
    }
  }

  /**
   * Parse the personality response from the LLM
   */
  private parsePersonalityResponse(name: string, response: string): NPCPersonalityResult {
    // Default values
    const result: NPCPersonalityResult = {
      name,
      personality: '',
      voiceStyle: '',
      motivations: [],
      quirks: [],
    };

    // Extract sections from the response
    const coreTraitsMatch = response.match(/\*\*Core Traits?:\*\*\s*(.+?)(?=\n\*\*|$)/s);
    const mannerismsMatch = response.match(/\*\*Mannerisms?:\*\*\s*(.+?)(?=\n\*\*|$)/s);
    const motivationsMatch = response.match(/\*\*Motivations?:\*\*\s*(.+?)(?=\n\*\*|$)/s);
    const attitudeMatch = response.match(/\*\*Attitude:\*\*\s*(.+?)(?=\n\*\*|$)/s);
    const quirkMatch = response.match(/\*\*Quirk:\*\*\s*(.+?)(?=\n\*\*|$)/s);

    // Build the personality string
    const traits: string[] = [];
    if (coreTraitsMatch) {
      traits.push(coreTraitsMatch[1].trim());
    }
    if (attitudeMatch) {
      traits.push(`Attitude: ${attitudeMatch[1].trim()}`);
    }
    result.personality = traits.join('. ');

    // Extract voice style from mannerisms
    if (mannerismsMatch) {
      result.voiceStyle = mannerismsMatch[1].trim();
    }

    // Extract motivations
    if (motivationsMatch) {
      result.motivations = motivationsMatch[1]
        .split(/[,.]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    }

    // Extract quirks
    if (quirkMatch) {
      result.quirks = [quirkMatch[1].trim()];
    }

    // If parsing failed, use the whole response as personality
    if (!result.personality && response.trim()) {
      result.personality = response.trim();
    }

    return result;
  }

  /**
   * Get a fallback personality when LLM generation fails
   */
  private getFallbackPersonality(context: NPCContext): NPCPersonalityResult {
    const rolePersonalities: Record<string, string> = {
      merchant: 'practical and transactional, always looking for a good deal',
      'quest-giver': 'eager to share information and recruit help',
      enemy: 'hostile and confrontational',
      neutral: 'cautious and reserved',
      ally: 'helpful and supportive',
    };

    const roleVoices: Record<string, string> = {
      merchant: 'speaks in a friendly but business-like tone',
      'quest-giver': 'speaks with enthusiasm and purpose',
      enemy: 'speaks with hostility and contempt',
      neutral: 'speaks quietly and carefully',
      ally: 'speaks warmly and encouragingly',
    };

    return {
      name: context.name,
      personality: rolePersonalities[context.role] ?? 'neutral demeanor',
      voiceStyle: roleVoices[context.role] ?? 'speaks plainly',
      motivations: [`Survive in ${context.currentLocation ?? 'the world'}`],
      quirks: ['Has a distinctive habit'],
    };
  }

  /**
   * Get a fallback dialogue response when LLM generation fails
   */
  private getFallbackDialogue(options: NPCDialogueOptions): string {
    const { npc } = options;

    // Simple fallback based on role and mood
    const moodPrefixes: Record<string, string> = {
      friendly: '*smiles warmly*',
      neutral: '*nods*',
      hostile: '*glowers*',
      suspicious: '*eyes you warily*',
    };

    const roleResponses: Record<string, string[]> = {
      merchant: [
        "What can I get for you today?",
        "Looking to buy or sell?",
        "I've got the finest wares in town.",
      ],
      'quest-giver': [
        "Ah, an adventurer! I might have some work for you.",
        "I've been waiting for someone like you.",
        "There's something you could help me with...",
      ],
      enemy: [
        "You shouldn't be here.",
        "Leave now, or suffer the consequences.",
        "I've been waiting for this moment.",
      ],
      neutral: [
        "Hello.",
        "Can I help you with something?",
        "I'm busy at the moment.",
      ],
      ally: [
        "Good to see you again!",
        "How can I help?",
        "Anything you need, just ask.",
      ],
    };

    const moodPrefix = moodPrefixes[npc.mood ?? 'neutral'] ?? '';
    const responses = roleResponses[npc.role] ?? roleResponses['neutral'];
    const randomResponse = responses[Math.floor(Math.random() * responses.length)];

    return `${moodPrefix} ${randomResponse}`;
  }

  /**
   * Get a fallback introduction when LLM generation fails
   */
  private getFallbackIntroduction(npc: NPCContext): string {
    const roleDescriptions: Record<string, string> = {
      merchant: 'A shopkeeper stands behind their counter, ready to make a deal.',
      'quest-giver': 'An important-looking figure catches your eye.',
      enemy: 'A dangerous-looking figure stands before you.',
      neutral: 'Someone is here, going about their business.',
      ally: 'A friendly face waves in your direction.',
    };

    const description = roleDescriptions[npc.role] ?? 'A figure stands before you.';
    const location = npc.currentLocation ? ` in ${npc.currentLocation}` : '';

    return `${npc.name} the ${npc.race} ${npc.role}${location}. ${description}`;
  }
}

export default NPCGenerator;