/**
 * CoherenceAgent - Story continuity checker and validator
 *
 * Validates content for internal consistency, NPC state consistency,
 * contradiction detection, and world state tracking.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { COHERENCE_CHECK_TEMPLATE } from '../prompts/templates/validation';

/**
 * Input for coherence validation
 */
export interface CoherenceCheck {
  /** The content to validate */
  content: string;
  /** Current world state context */
  worldState: Record<string, unknown>;
  /** Recent events for timeline validation */
  recentEvents?: string[];
  /** Name of NPC being checked (optional) */
  npcName?: string;
  /** Previous state of the NPC (optional) */
  npcPreviousState?: Record<string, unknown>;
}

/**
 * Types of validation issues that can be detected
 */
export type ValidationIssueType = 'contradiction' | 'inconsistency' | 'missing-context' | 'continuity-error';

/**
 * Severity level for validation issues
 */
export type ValidationIssueSeverity = 'error' | 'warning' | 'info';

/**
 * A detected validation issue
 */
export interface ValidationIssue {
  /** Type of the issue */
  type: ValidationIssueType;
  /** Human-readable description of the issue */
  description: string;
  /** Severity level */
  severity: ValidationIssueSeverity;
  /** Location in content where issue was found (optional) */
  location?: string;
}

/**
 * Result of a validation operation
 */
export interface ValidationResult {
  /** Whether content is approved (no errors) */
  approved: boolean;
  /** List of detected issues */
  issues: ValidationIssue[];
  /** Suggestions for fixing issues */
  suggestions: string[];
  /** Corrected content if automatic fixes were applied (optional) */
  correctedContent?: string;
}

/**
 * Parse result from LLM response
 */
interface ParsedValidation {
  approved: boolean;
  issues: ValidationIssue[];
  suggestions: string[];
}

/**
 * CoherenceAgent - Validates story continuity and consistency
 *
 * Uses LLM to analyze content for:
 * - Internal contradictions
 * - NPC behavior consistency
 * - Timeline and event coherence
 * - World state consistency
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([COHERENCE_CHECK_TEMPLATE]);
 * const agent = new CoherenceAgent(client, builder);
 *
 * const result = await agent.validate({
 *   content: 'The guard says the castle was built 500 years ago by King Aldric.',
 *   worldState: { setting: 'medieval fantasy' }
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues found:', result.issues);
 * }
 * ```
 */
export class CoherenceAgent {
  private readonly client: OllamaClient;
  private readonly builder: PromptBuilder;
  private readonly model: string;

  /**
   * Create a new CoherenceAgent
   *
   * @param client - OllamaClient instance for LLM calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use for validation (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = 'llama2') {
    this.client = client;
    this.builder = builder;
    this.model = model;
  }

  /**
   * Validate content for coherence and consistency
   *
   * @param check - The coherence check input
   * @returns ValidationResult with issues and suggestions
   */
  async validate(check: CoherenceCheck): Promise<ValidationResult> {
    try {
      // Build the prompt using the template
      const { system, prompt } = this.builder.build({
        templateId: COHERENCE_CHECK_TEMPLATE.id,
        variables: {
          content: check.content,
          worldContext: JSON.stringify(check.worldState, null, 2),
          previousEvents: check.recentEvents?.join('\n') || '',
          establishedFacts: this.extractEstablishedFacts(check.worldState),
        },
      });

      // Call the LLM
      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.3, // Lower temperature for more consistent validation
        },
      });

      // Parse the response
      const parsed = this.parseValidationResponse(response.response);

      return {
        approved: parsed.approved,
        issues: parsed.issues,
        suggestions: parsed.suggestions,
      };
    } catch (error) {
      // Return a safe fallback result on error
      return {
        approved: false,
        issues: [
          {
            type: 'missing-context',
            description: `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            severity: 'warning',
          },
        ],
        suggestions: ['Unable to validate content - please try again'],
      };
    }
  }

  /**
   * Check for contradictions between content and world state
   *
   * @param content - Content to check
   * @param worldState - Current world state
   * @returns Array of detected contradiction issues
   */
  async checkContradictions(
    content: string,
    worldState: Record<string, unknown>
  ): Promise<ValidationIssue[]> {
    const result = await this.validate({
      content,
      worldState,
    });

    return result.issues.filter((issue) => issue.type === 'contradiction');
  }

  /**
   * Check NPC consistency between previous and new state
   *
   * @param npcName - Name of the NPC
   * @param previousState - Previous NPC state
   * @param newState - New NPC state
   * @returns Array of detected consistency issues
   */
  async checkNPCConsistency(
    npcName: string,
    previousState: Record<string, unknown>,
    newState: Record<string, unknown>
  ): Promise<ValidationIssue[]> {
    const content = `NPC "${npcName}" state change:
Previous state: ${JSON.stringify(previousState, null, 2)}
New state: ${JSON.stringify(newState, null, 2)}`;

    const worldState = {
      npcName,
      previousState,
      currentState: newState,
    };

    const result = await this.validate({
      content,
      worldState,
      npcName,
      npcPreviousState: previousState,
    });

    return result.issues.filter(
      (issue) => issue.type === 'inconsistency' || issue.type === 'continuity-error'
    );
  }

  /**
   * Generate fix suggestions for detected issues
   *
   * @param issues - Array of issues to generate fixes for
   * @returns Array of fix suggestions
   */
  async suggestFixes(issues: ValidationIssue[]): Promise<string[]> {
    if (issues.length === 0) {
      return [];
    }

    // For simple cases, generate suggestions from issue descriptions
    const suggestions: string[] = [];

    for (const issue of issues) {
      const fixSuggestion = this.generateFixForIssue(issue);
      if (fixSuggestion) {
        suggestions.push(fixSuggestion);
      }
    }

    // If there are complex issues, use LLM for more detailed suggestions
    if (issues.some((i) => i.severity === 'error')) {
      try {
        const complexFixes = await this.generateComplexFixes(issues);
        suggestions.push(...complexFixes);
      } catch {
        // Fall back to the basic suggestions
      }
    }

    return [...new Set(suggestions)]; // Remove duplicates
  }

  /**
   * Parse the LLM response into structured validation result
   */
  private parseValidationResponse(response: string): ParsedValidation {
    const issues: ValidationIssue[] = [];
    const suggestions: string[] = [];

    // Look for issue markers in the response
    // Handle formats like: **CONTRADICTION:** text, **CONTRADICTION** text, CONTRADICTION: text
    const issuePatterns = [
      /\*\*CONTRADICTION[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /\*\*INCONSISTENCY[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /\*\*TIMELINE\s*ERROR[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /\*\*CONTINUITY\s*ERROR[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /\*\*MISSING\s*CONTEXT[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /\*\*ISSUE[:\s]*\*\*[:\s]*([^\n]+)/gi,
      /CONTRADICTION[:\s]+([^\n]+)/gi,
      /INCONSISTENCY[:\s]+([^\n]+)/gi,
      /TIMELINE\s*ERROR[:\s]+([^\n]+)/gi,
      /CONTINUITY\s*ERROR[:\s]+([^\n]+)/gi,
      /MISSING\s*CONTEXT[:\s]+([^\n]+)/gi,
    ];

    for (const pattern of issuePatterns) {
      let match;
      while ((match = pattern.exec(response)) !== null) {
        const description = match[1].trim();
        if (description && description.length > 0) {
          issues.push({
            type: this.classifyIssueType(description),
            description,
            severity: this.determineSeverity(description),
          });
        }
      }
    }

    // Look for numbered issues
    const numberedIssuePattern = /\d+\.\s*\*\*([^*]+)\*\*[^\n]*\n([^\n]+(?:\n(?!\d)[^\n]+)*)/g;
    let numberedMatch;
    while ((numberedMatch = numberedIssuePattern.exec(response)) !== null) {
      const issueType = numberedMatch[1].trim();
      const description = numberedMatch[2].trim();
      issues.push({
        type: this.classifyIssueType(issueType),
        description,
        severity: this.determineSeverity(description),
      });
    }

    // Look for recommendations/suggestions
    const suggestionPatterns = [
      /\*\*Recommendation[:\s]*\*\*([^\n]+)/gi,
      /Recommendation[:\s]+([^\n]+)/gi,
      /\*\*Suggested\s+fix[:\s]*\*\*([^\n]+)/gi,
      /Suggested\s+fix[:\s]+([^\n]+)/gi,
    ];

    for (const pattern of suggestionPatterns) {
      let match;
      while ((match = pattern.exec(response)) !== null) {
        suggestions.push(match[1].trim());
      }
    }

    // Look for improved version suggestions
    const improvedVersionPattern = /\*\*IMPROVED\s+VERSION[:\s]*\*\*([\s\S]*?)(?=\*\*|$)/gi;
    let improvedMatch;
    while ((improvedMatch = improvedVersionPattern.exec(response)) !== null) {
      const improvedText = improvedMatch[1].trim();
      if (improvedText && improvedText.length > 10) {
        suggestions.push(`Consider this improved version: ${improvedText}`);
      }
    }

    // If no structured issues found but response indicates problems
    if (issues.length === 0 && response.toLowerCase().includes('issue')) {
      // Parse less structured responses
      const lines = response.split('\n').filter((line) => line.trim());
      for (const line of lines) {
        if (line.toLowerCase().includes('contradict')) {
          issues.push({
            type: 'contradiction',
            description: line.trim(),
            severity: 'warning',
          });
        } else if (line.toLowerCase().includes('inconsist')) {
          issues.push({
            type: 'inconsistency',
            description: line.trim(),
            severity: 'warning',
          });
        }
      }
    }

    const approved = issues.filter((i) => i.severity === 'error').length === 0;

    return { approved, issues, suggestions };
  }

  /**
   * Classify the type of issue based on description
   */
  private classifyIssueType(description: string): ValidationIssueType {
    const lowerDesc = description.toLowerCase();

    if (lowerDesc.includes('contradict') || lowerDesc.includes('cannot both be true')) {
      return 'contradiction';
    }
    if (lowerDesc.includes('inconsist') || lowerDesc.includes('behavior change')) {
      return 'inconsistency';
    }
    if (lowerDesc.includes('missing context') || lowerDesc.includes('unknown') || lowerDesc.includes('unclear')) {
      return 'missing-context';
    }
    if (lowerDesc.includes('timeline') || lowerDesc.includes('sequence') || lowerDesc.includes('order')) {
      return 'continuity-error';
    }

    return 'inconsistency'; // Default type
  }

  /**
   * Determine severity based on issue description
   */
  private determineSeverity(description: string): ValidationIssueSeverity {
    const lowerDesc = description.toLowerCase();

    // Error-level keywords
    if (
      lowerDesc.includes('impossible') ||
      lowerDesc.includes('contradict') ||
      lowerDesc.includes('cannot') ||
      lowerDesc.includes('breaks') ||
      lowerDesc.includes('high severity')
    ) {
      return 'error';
    }

    // Warning-level keywords
    if (
      lowerDesc.includes('may') ||
      lowerDesc.includes('might') ||
      lowerDesc.includes('could') ||
      lowerDesc.includes('medium severity') ||
      lowerDesc.includes('inconsist')
    ) {
      return 'warning';
    }

    // Default to info
    return 'info';
  }

  /**
   * Extract established facts from world state
   */
  private extractEstablishedFacts(worldState: Record<string, unknown>): string {
    const facts: string[] = [];

    // Extract key facts from world state
    if (worldState.location) {
      facts.push(`Location: ${worldState.location}`);
    }
    if (worldState.time) {
      facts.push(`Time: ${worldState.time}`);
    }
    if (worldState.npcs && Array.isArray(worldState.npcs)) {
      facts.push(`NPCs present: ${worldState.npcs.join(', ')}`);
    }
    if (worldState.establishedLore) {
      facts.push(`Established lore: ${JSON.stringify(worldState.establishedLore)}`);
    }
    if (worldState.facts && Array.isArray(worldState.facts)) {
      facts.push(...worldState.facts.map((f) => `Fact: ${f}`));
    }

    return facts.join('\n');
  }

  /**
   * Generate a simple fix suggestion for an issue
   */
  private generateFixForIssue(issue: ValidationIssue): string | null {
    switch (issue.type) {
      case 'contradiction':
        return `Resolve contradiction: ${issue.description}. Consider revising one of the conflicting elements.`;
      case 'inconsistency':
        return `Address inconsistency: ${issue.description}. Ensure character or element behavior is consistent.`;
      case 'continuity-error':
        return `Fix timeline: ${issue.description}. Verify the sequence of events.`;
      case 'missing-context':
        return `Add context: ${issue.description}. Provide necessary background information.`;
      default:
        return null;
    }
  }

  /**
   * Use LLM to generate complex fixes for errors
   */
  private async generateComplexFixes(issues: ValidationIssue[]): Promise<string[]> {
    const issuesDescription = issues
      .filter((i) => i.severity === 'error')
      .map((i) => `- ${i.type}: ${i.description}`)
      .join('\n');

    const { system, prompt } = this.builder.build({
      templateId: COHERENCE_CHECK_TEMPLATE.id,
      variables: {
        content: `Please suggest specific fixes for these validation issues:\n${issuesDescription}`,
        worldContext: 'D&D fantasy setting',
      },
    });

    try {
      const response = await this.client.generate({
        model: this.model,
        prompt,
        system,
        options: {
          temperature: 0.5,
          num_predict: 500,
        },
      });

      // Extract suggestions from response
      const suggestions: string[] = [];
      const lines = response.response.split('\n');

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('-') || trimmed.startsWith('*') || /^\d+\. /.test(trimmed)) {
          suggestions.push(trimmed.replace(/^[-*\d.]\s*/, ''));
        }
      }

      return suggestions.filter((s) => s.length > 10);
    } catch {
      return [];
    }
  }
}

export default CoherenceAgent;