/**
 * RulesAgent - D&D 5th Edition rules validation agent
 *
 * Validates game mechanics for compliance with D&D 5e rules using AI assistance.
 * Checks combat mechanics, spell usage, item properties, and more.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';
import { RULES_CHECK_TEMPLATE } from '../prompts/templates/validation';

/**
 * Types of rules that can be validated
 */
export type RulesType = 'combat' | 'spell' | 'item' | 'skill' | 'ability' | 'movement';

/**
 * Context for rules checking
 */
export interface RulesCheck {
  /** The content to validate */
  content: string;
  /** Type of rules to check */
  type: RulesType;
  /** Optional context for validation */
  context?: {
    /** Character level for level-dependent checks */
    characterLevel?: number;
    /** Character class for class-specific rules */
    characterClass?: string;
    /** Spell level for spell validation */
    spellLevel?: number;
    /** Item rarity for item validation */
    itemRarity?: string;
  };
}

/**
 * Types of rules issues
 */
export type RulesIssueType = 'mechanics' | 'balance' | 'rules-violation' | 'clarification';

/**
 * Severity levels for rules issues
 */
export type RulesIssueSeverity = 'error' | 'warning' | 'info';

/**
 * A single issue found during rules validation
 */
export interface RulesIssue {
  /** Type of issue found */
  type: RulesIssueType;
  /** Description of the issue */
  description: string;
  /** Rulebook reference (PHB, DMG, etc.) */
  rulebook?: string;
  /** Page number in rulebook */
  page?: number;
  /** Severity of the issue */
  severity: RulesIssueSeverity;
  /** Suggested correction */
  correction?: string;
}

/**
 * Result of rules validation
 */
export interface RulesResult {
  /** Whether the content passes validation */
  approved: boolean;
  /** List of issues found */
  issues: RulesIssue[];
  /** Corrected version of the action (if applicable) */
  correctedAction?: string;
  /** Explanation of the validation result */
  explanation?: string;
}

/**
 * Default model to use for validation
 */
const DEFAULT_MODEL = 'llama2';

/**
 * Fallback result when AI validation fails
 */
const FALLBACK_RESULT: RulesResult = {
  approved: true,
  issues: [],
  explanation: 'Rules validation unavailable - proceeding with caution.',
};

/**
 * RulesAgent - Validates D&D 5e rules compliance
 *
 * Uses AI to validate game mechanics, spell usage, item properties,
 * and other D&D 5e rules while allowing for reasonable house rules.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder([RULES_CHECK_TEMPLATE]);
 * const agent = new RulesAgent(client, builder);
 *
 * const result = await agent.validate({
 *   content: 'A level 5 fighter attacks with a longsword dealing 1d8+5 damage',
 *   type: 'combat',
 *   context: { characterLevel: 5, characterClass: 'fighter' }
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues found:', result.issues);
 * }
 * ```
 */
export class RulesAgent {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;

  /**
   * Create a new RulesAgent
   *
   * @param client - OllamaClient instance for AI calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = DEFAULT_MODEL) {
    this.client = client;
    this.builder = builder;
    this.model = model;

    // Ensure the rules check template is registered
    if (!this.builder.hasTemplate(RULES_CHECK_TEMPLATE.id)) {
      this.builder.addTemplate(RULES_CHECK_TEMPLATE);
    }
  }

  /**
   * Validate content against D&D 5e rules
   *
   * @param check - The rules check to perform
   * @returns Promise resolving to validation result
   */
  async validate(check: RulesCheck): Promise<RulesResult> {
    try {
      const { system, prompt } = this.builder.build({
        templateId: RULES_CHECK_TEMPLATE.id,
        variables: {
          content: check.content,
          contentType: check.type,
          level: check.context?.characterLevel,
          class: check.context?.characterClass,
        },
        includeExamples: true,
      });

      const response = await this.client.chat({
        model: this.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        options: {
          temperature: 0.3, // Lower temperature for more consistent rule interpretation
        },
      });

      const content = response.message?.content?.trim();
      if (!content) {
        return FALLBACK_RESULT;
      }

      return this.parseValidationResponse(content);
    } catch (error) {
      console.error('Rules validation failed:', error instanceof Error ? error.message : 'Unknown error');
      return FALLBACK_RESULT;
    }
  }

  /**
   * Validate a combat action
   *
   * @param action - The combat action description
   * @param participants - Names of participants in the combat
   * @returns Promise resolving to list of issues found
   */
  async checkCombat(action: string, participants: string[]): Promise<RulesIssue[]> {
    const result = await this.validate({
      content: `Combat action: ${action}\nParticipants: ${participants.join(', ')}`,
      type: 'combat',
    });

    return result.issues;
  }

  /**
   * Validate spell usage
   *
   * @param spellName - Name of the spell being cast
   * @param casterLevel - Level of the caster
   * @returns Promise resolving to list of issues found
   */
  async checkSpell(spellName: string, casterLevel: number): Promise<RulesIssue[]> {
    const result = await this.validate({
      content: `Casting spell: ${spellName}`,
      type: 'spell',
      context: {
        characterLevel: casterLevel,
      },
    });

    return result.issues;
  }

  /**
   * Validate item properties and usage
   *
   * @param itemName - Name of the item
   * @param characterLevel - Level of the character using the item
   * @returns Promise resolving to list of issues found
   */
  async checkItem(itemName: string, characterLevel: number): Promise<RulesIssue[]> {
    const result = await this.validate({
      content: `Using item: ${itemName}`,
      type: 'item',
      context: {
        characterLevel,
      },
    });

    return result.issues;
  }

  /**
   * Get a detailed explanation of a rule
   *
   * @param issue - The issue to explain
   * @returns Promise resolving to explanation text
   */
  async explainRule(issue: RulesIssue): Promise<string> {
    try {
      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'You are a D&D 5th Edition rules expert. Explain rules clearly and concisely, citing rulebook references when possible. Focus on helping players and DMs understand the rule and why it exists.',
          },
          {
            role: 'user',
            content: `Explain this D&D 5e rules issue in detail:\n\nIssue: ${issue.description}\n${issue.rulebook ? `Rulebook: ${issue.rulebook}` : ''}\n\nProvide a clear explanation with examples if helpful.`,
          },
        ],
        options: {
          temperature: 0.4,
        },
      });

      return response.message?.content?.trim() ?? 'Unable to explain rule.';
    } catch (error) {
      console.error('Rule explanation failed:', error instanceof Error ? error.message : 'Unknown error');
      return 'Unable to explain rule due to an error.';
    }
  }

  /**
   * Parse the AI response into a structured RulesResult
   */
  private parseValidationResponse(content: string): RulesResult {
    const issues: RulesIssue[] = [];
    let approved = true;
    let correctedAction: string | undefined;
    let explanation: string | undefined;

    // Check for overall high severity marker
    const hasHighSeverity = /\*\*Severity[:]*\*\*\s*High/i.test(content);
    const hasMediumSeverity = /\*\*Severity[:]*\*\*\s*Medium/i.test(content);

    // Parse issues from the response
    const issueMatches = content.matchAll(/\*\*([^*]+)\*\*[:\s]*([^\n]+)/g);
    for (const match of issueMatches) {
      const label = match[1].trim();
      const description = match[2].trim();

      // Skip non-issue labels
      if (
        label.toLowerCase() === 'rules analysis' ||
        label.toLowerCase() === 'severity' ||
        label.toLowerCase() === 'recommendation'
      ) {
        continue;
      }

      const type = this.parseIssueType(label);

      // Determine severity based on content and label
      const severity = this.determineSeverity(content, description);

      issues.push({
        type,
        description,
        severity,
      });
    }

    // Look for specific "ISSUE FOUND" pattern
    const issueFoundMatch = content.match(/\*\*ISSUE FOUND[:]*\*\*\s*([\s\S]*?)(?=\*\*|$)/i);
    if (issueFoundMatch) {
      const issueContent = issueFoundMatch[1].trim();
      // Extract individual issues from the ISSUE FOUND section
      const bulletPoints = issueContent.match(/[-*]\s*([^\n]+)/g);
      if (bulletPoints) {
        for (const bullet of bulletPoints) {
          const desc = bullet.replace(/^[-*]\s*/, '').trim();
          if (desc && !issues.some((i) => i.description.includes(desc))) {
            issues.push({
              type: 'rules-violation',
              description: desc,
              severity: hasHighSeverity ? 'error' : hasMediumSeverity ? 'warning' : 'info',
            });
          }
        }
      } else {
        // Single issue description
        const singleIssue = issueContent.split('\n')[0].trim();
        if (singleIssue && !issues.some((i) => i.description.includes(singleIssue))) {
          issues.push({
            type: 'rules-violation',
            description: singleIssue,
            severity: hasHighSeverity ? 'error' : hasMediumSeverity ? 'warning' : 'info',
          });
        }
      }
    }

    // Look for specific issue patterns with "Cannot" or similar keywords
    const cannotPattern = /Cannot\s+([^\n.]+)/gi;
    let cannotMatch;
    while ((cannotMatch = cannotPattern.exec(content)) !== null) {
      const desc = `Cannot ${cannotMatch[1].trim()}`;
      if (!issues.some((i) => i.description.includes(desc))) {
        issues.push({
          type: 'rules-violation',
          description: desc,
          severity: 'error',
        });
      }
    }

    // Check if there are any errors (high severity issues)
    const hasErrors = issues.some(
      (issue) => issue.severity === 'error' || (issue.type === 'rules-violation' && issue.severity !== 'info')
    );

    if (hasErrors) {
      approved = false;
    }

    // Override approval if high severity found in content
    if (hasHighSeverity && issues.length > 0) {
      approved = false;
    }

    // Extract correction if present
    const correctionMatch = content.match(/\*\*Recommendation[:]*\*\*\s*([^\n]+(?:\n(?!\*\*)[^\n]*)*)/i);
    if (correctionMatch) {
      correctedAction = correctionMatch[1].trim();
    }

    // Alternative correction pattern
    if (!correctedAction) {
      const altCorrectionMatch = content.match(/Correct[ (]version[:]*\s*([^\n]+)/i);
      if (altCorrectionMatch) {
        correctedAction = altCorrectionMatch[1].trim();
      }
    }

    // Extract explanation summary
    const explanationMatch = content.match(/\*\*Severity[:]*\*\*\s*([^\n]+)/i);
    if (explanationMatch) {
      explanation = explanationMatch[1].trim();
    }

    // If no structured issues found but content mentions issues
    if (issues.length === 0) {
      const hasIssueKeywords = /issue|error|incorrect|invalid|cannot|should not|wrong|violation/i.test(content);
      if (hasIssueKeywords) {
        // Try to extract the main issue description
        const mainIssueMatch = content.match(/(?:issue|error|problem|incorrect)[:\s]+([^\n.]+)/i);
        if (mainIssueMatch) {
          issues.push({
            type: 'rules-violation',
            description: mainIssueMatch[1].trim(),
            severity: hasHighSeverity ? 'error' : 'warning',
          });
          if (hasHighSeverity) {
            approved = false;
          }
        }
      }
    }

    return {
      approved,
      issues,
      correctedAction,
      explanation,
    };
  }

  /**
   * Parse issue type from text
   */
  private parseIssueType(text: string): RulesIssueType {
    const lowerText = text.toLowerCase();

    if (lowerText.includes('mechanic') || lowerText.includes('combat')) {
      return 'mechanics';
    }
    if (lowerText.includes('balance') || lowerText.includes('power') || lowerText.includes('level')) {
      return 'balance';
    }
    if (lowerText.includes('violation') || lowerText.includes('invalid') || lowerText.includes('cannot')) {
      return 'rules-violation';
    }

    return 'clarification';
  }

  /**
   * Determine severity based on response content
   */
  private determineSeverity(fullContent: string, description: string): RulesIssueSeverity {
    const lowerContent = fullContent.toLowerCase();
    const lowerDesc = description.toLowerCase();

    // Check for explicit severity markers in the full content
    if (/\*\*severity[:]*\*\*\s*high/i.test(lowerContent)) {
      return 'error';
    }
    if (/\*\*severity[:]*\*\*\s*medium/i.test(lowerContent)) {
      return 'warning';
    }
    if (/\*\*severity[:]*\*\*\s*low/i.test(lowerContent)) {
      return 'info';
    }

    // Check for high severity keywords
    if (lowerContent.includes('high severity') || lowerContent.includes('high -')) {
      return 'error';
    }

    // Check for error indicators in description
    if (
      lowerDesc.includes('cannot') ||
      lowerDesc.includes('invalid') ||
      lowerDesc.includes('not allowed') ||
      lowerDesc.includes('impossible') ||
      lowerDesc.includes('do not') ||
      lowerDesc.includes('does not')
    ) {
      return 'error';
    }

    // Check for warning indicators
    if (
      lowerDesc.includes('should') ||
      lowerDesc.includes('recommended') ||
      lowerDesc.includes('consider') ||
      lowerDesc.includes('may') ||
      lowerDesc.includes('might')
    ) {
      return 'warning';
    }

    return 'info';
  }
}

export default RulesAgent;