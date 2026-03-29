/**
 * ToneAgent - Campaign tone consistency validation agent
 *
 * Validates content against campaign tone settings, detects tone mismatches,
 * and provides suggestions for adjusting content to match target tone.
 */

import { OllamaClient } from '../client/OllamaClient';
import { PromptBuilder } from '../client/PromptBuilder';

/**
 * Supported campaign tones
 */
export type CampaignTone = 'serious' | 'lighthearted' | 'dark' | 'heroic' | 'horror' | 'whimsical';

/**
 * Input for tone validation
 */
export interface ToneCheck {
  /** Content to validate */
  content: string;
  /** Expected campaign tone */
  expectedTone: CampaignTone;
  /** Optional context for validation */
  context?: string;
}

/**
 * Types of tone issues
 */
export type ToneIssueType = 'tone-mismatch' | 'inappropriate-content' | 'style-break';

/**
 * Severity levels for tone issues
 */
export type ToneIssueSeverity = 'error' | 'warning';

/**
 * A single tone issue found during validation
 */
export interface ToneIssue {
  /** Type of issue found */
  type: ToneIssueType;
  /** Description of the issue */
  description: string;
  /** Severity of the issue */
  severity: ToneIssueSeverity;
  /** Optional suggestion for fixing the issue */
  suggestedFix?: string;
}

/**
 * Result of a tone check
 */
export interface ToneResult {
  /** Whether content passes tone validation */
  approved: boolean;
  /** Detected tone from analysis */
  detectedTone: CampaignTone;
  /** Confidence level 0-1 for detected tone */
  confidence: number;
  /** List of issues found */
  issues: ToneIssue[];
  /** Suggestions for improving tone alignment */
  suggestions: string[];
}

/**
 * Tone detection result
 */
export interface ToneDetection {
  /** Detected tone */
  tone: CampaignTone;
  /** Confidence level 0-1 */
  confidence: number;
}

/**
 * Default model to use for validation
 */
const DEFAULT_MODEL = 'llama2';

/**
 * Tone characteristics mapping
 */
const TONE_CHARACTERISTICS: Record<CampaignTone, string[]> = {
  serious: [
    'formal language',
    'gravitas',
    'weight',
    'solemnity',
    'measured pacing',
    'thoughtful descriptions',
    'realistic consequences',
    'dignified dialogue',
  ],
  lighthearted: [
    'humor',
    'puns',
    'casual language',
    'playful descriptions',
    'witty dialogue',
    'fun encounters',
    'lighthearted situations',
    'optimistic tone',
  ],
  dark: [
    'grim atmosphere',
    'ominous descriptions',
    'death themes',
    'despair',
    'moral ambiguity',
    'gritty realism',
    'bleak circumstances',
    'foreboding',
  ],
  heroic: [
    'triumph',
    'valor',
    'glory',
    'epic descriptions',
    'noble causes',
    'brave actions',
    'inspiring moments',
    'legendary feats',
  ],
  horror: [
    'fear',
    'dread',
    'suspense',
    'unknown threats',
    'unsettling descriptions',
    'tension',
    'creepy atmosphere',
    'psychological horror',
  ],
  whimsical: [
    'magical',
    'playful',
    'fantastical',
    'enchanted descriptions',
    'whimsical creatures',
    'surreal elements',
    'fairy-tale quality',
    'wonder',
  ],
};

/**
 * ToneAgent - Validates campaign tone consistency
 *
 * Uses AI to analyze content for tone alignment, detect mismatches,
 * and suggest adjustments to maintain campaign atmosphere.
 *
 * @example
 * ```typescript
 * const client = new OllamaClient();
 * const builder = new PromptBuilder();
 * const agent = new ToneAgent(client, builder);
 *
 * const result = await agent.validate({
 *   content: 'The gallant knight slays the dragon with a mighty blow!',
 *   expectedTone: 'heroic'
 * });
 *
 * if (!result.approved) {
 *   console.log('Issues:', result.issues);
 *   console.log('Suggestions:', result.suggestions);
 * }
 * ```
 */
export class ToneAgent {
  private client: OllamaClient;
  private builder: PromptBuilder;
  private model: string;
  private readonly toneCharacteristics: Map<CampaignTone, string[]>;

  /**
   * Create a new ToneAgent
   *
   * @param client - OllamaClient instance for AI calls
   * @param builder - PromptBuilder for constructing prompts
   * @param model - Model name to use (default: 'llama2')
   */
  constructor(client: OllamaClient, builder: PromptBuilder, model: string = DEFAULT_MODEL) {
    this.client = client;
    this.builder = builder;
    this.model = model;

    // Initialize tone characteristics map
    this.toneCharacteristics = new Map<CampaignTone, string[]>(
      Object.entries(TONE_CHARACTERISTICS) as [CampaignTone, string[]][]
    );
  }

  /**
   * Validate content tone
   *
   * Performs comprehensive tone check comparing detected tone
   * against expected tone and identifying any mismatches.
   *
   * @param check - Tone check configuration
   * @returns Promise resolving to tone validation result
   */
  async validate(check: ToneCheck): Promise<ToneResult> {
    try {
      // First detect the tone of the content
      const detection = await this.detectTone(check.content);

      // Determine if tone matches expected
      const approved = detection.tone === check.expectedTone || detection.confidence < 0.6;

      // If tones match with high confidence, return approved
      if (detection.tone === check.expectedTone && detection.confidence >= 0.7) {
        return {
          approved: true,
          detectedTone: detection.tone,
          confidence: detection.confidence,
          issues: [],
          suggestions: [],
        };
      }

      // Analyze for specific tone issues
      const issues = await this.analyzeToneIssues(check.content, check.expectedTone, detection);

      // Generate suggestions for improvement
      const suggestions = await this.generateSuggestions(
        check.content,
        check.expectedTone,
        detection.tone,
        issues
      );

      return {
        approved: approved && issues.filter((i) => i.severity === 'error').length === 0,
        detectedTone: detection.tone,
        confidence: detection.confidence,
        issues,
        suggestions,
      };
    } catch (error) {
      console.error('Tone validation failed:', error instanceof Error ? error.message : 'Unknown error');
      return this.createFallbackResult(check.content, check.expectedTone);
    }
  }

  /**
   * Detect the tone of content
   *
   * @param content - Content to analyze
   * @returns Promise resolving to detected tone and confidence
   */
  async detectTone(content: string): Promise<ToneDetection> {
    try {
      const toneDescriptions = Array.from(this.toneCharacteristics.entries())
        .map(([tone, characteristics]) => `${tone}: ${characteristics.join(', ')}`)
        .join('\n');

      const prompt = `Analyze the following D&D content and determine its tone. Available tones:

${toneDescriptions}

Content to analyze:
${content}

Respond with ONLY a JSON object containing:
1. "tone": one of [serious, lighthearted, dark, heroic, horror, whimsical]
2. "confidence": a number between 0 and 1

Example: {"tone": "heroic", "confidence": 0.85}`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'You are a D&D tone analyzer. Identify the dominant tone in D&D content and provide a confidence score. Respond only with valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
        options: {
          temperature: 0.2,
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent) {
        return this.fallbackToneDetection(content);
      }

      // Parse JSON response
      try {
        // Extract JSON from response (handle cases where model adds extra text)
        const jsonMatch = responseContent.match(/\{[^}]+\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const tone = this.validateTone(parsed.tone);
          const confidence = this.validateConfidence(parsed.confidence);

          return { tone, confidence };
        }
      } catch {
        // JSON parsing failed, use fallback
      }

      return this.fallbackToneDetection(content);
    } catch (error) {
      console.error('Tone detection failed:', error instanceof Error ? error.message : 'Unknown error');
      return this.fallbackToneDetection(content);
    }
  }

  /**
   * Adjust content to match target tone
   *
   * @param content - Original content
   * @param targetTone - Desired tone
   * @returns Promise resolving to adjusted content
   */
  async adjustTone(content: string, targetTone: CampaignTone): Promise<string> {
    try {
      const characteristics = this.getToneGuidelines(targetTone);
      const characteristicList = characteristics.join(', ');

      const prompt = `Rewrite the following D&D content to match a ${targetTone} tone.

Target tone characteristics: ${characteristicList}

Original content:
${content}

Requirements:
- Maintain the core meaning and key information
- Adjust descriptions, dialogue, and atmosphere to match the target tone
- Keep similar length unless tone requires more/less detail
- Preserve any names, locations, and key facts

Provide ONLY the rewritten content, no explanations.`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are a D&D content editor specializing in tone adjustment. Rewrite content to match the specified tone while preserving essential information.`,
          },
          { role: 'user', content: prompt },
        ],
        options: {
          temperature: 0.7,
        },
      });

      const adjustedContent = response.message?.content?.trim();
      // Return original content if response is empty or whitespace only
      if (!adjustedContent || adjustedContent.length === 0) {
        return content;
      }
      return adjustedContent;
    } catch (error) {
      console.error('Tone adjustment failed:', error instanceof Error ? error.message : 'Unknown error');
      return content;
    }
  }

  /**
   * Get tone guidelines and characteristics
   *
   * @param tone - Tone to get guidelines for
   * @returns Array of characteristic descriptions
   */
  getToneGuidelines(tone: CampaignTone): string[] {
    return this.toneCharacteristics.get(tone) ?? TONE_CHARACTERISTICS[tone];
  }

  /**
   * Analyze content for specific tone issues
   */
  private async analyzeToneIssues(
    content: string,
    expectedTone: CampaignTone,
    detection: ToneDetection
  ): Promise<ToneIssue[]> {
    try {
      const expectedCharacteristics = this.getToneGuidelines(expectedTone);
      const detectedCharacteristics = this.getToneGuidelines(detection.tone);

      const prompt = `Analyze this D&D content for tone issues.

Expected tone: ${expectedTone} (${expectedCharacteristics.join(', ')})
Detected tone: ${detection.tone} (${detectedCharacteristics.join(', ')})
Confidence: ${detection.confidence}

Content:
${content}

Identify specific tone mismatches, inappropriate content, or style breaks.
For each issue, provide:
- type: "tone-mismatch", "inappropriate-content", or "style-break"
- description: what's wrong
- severity: "error" for major issues, "warning" for minor issues
- suggestedFix: how to fix it

Format each issue as:
TYPE: [type]
DESCRIPTION: [description]
SEVERITY: [severity]
SUGGESTED_FIX: [suggestion]

List issues or respond with "NO ISSUES FOUND" if content matches expected tone well.`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'You are a D&D tone consistency checker. Identify specific tone issues and provide actionable suggestions.',
          },
          { role: 'user', content: prompt },
        ],
        options: {
          temperature: 0.3,
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent || responseContent.includes('NO ISSUES FOUND')) {
        return [];
      }

      return this.parseToneIssues(responseContent);
    } catch (error) {
      console.error('Tone issue analysis failed:', error instanceof Error ? error.message : 'Unknown error');
      return [];
    }
  }

  /**
   * Parse tone issues from AI response
   */
  private parseToneIssues(response: string): ToneIssue[] {
    const issues: ToneIssue[] = [];

    // Split by issue blocks
    const issueBlocks = response.split(/(?=TYPE:)/i).filter((block) => block.trim());

    for (const block of issueBlocks) {
      const typeMatch = block.match(/TYPE:\s*(tone-mismatch|inappropriate-content|style-break)/i);
      const descMatch = block.match(/DESCRIPTION:\s*([^\n]+)/i);
      const severityMatch = block.match(/SEVERITY:\s*(error|warning)/i);
      const fixMatch = block.match(/SUGGESTED_FIX:\s*([^\n]+)/i);

      if (typeMatch && descMatch) {
        const type = typeMatch[1].toLowerCase() as ToneIssueType;
        const description = descMatch[1].trim();
        const severity = severityMatch?.[1].toLowerCase() as ToneIssueSeverity;
        const suggestedFix = fixMatch?.[1].trim();

        issues.push({
          type,
          description,
          severity: severity ?? 'warning',
          suggestedFix,
        });
      }
    }

    return issues;
  }

  /**
   * Generate suggestions for tone improvement
   */
  private async generateSuggestions(
    content: string,
    expectedTone: CampaignTone,
    detectedTone: CampaignTone,
    issues: ToneIssue[]
  ): Promise<string[]> {
    if (issues.length === 0 && detectedTone === expectedTone) {
      return [];
    }

    try {
      const characteristics = this.getToneGuidelines(expectedTone);

      const prompt = `Generate brief suggestions for adjusting this content to match a ${expectedTone} tone.

${expectedTone} characteristics: ${characteristics.join(', ')}

Current issues:
${issues.map((i) => `- ${i.type}: ${i.description}`).join('\n')}

Provide 2-4 specific, actionable suggestions. Each suggestion should be one line.
Format as a simple list with each suggestion on a new line.`;

      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a D&D writing coach. Provide concise, actionable tone adjustment suggestions.',
          },
          { role: 'user', content: prompt },
        ],
        options: {
          temperature: 0.4,
        },
      });

      const responseContent = response.message?.content?.trim();
      if (!responseContent) {
        return [];
      }

      // Parse suggestions from response
      const suggestions = responseContent
        .split('\n')
        .map((line) => line.replace(/^[-*]\s*/, '').trim())
        .filter((line) => line.length > 0 && !line.startsWith('Suggestion') && line.length < 200);

      return suggestions.slice(0, 4);
    } catch (error) {
      console.error('Suggestion generation failed:', error instanceof Error ? error.message : 'Unknown error');
      return [];
    }
  }

  /**
   * Validate and normalize tone value
   */
  private validateTone(tone: unknown): CampaignTone {
    const validTones: CampaignTone[] = ['serious', 'lighthearted', 'dark', 'heroic', 'horror', 'whimsical'];
    if (typeof tone === 'string' && validTones.includes(tone as CampaignTone)) {
      return tone as CampaignTone;
    }
    return 'serious'; // Default fallback
  }

  /**
   * Validate and normalize confidence value
   */
  private validateConfidence(confidence: unknown): number {
    if (typeof confidence === 'number') {
      return Math.max(0, Math.min(1, confidence));
    }
    if (typeof confidence === 'string') {
      const parsed = parseFloat(confidence);
      if (!isNaN(parsed)) {
        return Math.max(0, Math.min(1, parsed));
      }
    }
    return 0.5; // Default medium confidence
  }

  /**
   * Fallback tone detection using keyword analysis
   */
  private fallbackToneDetection(content: string): ToneDetection {
    const contentLower = content.toLowerCase();

    // Simple keyword-based detection
    const toneScores: Record<CampaignTone, number> = {
      serious: 0,
      lighthearted: 0,
      dark: 0,
      heroic: 0,
      horror: 0,
      whimsical: 0,
    };

    // Score each tone based on keyword presence
    const toneKeywords: Record<CampaignTone, string[]> = {
      serious: ['solemn', 'grave', 'heavy', 'weight', 'consequences', 'responsibility'],
      lighthearted: ['joke', 'laugh', 'chuckle', 'grin', 'merry', 'cheerful', 'playful'],
      dark: ['dark', 'grim', 'bleak', 'death', 'despair', 'shadow', 'doom', 'corruption'],
      heroic: ['hero', 'valor', 'glory', 'triumph', 'brave', 'noble', 'victory', 'honor'],
      horror: ['fear', 'dread', 'terror', 'horror', 'creep', 'unsettling', 'nightmare', 'scream'],
      whimsical: ['magic', 'enchant', 'whimsy', 'fairy', 'sparkle', 'wonder', 'fantastic', 'mystical'],
    };

    for (const [tone, keywords] of Object.entries(toneKeywords)) {
      for (const keyword of keywords) {
        if (contentLower.includes(keyword)) {
          toneScores[tone as CampaignTone]++;
        }
      }
    }

    // Find the highest scoring tone
    let maxTone: CampaignTone = 'serious';
    let maxScore = 0;

    for (const [tone, score] of Object.entries(toneScores)) {
      if (score > maxScore) {
        maxScore = score;
        maxTone = tone as CampaignTone;
      }
    }

    // Calculate confidence based on score difference
    const totalMatches = Object.values(toneScores).reduce((a, b) => a + b, 0);
    const confidence = totalMatches > 0 ? Math.min(0.8, 0.4 + maxScore * 0.1) : 0.3;

    return {
      tone: maxTone,
      confidence,
    };
  }

  /**
   * Create a fallback result when AI validation fails
   */
  private createFallbackResult(content: string, expectedTone: CampaignTone): ToneResult {
    const detection = this.fallbackToneDetection(content);
    const approved = detection.tone === expectedTone;

    const issues: ToneIssue[] = [];
    if (!approved) {
      issues.push({
        type: 'tone-mismatch',
        description: `Content detected as ${detection.tone} instead of expected ${expectedTone} tone`,
        severity: 'warning',
        suggestedFix: `Adjust content to better match ${expectedTone} tone characteristics: ${this.getToneGuidelines(expectedTone).join(', ')}`,
      });
    }

    return {
      approved,
      detectedTone: detection.tone,
      confidence: detection.confidence,
      issues,
      suggestions: issues.length > 0 ? [this.getToneGuidelines(expectedTone)[0]] : [],
    };
  }
}

export default ToneAgent;