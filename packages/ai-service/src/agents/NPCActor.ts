/**
 * NPCActor - Act as NPC in dialogue
 *
 * Maintains character voice, reacts to player actions,
 * and advances plot through dialogue.
 */

import { OllamaClient, ChatMessage } from '../client/OllamaClient.js';
import { PromptBuilder } from '../client/PromptBuilder.js';
import { NPC_DIALOGUE_TEMPLATE, NPC_INTRODUCTION_TEMPLATE } from '../prompts/templates/npc.js';
import { NPCContext } from '../generators/NPCGenerator.js';

/**
 * Options for NPCActor respond method
 */
export interface NPCActorOptions {
  /** NPC context */
  npc: NPCContext;
  /** Conversation history */
  conversationHistory: ChatMessage[];
  /** World context for grounding responses */
  worldContext?: string;
  /** Player's current mood */
  playerMood?: 'friendly' | 'neutral' | 'hostile';
}

/**
 * Response from NPC dialogue generation
 */
export interface NPCResponse {
  /** The dialogue text */
  dialogue: string;
  /** Optional action the NPC takes */
  action?: string;
  /** NPC's resulting mood */
  mood?: 'friendly' | 'neutral' | 'hostile' | 'suspicious';
  /** Quest identifier if the NPC offers a quest */
  questOffered?: string;
  /** Information given to the player */
  informationGiven?: string[];
}

/**
 * Options for generating NPC reactions
 */
export interface NPCReactionOptions {
  /** NPC context */
  npc: NPCContext;
  /** The event that occurred */
  event: string;
  /** World context */
  worldContext?: string;
}

/**
 * NPCActor - Manages NPC dialogue and reactions
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([NPC_DIALOGUE_TEMPLATE]);
 * const actor = new NPCActor(client, builder);
 *
 * const response = await actor.respond('Hello, traveler!', {
 *   npc: { name: 'Grimjaw', race: 'dwarf', role: 'merchant' },
 *   conversationHistory: []
 * });
 * ```
 */
export class NPCActor {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private defaultModel: string;

  /**
   * Create a new NPCActor
   *
   * @param client - OllamaClient for LLM requests
   * @param builder - PromptBuilder for template management
   * @param defaultModel - Default model to use (defaults to 'llama3.2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, defaultModel?: string) {
    this.client = client;
    this.builder = builder;
    this.defaultModel = defaultModel ?? 'llama3.2';

    // Ensure the dialogue template is registered
    if (!this.builder.hasTemplate('npc-dialogue')) {
      this.builder.addTemplate(NPC_DIALOGUE_TEMPLATE);
    }
  }

  /**
   * Generate a response from the NPC to player input
   *
   * @param playerInput - What the player said/did
   * @param options - NPCActor options
   * @returns NPC response with dialogue and optional actions
   */
  async respond(playerInput: string, options: NPCActorOptions): Promise<NPCResponse> {
    const { npc, conversationHistory, playerMood } = options;

    // Build the prompt using the dialogue template
    const variables: Record<string, unknown> = {
      npcName: npc.name,
      npcRole: npc.role,
      personality: npc.personality ?? this.getDefaultPersonality(npc),
      mood: npc.mood ?? 'neutral',
      playerMessage: playerInput,
      knowledgeTopics: npc.questContext ? [npc.questContext] : undefined,
      relationship: playerMood ? `${playerMood} player` : undefined,
    };

    const { system, prompt } = this.builder.build({
      templateId: 'npc-dialogue',
      variables,
    });

    // Build messages for chat request
    const messages: ChatMessage[] = [
      { role: 'system', content: system },
    ];

    // Add conversation history
    for (const msg of conversationHistory) {
      messages.push(msg);
    }

    // Add the current prompt
    messages.push({ role: 'user', content: prompt });

    try {
      const response = await this.client.chat({
        model: this.defaultModel,
        messages,
        options: {
          temperature: 0.7,
          top_p: 0.9,
        },
      });

      // Parse the response to extract dialogue and metadata
      return this.parseResponse(response.message.content, npc);
    } catch (error) {
      throw new Error(`Failed to generate NPC response: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Initialize dialogue with an NPC (greeting)
   *
   * @param npc - NPC context
   * @returns Initial greeting dialogue
   */
  async initializeDialogue(npc: NPCContext): Promise<string> {
    const variables: Record<string, unknown> = {
      name: npc.name,
      role: npc.role,
      race: npc.race,
      personality: npc.personality ?? this.getDefaultPersonality(npc),
      location: npc.currentLocation ?? 'an unknown location',
      notableFeatures: this.getNotableFeatures(npc),
      doing: this.getDefaultActivity(npc),
    };

    // Ensure we have the introduction template
    if (!this.builder.hasTemplate('npc-introduction')) {
      this.builder.addTemplate(NPC_INTRODUCTION_TEMPLATE);
    }

    const { system, prompt } = this.builder.build({
      templateId: 'npc-introduction',
      variables,
    });

    try {
      const response = await this.client.chat({
        model: this.defaultModel,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        options: {
          temperature: 0.8,
          top_p: 0.9,
        },
      });

      return response.message.content.trim();
    } catch (error) {
      throw new Error(`Failed to initialize dialogue: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Generate a farewell message from an NPC
   *
   * @param npc - NPC context
   * @returns Farewell dialogue
   */
  async generateFarewell(npc: NPCContext): Promise<string> {
    const systemPrompt = `You are a D&D dungeon master roleplaying NPCs. Generate a brief farewell message for the NPC ${npc.name} (${npc.role}). Keep it in character and concise (1-2 sentences).`;

    const userPrompt = `Generate a farewell message for:
NPC: ${npc.name} (${npc.role})
Race: ${npc.race}
Personality: ${npc.personality ?? 'neutral'}
Mood: ${npc.mood ?? 'neutral'}

The farewell should:
- Be in character
- Match their personality and current mood
- Be brief (1-2 sentences)`;

    try {
      const response = await this.client.chat({
        model: this.defaultModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        options: {
          temperature: 0.7,
          top_p: 0.9,
        },
      });

      return response.message.content.trim();
    } catch (error) {
      throw new Error(`Failed to generate farewell: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Generate a reaction from the NPC to an event
   *
   * @param npc - NPC context
   * @param event - The event that occurred
   * @param worldContext - Optional world context
   * @returns NPC's reaction dialogue
   */
  async generateReaction(npc: NPCContext, event: string, worldContext?: string): Promise<string> {
    const systemPrompt = `You are a D&D dungeon master roleplaying NPCs reacting to events in the world. Generate an in-character reaction that reflects the NPC's personality.`;

    let userPrompt = `Generate a reaction for:
NPC: ${npc.name} (${npc.role})
Race: ${npc.race}
Personality: ${npc.personality ?? 'neutral'}
Current mood: ${npc.mood ?? 'neutral'}
Event that occurred: ${event}`;

    if (worldContext) {
      userPrompt += `\nWorld context: ${worldContext}`;
    }

    userPrompt += `\n\nThe reaction should:
- Be in character and reflect their personality
- Be appropriate to the event
- Include any dialogue or actions
- Be concise (1-3 sentences)`;

    try {
      const response = await this.client.chat({
        model: this.defaultModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        options: {
          temperature: 0.7,
          top_p: 0.9,
        },
      });

      return response.message.content.trim();
    } catch (error) {
      throw new Error(`Failed to generate reaction: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Parse the raw LLM response into structured NPCResponse
   */
  private parseResponse(content: string, npc: NPCContext): NPCResponse {
    const response: NPCResponse = {
      dialogue: content.trim(),
      mood: npc.mood,
    };

    // Extract action if present (e.g., *draws sword*)
    const actionMatch = content.match(/\*([^*]+)\*/);
    if (actionMatch) {
      response.action = actionMatch[1];
    }

    // Detect quest offers (simple pattern matching)
    const questPatterns = [
      /i (?:have )?(?:a |an )?(?:quest|mission|task|job) (?:for )?you/i,
      /will you help me (?:with |find |retrieve )?/i,
      /i need (?:your )?help/i,
    ];

    for (const pattern of questPatterns) {
      if (pattern.test(content)) {
        response.questOffered = `${npc.name}'s quest`;
        break;
      }
    }

    // Detect information given (key phrases, locations, names)
    const infoPatterns = [
      /(?:heard about|there's|there is|you can find|look for)\s+([^.]+)/gi,
      /(?:go to|visit|check)\s+([^.]+)/gi,
    ];

    const information: string[] = [];
    for (const pattern of infoPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        if (match[1] && match[1].length > 3) {
          information.push(match[1].trim());
        }
      }
    }

    if (information.length > 0) {
      response.informationGiven = information;
    }

    // Detect mood changes from content
    if (/thanks|thank you|pleased|happy|glad/i.test(content)) {
      response.mood = 'friendly';
    } else if (/angry|upset|furious|disappointed/i.test(content)) {
      response.mood = 'hostile';
    }

    return response;
  }

  /**
   * Get default personality based on NPC role
   */
  private getDefaultPersonality(npc: NPCContext): string {
    const personalities: Record<string, string> = {
      merchant: 'professional, interested in trade, fair prices',
      'quest-giver': 'eager to share information, needs help with something',
      enemy: 'hostile, dangerous, aggressive',
      neutral: 'casual, indifferent, going about their business',
      ally: 'helpful, supportive, friendly',
    };

    return npc.personality ?? personalities[npc.role] ?? 'neutral';
  }

  /**
   * Get notable features based on NPC characteristics
   */
  private getNotableFeatures(npc: NPCContext): string | undefined {
    const features: string[] = [];

    if (npc.faction) {
      features.push(`${npc.faction} affiliation`);
    }

    if (npc.role === 'merchant') {
      features.push('well-stocked wares');
    }

    if (npc.role === 'quest-giver') {
      features.push('eager expression');
    }

    if (npc.role === 'enemy') {
      features.push('menacing demeanor');
    }

    return features.length > 0 ? features.join(', ') : undefined;
  }

  /**
   * Get default activity based on NPC role
   */
  private getDefaultActivity(npc: NPCContext): string {
    const activities: Record<string, string> = {
      merchant: 'organizing their goods',
      'quest-giver': 'waiting to speak with someone',
      enemy: 'watching for intruders',
      neutral: 'going about their routine',
      ally: 'standing guard',
    };

    return activities[npc.role] ?? 'standing nearby';
  }
}

export default NPCActor;