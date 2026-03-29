/**
 * CharacterAgent - AI-powered character behavior consistency validation for D&D characters
 *
 * Validates that character actions align with their established personality,
 * traits, motivations, bonds, flaws, and alignment.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';

/**
 * D&D character profile for behavior validation
 */
export interface CharacterProfile {
  /** Character name */
  name: string;
  /** Character race (e.g., 'Human', 'Elf', 'Dwarf') */
  race: string;
  /** Character class (e.g., 'Fighter', 'Wizard', 'Rogue') */
  class: string;
  /** Character background (e.g., 'Soldier', 'Sage', 'Criminal') */
  background: string;
  /** Personality traits */
  traits: string[];
  /** Character motivations and ideals */
  motivations: string[];
  /** Bonds and connections */
  bonds: string[];
  /** Character flaws */
  flaws: string[];
  /** Character alignment (e.g., 'Lawful Good', 'Chaotic Neutral') */
  alignment: string;
}

/**
 * A character action to validate
 */
export interface CharacterAction {
  /** The character performing the action */
  character: CharacterProfile;
  /** The action being performed */
  action: string;
  /** Optional target of the action */
  target?: string;
  /** Optional context for the action */
  context?: string;
}

/**
 * Types of character consistency issues
 */
export type CharacterIssueType =
  | 'out-of-character'
  | 'alignment-violation'
  | 'trait-contradiction'
  | 'motivation-mismatch';

/**
 * Severity levels for character issues
 */
export type CharacterIssueSeverity = 'error' | 'warning';

/**
 * A single character consistency issue
 */
export interface CharacterIssue {
  /** Type of the issue */
  type: CharacterIssueType;
  /** Description of the issue */
  description: string;
  /** Severity level */
  severity: CharacterIssueSeverity;
  /** Optional suggested alternative action */
  suggestedAlternative?: string;
}

/**
 * Result of character action validation
 */
export interface CharacterResult {
  /** Whether the action is approved as in-character */
  approved: boolean;
  /** List of issues found */
  issues: CharacterIssue[];
  /** Character consistency score from 0-100 */
  characterConsistency: number;
  /** Suggestions for more in-character actions */
  suggestions: string[];
}

/**
 * Result of alignment check
 */
export interface AlignmentCheckResult {
  /** Whether the action is appropriate for the alignment */
  appropriate: boolean;
  /** Explanation of why it is or isn't appropriate */
  reasoning: string;
}

/**
 * Result of trait consistency check
 */
export interface TraitConsistencyResult {
  /** Whether the action is consistent with traits */
  consistent: boolean;
  /** List of conflicting traits */
  conflicts: string[];
}

/**
 * Parsed response from AI character validation
 */
interface ParsedCharacterResponse {
  consistency: number;
  issues: CharacterIssue[];
  suggestions: string[];
}

/**
 * Default consistency thresholds
 */
const CONSISTENCY_THRESHOLDS = {
  approved: 70, // Minimum score to approve
  warning: 50, // Score below this generates warnings
};

/**
 * CharacterAgent - Validates character behavior consistency using AI
 *
 * Uses OllamaClient to check that character actions align with their
 * established personality, traits, motivations, bonds, flaws, and alignment.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder();
 * const agent = new CharacterAgent(client, builder);
 *
 * const result = await agent.validate({
 *   character: {
 *     name: 'Thorin Ironforge',
 *     race: 'Dwarf',
 *     class: 'Fighter',
 *     background: 'Soldier',
 *     traits: ['Brave', 'Loyal to friends'],
 *     motivations: ['Protect the innocent', 'Restore honor to family name'],
 *     bonds: ['My clan is my family'],
 *     flaws: ['Quick to anger', 'Dislikes elves'],
 *     alignment: 'Lawful Good'
 *   },
 *   action: 'The dwarf attacks the elf merchant.',
 *   context: 'The elf merchant is selling goods peacefully.'
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues:', result.issues);
 *   console.log('Suggestions:', result.suggestions);
 * }
 * ```
 */
export class CharacterAgent {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;

  /**
   * Create a new CharacterAgent
   *
   * @param client - OllamaClient instance for AI calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;
  }

  /**
   * Validate a character action for consistency
   *
   * Checks if the action aligns with the character's traits, alignment,
   * motivations, bonds, and flaws. Returns issues and suggestions.
   *
   * @param action - The character action to validate
   * @returns Promise resolving to validation result with issues and suggestions
   */
  async validate(action: CharacterAction): Promise<CharacterResult> {
    try {
      const prompt = this.buildValidationPrompt(action);

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        options: {
          temperature: 0.3, // Lower temperature for more consistent validation
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent) {
        return this.createFallbackResult(action);
      }

      const parsed = this.parseValidationResponse(responseContent);
      const approved = parsed.consistency >= CONSISTENCY_THRESHOLDS.approved;

      return {
        approved,
        issues: parsed.issues,
        characterConsistency: parsed.consistency,
        suggestions: parsed.suggestions,
      };
    } catch (error) {
      console.error('Character validation failed:', error instanceof Error ? error.message : 'Unknown error');
      return this.createFallbackResult(action);
    }
  }

  /**
   * Check if an action is appropriate for a given alignment
   *
   * @param alignment - D&D alignment (e.g., 'Lawful Good', 'Chaotic Evil')
   * @param action - The action to check
   * @returns Promise resolving to alignment appropriateness result
   */
  async checkAlignment(alignment: string, action: string): Promise<boolean> {
    try {
      const prompt = `Analyze whether the following action is appropriate for a character with alignment "${alignment}".

Action: ${action}

Consider:
- Law vs Chaos axis: Does the action respect or violate laws, traditions, and social order?
- Good vs Evil axis: Does the action help or harm others? Is it selfish or selfless?

Respond with either:
- APPROPRIATE: [brief reasoning]
- INAPPROPRIATE: [brief reasoning]`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D alignment expert. Analyze actions against D&D moral and ethical frameworks.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        options: {
          temperature: 0.2,
        },
      });

      const responseContent = response.message?.content?.trim().toLowerCase();
      if (!responseContent) {
        return true; // Default to appropriate on error
      }

      return responseContent.startsWith('appropriate');
    } catch (error) {
      console.error('Alignment check failed:', error instanceof Error ? error.message : 'Unknown error');
      return true; // Default to appropriate on error
    }
  }

  /**
   * Check if an action is consistent with character traits
   *
   * @param traits - List of character traits
   * @param action - The action to check
   * @returns Promise resolving to consistency result with conflicts
   */
  async checkTraitConsistency(
    traits: string[],
    action: string
  ): Promise<{ consistent: boolean; conflicts: string[] }> {
    try {
      const traitsList = traits.map((t) => `- ${t}`).join('\n');

      const prompt = `A character with the following traits is about to perform an action.

Traits:
${traitsList}

Action: ${action}

For each trait, determine if the action is:
- CONSISTENT with the trait
- CONTRADICTORY to the trait
- NEUTRAL (unrelated to the trait)

List only the traits that CONTRADICT the action, or respond "NONE" if there are no contradictions.`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D character psychology expert. Analyze how character traits influence behavior.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        options: {
          temperature: 0.2,
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent) {
        return { consistent: true, conflicts: [] };
      }

      if (responseContent.toLowerCase() === 'none' || responseContent.toLowerCase().includes('no contradictions')) {
        return { consistent: true, conflicts: [] };
      }

      // Parse conflicting traits from response
      const conflicts: string[] = [];
      const lines = responseContent.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        // Check if the line mentions a trait being contradictory
        for (const trait of traits) {
          if (trimmed.toLowerCase().includes(trait.toLowerCase()) &&
              (trimmed.toLowerCase().includes('contradict') ||
               trimmed.toLowerCase().includes('conflict') ||
               trimmed.toLowerCase().includes('inconsistent'))) {
            conflicts.push(trait);
          }
        }
      }

      return {
        consistent: conflicts.length === 0,
        conflicts,
      };
    } catch (error) {
      console.error('Trait consistency check failed:', error instanceof Error ? error.message : 'Unknown error');
      return { consistent: true, conflicts: [] };
    }
  }

  /**
   * Suggest an in-character action based on character profile
   *
   * @param character - The character profile
   * @param context - The current situation/context
   * @returns Promise resolving to suggested action description
   */
  async suggestInCharacterAction(character: CharacterProfile, context: string): Promise<string> {
    try {
      const traitsList = character.traits.map((t) => `- ${t}`).join('\n');
      const motivationsList = character.motivations.map((m) => `- ${m}`).join('\n');
      const flawsList = character.flaws.map((f) => `- ${f}`).join('\n');

      const prompt = `Suggest an in-character action for the following D&D character.

Character: ${character.name}
Race: ${character.race}
Class: ${character.class}
Background: ${character.background}
Alignment: ${character.alignment}

Traits:
${traitsList}

Motivations:
${motivationsList}

Flaws:
${flawsList}

Current Situation:
${context}

Provide a single action that this character would naturally take in this situation, reflecting their personality, motivations, and flaws. Be specific about HOW they would act, not just what they would do.`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D roleplaying expert. Help players understand how their characters would act in various situations.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        options: {
          temperature: 0.7, // Higher temperature for more creative suggestions
        },
      });

      const suggestion = response.message?.content?.trim();
      return suggestion ?? 'The character considers their options carefully.';
    } catch (error) {
      console.error('Action suggestion failed:', error instanceof Error ? error.message : 'Unknown error');
      return 'The character considers their options carefully.';
    }
  }

  /**
   * Generate a description of the character's voice/personality
   *
   * @param profile - The character profile
   * @returns Promise resolving to voice description
   */
  async generateCharacterVoice(profile: CharacterProfile): Promise<string> {
    try {
      const traitsList = profile.traits.map((t) => `- ${t}`).join('\n');
      const motivationsList = profile.motivations.map((m) => `- ${m}`).join('\n');
      const bondsList = profile.bonds.map((b) => `- ${b}`).join('\n');
      const flawsList = profile.flaws.map((f) => `- ${f}`).join('\n');

      const prompt = `Describe the roleplaying voice and personality of the following D&D character.

Character: ${profile.name}
Race: ${profile.race}
Class: ${profile.class}
Background: ${profile.background}
Alignment: ${profile.alignment}

Traits:
${traitsList}

Motivations:
${motivationsList}

Bonds:
${bondsList}

Flaws:
${flawsList}

Provide a concise description (2-3 paragraphs) covering:
1. How they speak and communicate (tone, vocabulary, mannerisms)
2. Their outlook and philosophy
3. How they interact with others
4. Key roleplaying tips for portraying this character`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D character expert. Help players and DMs bring characters to life through detailed personality descriptions.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        options: {
          temperature: 0.7,
        },
      });

      const voice = response.message?.content?.trim();
      return voice ?? `${profile.name} is a ${profile.alignment} ${profile.race} ${profile.class}.`;
    } catch (error) {
      console.error('Voice generation failed:', error instanceof Error ? error.message : 'Unknown error');
      return `${profile.name} is a ${profile.alignment} ${profile.race} ${profile.class}.`;
    }
  }

  /**
   * Build the validation prompt for a character action
   */
  private buildValidationPrompt(action: CharacterAction): string {
    const { character, action: actionText, target, context } = action;

    const traitsList = character.traits.map((t) => `- ${t}`).join('\n');
    const motivationsList = character.motivations.map((m) => `- ${m}`).join('\n');
    const bondsList = character.bonds.map((b) => `- ${b}`).join('\n');
    const flawsList = character.flaws.map((f) => `- ${f}`).join('\n');

    let prompt = `Analyze whether the following action is in-character for this D&D character.

Character: ${character.name}
Race: ${character.race}
Class: ${character.class}
Background: ${character.background}
Alignment: ${character.alignment}

Traits:
${traitsList}

Motivations:
${motivationsList}

Bonds:
${bondsList}

Flaws:
${flawsList}

Action: ${actionText}`;

    if (target) {
      prompt += `\nTarget: ${target}`;
    }

    if (context) {
      prompt += `\nContext: ${context}`;
    }

    prompt += `

Analyze this action for:
1. Alignment consistency - Does it match their moral/ethical alignment?
2. Trait consistency - Does it reflect their personality traits?
3. Motivation alignment - Does it advance their goals and ideals?
4. Flaw expression - Does it ignore or contradict their flaws?
5. Bond relevance - Does it respect their bonds and connections?

Provide your analysis in the following format:
CONSISTENCY: [0-100 score]
ISSUES:
- [type] [severity]: [description] (alternative: [suggested alternative])
...
SUGGESTIONS:
- [suggestion 1]
- [suggestion 2]
...

Issue types: out-of-character, alignment-violation, trait-contradiction, motivation-mismatch
Severities: error, warning`;

    return prompt;
  }

  /**
   * Get the system prompt for validation
   */
  private getSystemPrompt(): string {
    return `You are a D&D character behavior analyst. Your job is to evaluate whether actions are consistent with established character personalities, alignments, traits, motivations, bonds, and flaws. Be thorough but fair - characters can have complex motivations that aren't always obvious. Flag clear inconsistencies while acknowledging nuanced situations.`;
  }

  /**
   * Parse the AI validation response into structured result
   */
  private parseValidationResponse(response: string): ParsedCharacterResponse {
    // Parse consistency score
    const consistencyMatch = response.match(/CONSISTENCY:\s*(\d+)/i);
    const consistency = consistencyMatch ? parseInt(consistencyMatch[1], 10) : 70;

    // Parse issues
    const issues = this.parseIssues(response);

    // Parse suggestions
    const suggestions = this.parseSuggestions(response);

    return {
      consistency: Math.min(100, Math.max(0, consistency)),
      issues,
      suggestions,
    };
  }

  /**
   * Parse issues from the response
   */
  private parseIssues(response: string): CharacterIssue[] {
    const issues: CharacterIssue[] = [];

    // Find the issues section
    const issuesMatch = response.match(/ISSUES:\s*([\s\S]*?)(?=SUGGESTIONS:|$)/i);
    if (!issuesMatch) {
      return issues;
    }

    const issuesSection = issuesMatch[1];
    const lines = issuesSection.split('\n').filter((line) => line.trim());

    for (const line of lines) {
      const issue = this.parseIssueLine(line);
      if (issue) {
        issues.push(issue);
      }
    }

    return issues;
  }

  /**
   * Parse a single issue line
   */
  private parseIssueLine(line: string): CharacterIssue | null {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('None') || trimmed.toLowerCase() === 'no issues') {
      return null;
    }

    // Remove leading dash or bullet
    const cleanLine = trimmed.replace(/^[-*]\s*/, '');

    // Match issue pattern: [type] [severity]: description (alternative: suggestion)
    const issueTypes = ['out-of-character', 'alignment-violation', 'trait-contradiction', 'motivation-mismatch'];

    let type: CharacterIssueType = 'out-of-character';
    let severity: CharacterIssueSeverity = 'warning';
    let description = cleanLine;
    let suggestedAlternative: string | undefined;

    // Try to extract type and severity
    for (const issueType of issueTypes) {
      const regex = new RegExp(`(out-of-character|alignment-violation|trait-contradiction|motivation-mismatch)\\s*\\[?(error|warning)\\]?:?`, 'i');
      const match = cleanLine.match(regex);
      if (match) {
        type = match[1].toLowerCase() as CharacterIssueType;
        severity = match[2].toLowerCase() as CharacterIssueSeverity;
        description = cleanLine.slice(match[0].length).trim();
        break;
      }
    }

    // Also try bracket format: [type] [severity]
    const bracketMatch = cleanLine.match(/\[(out-of-character|alignment-violation|trait-contradiction|motivation-mismatch)\]\s*\[?(error|warning)\]?:?/i);
    if (bracketMatch) {
      type = bracketMatch[1].toLowerCase() as CharacterIssueType;
      severity = bracketMatch[2].toLowerCase() as CharacterIssueSeverity;
      description = cleanLine.slice(bracketMatch[0].length).trim();
    }

    // Extract suggested alternative
    const altMatch = description.match(/\(alternative:\s*([^)]+)\)/i);
    if (altMatch) {
      suggestedAlternative = altMatch[1].trim();
      description = description.replace(altMatch[0], '').trim();
    }

    // Also handle "Suggestion:" format
    const suggestionMatch = description.match(/\[alternative:\s*([^\]]+)\]/i);
    if (suggestionMatch) {
      suggestedAlternative = suggestionMatch[1].trim();
      description = description.replace(suggestionMatch[0], '').trim();
    }

    description = description.trim();
    if (!description) {
      return null;
    }

    return {
      type,
      description,
      severity,
      suggestedAlternative,
    };
  }

  /**
   * Parse suggestions from the response
   */
  private parseSuggestions(response: string): string[] {
    const suggestions: string[] = [];

    const suggestionsMatch = response.match(/SUGGESTIONS:\s*([\s\S]*?)(?=CONSISTENCY:|ISSUES:|$)/i);
    if (!suggestionsMatch) {
      return suggestions;
    }

    const suggestionsSection = suggestionsMatch[1];
    const lines = suggestionsSection.split('\n').filter((line) => line.trim());

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.toLowerCase().startsWith('none')) {
        // Remove leading dashes or bullets
        const cleanSuggestion = trimmed.replace(/^[-*]\s*/, '');
        if (cleanSuggestion) {
          suggestions.push(cleanSuggestion);
        }
      }
    }

    return suggestions;
  }

  /**
   * Create a fallback result when AI validation fails
   */
  private createFallbackResult(action: CharacterAction): CharacterResult {
    const issues: CharacterIssue[] = [];
    let consistency = 70;

    // Basic heuristic checks
    const actionLower = action.action.toLowerCase();

    // Check for obvious out-of-character actions based on alignment
    const evilActions = ['murder', 'kill', 'torture', 'betray', 'steal'];
    const goodAlignments = ['good', 'lawful good', 'neutral good', 'chaotic good'];
    const isGoodCharacter = goodAlignments.some((g) => action.character.alignment.toLowerCase().includes(g));

    if (isGoodCharacter) {
      for (const evilAction of evilActions) {
        if (actionLower.includes(evilAction)) {
          issues.push({
            type: 'alignment-violation',
            description: `Action "${evilAction}" may conflict with ${action.character.alignment} alignment`,
            severity: 'warning',
            suggestedAlternative: 'Consider if this action truly aligns with the character\'s moral compass',
          });
          consistency -= 15;
        }
      }
    }

    // Check for trait contradictions
    for (const trait of action.character.traits) {
      const traitLower = trait.toLowerCase();
      // Simple keyword matching for common trait contradictions
      if (traitLower.includes('brave') && actionLower.includes('flee')) {
        issues.push({
          type: 'trait-contradiction',
          description: `Character has trait "${trait}" but action suggests cowardice`,
          severity: 'warning',
        });
        consistency -= 10;
      }
      if (traitLower.includes('honest') && actionLower.includes('lie')) {
        issues.push({
          type: 'trait-contradiction',
          description: `Character has trait "${trait}" but action involves deception`,
          severity: 'warning',
        });
        consistency -= 10;
      }
    }

    return {
      approved: consistency >= CONSISTENCY_THRESHOLDS.approved,
      issues,
      characterConsistency: Math.max(0, Math.min(100, consistency)),
      suggestions: issues.length > 0 ? ['Review if this action aligns with your character\'s established personality'] : [],
    };
  }
}

export default CharacterAgent;