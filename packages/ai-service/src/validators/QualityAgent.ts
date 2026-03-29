/**
 * QualityAgent - AI-powered content quality validation for D&D content
 *
 * Validates output quality, checks grammar and style, ensures D&D tone
 * appropriateness, and provides content improvement suggestions.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { QUALITY_CHECK_TEMPLATE } from '../prompts/templates/validation';

/**
 * Types of content that can be quality checked
 */
export type ContentType = 'room' | 'npc' | 'quest' | 'item' | 'narration' | 'dialogue';

/**
 * Quality level thresholds
 */
export type QualityLevel = 'low' | 'medium' | 'high';

/**
 * Input for quality validation
 */
export interface QualityCheck {
  /** Content to validate */
  content: string;
  /** Type of content being validated */
  type: ContentType;
  /** Minimum quality threshold (default: 'medium') */
  minQuality?: QualityLevel;
  /** Whether to check grammar (default: true) */
  checkGrammar?: boolean;
  /** Whether to check D&D tone (default: true) */
  checkTone?: boolean;
  /** Whether to check content appropriateness (default: true) */
  checkAppropriateness?: boolean;
}

/**
 * Types of quality issues that can be detected
 */
export type IssueType = 'grammar' | 'tone' | 'style' | 'content' | 'length';

/**
 * Severity levels for quality issues
 */
export type IssueSeverity = 'error' | 'warning' | 'info';

/**
 * A single quality issue found during validation
 */
export interface QualityIssue {
  /** Type of the issue */
  type: IssueType;
  /** Description of the issue */
  description: string;
  /** Severity level */
  severity: IssueSeverity;
  /** Optional suggestion for fixing the issue */
  suggestion?: string;
}

/**
 * Result of a quality check
 */
export interface QualityResult {
  /** Whether content passes quality threshold */
  approved: boolean;
  /** Quality score from 0-100 */
  score: number;
  /** List of issues found */
  issues: QualityIssue[];
  /** Improved version of content if issues were found */
  improvedContent?: string;
}

/**
 * Parsed response from AI quality check
 */
interface ParsedQualityResponse {
  score: number;
  issues: QualityIssue[];
  improvedContent?: string;
}

/**
 * Default quality thresholds for each level
 */
const QUALITY_THRESHOLDS: Record<QualityLevel, number> = {
  low: 50,
  medium: 70,
  high: 85,
};

/**
 * Content type descriptions for quality validation
 */
const CONTENT_TYPE_DESCRIPTIONS: Record<ContentType, string> = {
  room: 'room description',
  npc: 'NPC dialogue or description',
  quest: 'quest description or narrative',
  item: 'item description',
  narration: 'DM narration',
  dialogue: 'NPC or character dialogue',
};

/**
 * QualityAgent - Validates content quality using AI
 *
 * Uses OllamaClient to check grammar, tone, style, and appropriateness
 * for D&D content. Can also suggest improved versions of content.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([QUALITY_CHECK_TEMPLATE]);
 * const agent = new QualityAgent(client, builder);
 *
 * const result = await agent.validate({
 *   content: 'You enters the room.',
 *   type: 'room',
 *   checkGrammar: true
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues:', result.issues);
 *   console.log('Improved:', result.improvedContent);
 * }
 * ```
 */
export class QualityAgent {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;

  /**
   * Create a new QualityAgent
   *
   * @param client - OllamaClient instance for AI calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;

    // Ensure the quality check template is registered
    if (!this.builder.hasTemplate(QUALITY_CHECK_TEMPLATE.id)) {
      this.builder.addTemplate(QUALITY_CHECK_TEMPLATE);
    }
  }

  /**
   * Validate content quality
   *
   * Performs comprehensive quality check including grammar, tone,
   * style, and content appropriateness based on provided options.
   *
   * @param check - Quality check configuration
   * @returns Promise resolving to quality result with score and issues
   */
  async validate(check: QualityCheck): Promise<QualityResult> {
    const minQuality = check.minQuality ?? 'medium';
    const threshold = QUALITY_THRESHOLDS[minQuality];

    try {
      const checkGrammar = check.checkGrammar ?? true;
      const checkTone = check.checkTone ?? true;
      const checkAppropriateness = check.checkAppropriateness ?? true;

      // Build the prompt for quality validation
      const { system, prompt } = this.builder.build({
        templateId: QUALITY_CHECK_TEMPLATE.id,
        variables: {
          content: check.content,
          contentType: CONTENT_TYPE_DESCRIPTIONS[check.type],
          targetAudience: 'D&D players',
          campaignTone: 'classic fantasy adventure',
        },
        includeExamples: true,
      });

      // Add specific validation instructions
      const validationInstructions = this.buildValidationInstructions(
        checkGrammar,
        checkTone,
        checkAppropriateness
      );

      const fullPrompt = `${prompt}\n\n${validationInstructions}\n\nProvide your analysis as:
1. A quality score from 0-100
2. A list of specific issues (if any)
3. An improved version of the content (if issues found)

Format your response as:
SCORE: [number]
ISSUES:
- [type] [severity]: [description] (suggestion: [suggestion])
IMPROVED: [improved content or "N/A" if no improvements needed]`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: fullPrompt },
        ],
        options: {
          temperature: 0.3, // Lower temperature for more consistent quality assessment
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent) {
        return this.createFallbackResult(check.content, minQuality);
      }

      // Parse the AI response
      const parsed = this.parseQualityResponse(responseContent);

      // Calculate approval based on threshold
      const approved = parsed.score >= threshold;

      return {
        approved,
        score: parsed.score,
        issues: parsed.issues,
        improvedContent: parsed.improvedContent,
      };
    } catch (error) {
      console.error('Quality validation failed:', error instanceof Error ? error.message : 'Unknown error');
      return this.createFallbackResult(check.content, minQuality);
    }
  }

  /**
   * Score content quality without returning detailed issues
   *
   * @param content - Content to score
   * @param type - Content type
   * @returns Promise resolving to quality score 0-100
   */
  async scoreQuality(content: string, type: ContentType): Promise<number> {
    const result = await this.validate({
      content,
      type,
      checkGrammar: true,
      checkTone: true,
      checkAppropriateness: false,
    });

    return result.score;
  }

  /**
   * Check content for grammar issues
   *
   * @param content - Content to check
   * @returns Promise resolving to array of grammar issues
   */
  async checkGrammar(content: string): Promise<QualityIssue[]> {
    try {
      const grammarPrompt = `Check the following text for grammar, spelling, and punctuation errors. List each issue found.

Text to check:
${content}

Format each issue as:
- grammar [severity]: [description] (suggestion: [suggestion])

If no issues found, respond with "No grammar issues found."`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a grammar and spelling checker. Identify errors and provide corrections.',
          },
          { role: 'user', content: grammarPrompt },
        ],
        options: {
          temperature: 0.2,
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent || responseContent.includes('No grammar issues found')) {
        return [];
      }

      return this.parseIssues(responseContent, 'grammar');
    } catch (error) {
      console.error('Grammar check failed:', error instanceof Error ? error.message : 'Unknown error');
      return [];
    }
  }

  /**
   * Check content for D&D tone appropriateness
   *
   * @param content - Content to check
   * @param type - Content type
   * @returns Promise resolving to array of tone issues
   */
  async checkTone(content: string, type: ContentType): Promise<QualityIssue[]> {
    try {
      const tonePrompt = `Evaluate the following D&D content for tone appropriateness. Check:
- Is the language evocative and immersive?
- Does it fit the fantasy adventure setting?
- Is the pacing appropriate?
- Are there any tonal inconsistencies?
- Is it engaging for players?

Content type: ${CONTENT_TYPE_DESCRIPTIONS[type]}

Content to check:
${content}

Format each issue as:
- tone [severity]: [description] (suggestion: [suggestion])

If no issues found, respond with "Tone is appropriate for D&D content."`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D content reviewer specializing in tone and atmosphere. Ensure content feels like authentic D&D narrative.',
          },
          { role: 'user', content: tonePrompt },
        ],
        options: {
          temperature: 0.3,
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent || responseContent.includes('Tone is appropriate')) {
        return [];
      }

      return this.parseIssues(responseContent, 'tone');
    } catch (error) {
      console.error('Tone check failed:', error instanceof Error ? error.message : 'Unknown error');
      return [];
    }
  }

  /**
   * Generate improved version of content based on issues
   *
   * @param content - Original content
   * @param issues - Issues to address
   * @returns Promise resolving to improved content
   */
  async improveContent(content: string, issues: QualityIssue[]): Promise<string> {
    if (issues.length === 0) {
      return content;
    }

    try {
      const issuesDescription = issues
        .map((issue) => `- ${issue.type} (${issue.severity}): ${issue.description}${issue.suggestion ? ` [Suggestion: ${issue.suggestion}]` : ''}`)
        .join('\n');

      const improvePrompt = `Improve the following content by addressing these issues:

Original content:
${content}

Issues to fix:
${issuesDescription}

Provide only the improved content, maintaining the original intent and style where appropriate.`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D content editor. Improve content while maintaining its purpose and enhancing immersion.',
          },
          { role: 'user', content: improvePrompt },
        ],
        options: {
          temperature: 0.5,
        },
      });

      const improvedContent = response.message?.content?.trim();
      return improvedContent ?? content;
    } catch (error) {
      console.error('Content improvement failed:', error instanceof Error ? error.message : 'Unknown error');
      return content;
    }
  }

  /**
   * Build validation instructions based on check options
   */
  private buildValidationInstructions(
    checkGrammar: boolean,
    checkTone: boolean,
    checkAppropriateness: boolean
  ): string {
    const instructions: string[] = ['Evaluate this D&D content for quality.'];

    if (checkGrammar) {
      instructions.push('Check for grammar, spelling, and punctuation errors.');
    }

    if (checkTone) {
      instructions.push('Ensure the tone is appropriate for D&D fantasy adventure content - evocative, immersive, and engaging.');
    }

    if (checkAppropriateness) {
      instructions.push('Check content appropriateness for a general gaming audience.');
    }

    return instructions.join(' ');
  }

  /**
   * Parse the AI response into structured quality result
   */
  private parseQualityResponse(response: string): ParsedQualityResponse {
    const scoreMatch = response.match(/SCORE:\s*(\d+)/i);
    const score = scoreMatch ? parseInt(scoreMatch[1], 10) : 70;

    // Parse issues from response
    const issues = this.parseAllIssues(response);

    // Parse improved content
    const improvedMatch = response.match(/IMPROVED:\s*([\s\S]*?)(?:$|SCORE:|ISSUES:)/i);
    const improvedContent = improvedMatch
      ? improvedMatch[1].trim()
      : undefined;

    return {
      score: Math.min(100, Math.max(0, score)),
      issues,
      improvedContent: improvedContent && improvedContent !== 'N/A' ? improvedContent : undefined,
    };
  }

  /**
   * Parse all issues from the response
   */
  private parseAllIssues(response: string): QualityIssue[] {
    const issues: QualityIssue[] = [];

    // Look for issue section
    const issuesMatch = response.match(/ISSUES:\s*([\s\S]*?)(?:IMPROVED:|$)/i);
    if (!issuesMatch) {
      return issues;
    }

    const issuesSection = issuesMatch[1];
    const issueLines = issuesSection.split('\n').filter((line) => line.trim());

    for (const line of issueLines) {
      const issue = this.parseIssueLine(line);
      if (issue) {
        issues.push(issue);
      }
    }

    return issues;
  }

  /**
   * Parse issues of a specific type from response
   */
  private parseIssues(response: string, defaultType: IssueType): QualityIssue[] {
    const issues: QualityIssue[] = [];
    const lines = response.split('\n').filter((line) => line.trim());

    for (const line of lines) {
      const issue = this.parseIssueLine(line, defaultType);
      if (issue) {
        issues.push(issue);
      }
    }

    return issues;
  }

  /**
   * Parse a single issue line
   */
  private parseIssueLine(line: string, defaultType: IssueType = 'content'): QualityIssue | null {
    // Match patterns like:
    // - grammar error: Missing comma (suggestion: Add comma after "however")
    // - tone warning: Too casual for D&D setting
    // - [grammar] error: Description
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('No ') || trimmed.startsWith('Tone is')) {
      return null;
    }

    // Remove leading dash or bullet
    const cleanLine = trimmed.replace(/^[-*]\s*/, '');

    // Extract type, severity, description, and suggestion
    const typeMatch = cleanLine.match(/^(grammar|tone|style|content|length)\s+\[?(error|warning|info)\]?:?\s*/i);
    const bracketMatch = cleanLine.match(/^\[(grammar|tone|style|content|length)\]\s+\[?(error|warning|info)\]?:?\s*/i);

    let type: IssueType = defaultType;
    let severity: IssueSeverity = 'warning';
    let description = cleanLine;
    let suggestion: string | undefined;

    if (typeMatch) {
      type = typeMatch[1].toLowerCase() as IssueType;
      severity = typeMatch[2].toLowerCase() as IssueSeverity;
      description = cleanLine.slice(typeMatch[0].length);
    } else if (bracketMatch) {
      type = bracketMatch[1].toLowerCase() as IssueType;
      severity = bracketMatch[2].toLowerCase() as IssueSeverity;
      description = cleanLine.slice(bracketMatch[0].length);
    }

    // Extract suggestion if present
    const suggestionMatch = description.match(/\(suggestion:\s*([^)]+)\)/i);
    if (suggestionMatch) {
      suggestion = suggestionMatch[1].trim();
      description = description.replace(suggestionMatch[0], '').trim();
    }

    // Also handle "Suggestion:" format
    const altSuggestionMatch = description.match(/\[Suggestion:\s*([^\]]+)\]/i);
    if (altSuggestionMatch) {
      suggestion = altSuggestionMatch[1].trim();
      description = description.replace(altSuggestionMatch[0], '').trim();
    }

    description = description.trim();
    if (!description) {
      return null;
    }

    return {
      type,
      description,
      severity,
      suggestion,
    };
  }

  /**
   * Create a fallback result when AI validation fails
   */
  private createFallbackResult(content: string, minQuality: QualityLevel): QualityResult {
    // Simple heuristic-based fallback
    const issues: QualityIssue[] = [];
    let score = 70;

    // Check for basic issues
    if (content.length < 10) {
      issues.push({
        type: 'length',
        description: 'Content is too short',
        severity: 'warning',
        suggestion: 'Add more detail to make the content more engaging',
      });
      score -= 10;
    }

    if (content.length > 2000) {
      issues.push({
        type: 'length',
        description: 'Content may be too long',
        severity: 'info',
        suggestion: 'Consider breaking into smaller sections for better readability',
      });
    }

    // Basic grammar check (simple heuristics)
    if (content.includes('  ')) {
      issues.push({
        type: 'grammar',
        description: 'Double spaces found in content',
        severity: 'info',
        suggestion: 'Remove extra spaces',
      });
      score -= 5;
    }

    if (/[.!?]\s*[a-z]/.test(content)) {
      issues.push({
        type: 'grammar',
        description: 'Possible lowercase letter after sentence ending',
        severity: 'warning',
        suggestion: 'Capitalize the first letter after a sentence ending',
      });
      score -= 5;
    }

    const threshold = QUALITY_THRESHOLDS[minQuality];

    return {
      approved: score >= threshold,
      score: Math.max(0, Math.min(100, score)),
      issues,
    };
  }
}

export default QualityAgent;