/**
 * Agent Session - Main session class for AI player agent
 *
 * Manages the agent's connection to the game and coordinates
 * perception, decision-making, and action execution.
 */

import type { Game } from '@mudnd/core-engine';
import type { CommandResult } from '@mudnd/shared';
import { AIService } from '@mudnd/ai-service';
import { ActionExecutor } from './action/ActionExecutor';
import { PerceptionEngine } from './perception/PerceptionEngine';
import { WorldModel } from './perception/WorldModel';
import { HybridDecisionEngine } from './decision/HybridDecision';
import type { AgentAction, AgentActionResult, AgentGoal, AgentStats, AgentState } from './action/ActionTypes';
import type { AgentObservation } from './perception/ObservationTypes';

/**
 * Options for creating an agent session
 */
export interface AgentSessionOptions {
  /** Goals for the agent */
  goals?: AgentGoal[];
  /** Maximum turns before stopping */
  maxTurns?: number;
  /** Delay between actions (ms) */
  actionDelay?: number;
  /** Whether to use LLM for decisions */
  useLLM?: boolean;
  /** Model for LLM decisions */
  model?: 'glm-5:cloud' | 'qwen3.5:9b' | 'qwen3.5:27b';
  /** Whether to log actions */
  verbose?: boolean;
  /** Called on each action */
  onAction?: (action: AgentAction, result: AgentActionResult) => void;
  /** Called on each decision */
  onDecision?: (decision: { action: AgentAction; reasoning: string; method: string; confidence: number }) => void;
  /** Called when stuck */
  onStuck?: () => void;
}

/**
 * Agent Session
 *
 * @example
 * ```typescript
 * const game = new Game(world, player);
 * const session = new AgentSession(game, {
 *   goals: [{ type: 'explore' }],
 *   maxTurns: 100,
 * });
 *
 * // Run agent
 * const stats = await session.run();
 * console.log(`Explored ${stats.roomsVisited.size} rooms`);
 *
 * // Or step manually
 * const observation = session.getObservation();
 * const decision = await session.decide(observation);
 * const result = await session.execute(decision.action);
 * ```
 */
export class AgentSession {
  private game: Game;
  private aiService?: AIService;
  private actionExecutor: ActionExecutor;
  private perceptionEngine: PerceptionEngine;
  private worldModel: WorldModel;
  private decisionEngine: HybridDecisionEngine;
  private options: Required<AgentSessionOptions>;

  private running: boolean = false;
  private turnCount: number = 0;
  private startTime: number = 0;
  private stats: AgentStats;

  constructor(game: Game, options?: AgentSessionOptions) {
    this.game = game;
    this.options = {
      goals: [],
      maxTurns: 100,
      actionDelay: 100,
      useLLM: true,
      model: 'glm-5:cloud',
      verbose: false,
      onAction: () => {},
      onDecision: () => {},
      onStuck: () => {},
      ...options,
    };

    // Initialize components
    this.worldModel = new WorldModel();
    this.actionExecutor = new ActionExecutor(game);
    this.perceptionEngine = new PerceptionEngine(game, this.worldModel);

    // Initialize AI service if using LLM
    if (this.options.useLLM) {
      this.aiService = new AIService();
      this.decisionEngine = new HybridDecisionEngine(this.aiService, {
        model: this.options.model,
        verbose: this.options.verbose,
      });
    } else {
      // Create without AI service (rule-based only)
      this.decisionEngine = new HybridDecisionEngine({} as AIService, {
        model: this.options.model,
      });
    }

    // Set initial goals
    this.decisionEngine.setGoals(this.options.goals);

    // Initialize stats
    this.stats = this.createEmptyStats();
  }

  /**
   * Run the agent until completion or max turns
   */
  async run(): Promise<AgentStats> {
    this.running = true;
    this.startTime = Date.now();
    this.turnCount = 0;
    let previousRoomId: string | null = null;
    let previousAction: AgentAction | null = null;

    // Initial look to get bearings
    await this.execute({ type: 'look' });

    while (this.running && this.turnCount < this.options.maxTurns) {
      const observation = this.getObservation();

      // Check termination conditions
      if (observation.state === 'dead') {
        this.log('Agent died, stopping');
        break;
      }

      if (observation.state === 'completed') {
        this.log('Agent completed goals, stopping');
        break;
      }

      // Track previous room for exit marking
      previousRoomId = observation.location;

      // Make a decision
      const decision = await this.decide(observation);
      this.options.onDecision({
        action: decision.action,
        reasoning: decision.reasoning,
        method: decision.method,
        confidence: decision.confidence,
      });

      // Track the action we're about to execute
      previousAction = decision.action;

      // Execute the action
      const result = await this.execute(decision.action);
      this.options.onAction(decision.action, result);

      // Mark exit as used after successful move
      if (result.success && previousAction?.type === 'move' && previousRoomId) {
        const direction = (previousAction as any).direction;
        if (direction) {
          this.worldModel.markExitUsed(previousRoomId, direction);
        }
      }

      // Mark exit as blocked after failed move
      if (!result.success && previousAction?.type === 'move' && previousRoomId) {
        const direction = (previousAction as any).direction;
        const lowerMsg = result.message.toLowerCase();
        if (direction && (lowerMsg.includes('nowhere') || lowerMsg.includes('cannot') || lowerMsg.includes('blocked') || lowerMsg.includes('locked'))) {
          this.worldModel.markExitBlocked(previousRoomId, direction);
        }
      }

      // Mark NPC as talked after successful talk
      if (result.success && previousAction?.type === 'talk') {
        const npcName = (previousAction as any).npc;
        if (npcName) {
          // Find NPC by name in current room and mark as talked
          // Use current room since talk doesn't change location
          const currentRoomId = this.game.player.currentRoomId;
          const room = currentRoomId ? this.game.world.getRoom(currentRoomId) : null;
          if (room) {
            const npc = room.npcs.find((n: any) => n.name.toLowerCase() === npcName.toLowerCase());
            if (npc) {
              this.worldModel.markNPCTalked(npc.id, (previousAction as any).topic);
              if (this.options.verbose) {
                console.log(`[AgentSession] Marked NPC as talked: ${npc.id} (${npc.name})`);
              }
            } else {
              if (this.options.verbose) {
                console.log(`[AgentSession] NPC not found: ${npcName} in room ${currentRoomId}`);
              }
            }
          }
        }
      }

      // Mark item as collected after successful take
      if (result.success && previousAction?.type === 'take') {
        const itemName = (previousAction as any).item;
        if (itemName) {
          // Find item by name in current room and mark as collected
          // Use current room since that's where the item was
          const currentRoomId = this.game.player.currentRoomId;
          for (const [id, item] of this.worldModel.getRoom(currentRoomId || '')?.items || []) {
            if (item.name.toLowerCase() === itemName.toLowerCase()) {
              this.worldModel.markItemCollected(id);
              this.stats.itemsCollected++;
              break;
            }
          }
        }
      }

      // Update stats
      this.updateStats(result);

      // Handle stuck
      if (observation.isStuck) {
        this.options.onStuck();
        this.decisionEngine.recordFailure();
      } else {
        this.decisionEngine.recordSuccess();
      }

      this.turnCount++;

      // Delay between actions
      if (this.options.actionDelay > 0) {
        await this.sleep(this.options.actionDelay);
      }
    }

    this.running = false;
    this.stats.duration = Date.now() - this.startTime;
    this.stats.totalTurns = this.turnCount;
    this.stats.commandsPerMinute = (this.stats.totalCommands / (this.stats.duration / 60000)) || 0;

    // Pull NPC/item stats from world model
    const worldStats = this.worldModel.getStats();
    // Convert npcsMet to Set for compatibility
    this.stats.npcsEncountered = new Set(this.worldModel.getNPCs().keys());

    return { ...this.stats };
  }

  /**
   * Stop the agent
   */
  stop(): void {
    this.running = false;
  }

  /**
   * Get current observation
   */
  getObservation(): AgentObservation {
    // Execute a look to get current state
    const lookResult = this.game.processCommand('look');
    return this.perceptionEngine.parse(lookResult);
  }

  /**
   * Make a decision based on observation
   */
  async decide(observation: AgentObservation): Promise<{ action: AgentAction; reasoning: string; method: string; confidence: number }> {
    const decision = await this.decisionEngine.decide(observation);
    return {
      action: decision.action,
      reasoning: decision.reasoning,
      method: decision.method,
      confidence: decision.confidence,
    };
  }

  /**
   * Execute an action
   */
  async execute(action: AgentAction): Promise<AgentActionResult> {
    this.log(`Executing: ${JSON.stringify(action)}`);
    return this.actionExecutor.execute(action);
  }

  /**
   * Get the underlying game
   */
  getGame(): Game {
    return this.game;
  }

  /**
   * Get the world model
   */
  getWorldModel(): WorldModel {
    return this.worldModel;
  }

  /**
   * Get current stats
   */
  getStats(): AgentStats {
    return { ...this.stats };
  }

  /**
   * Get turn count
   */
  getTurnCount(): number {
    return this.turnCount;
  }

  /**
   * Check if agent is running
   */
  isRunning(): boolean {
    return this.running;
  }

  /**
   * Set goals
   */
  setGoals(goals: AgentGoal[]): void {
    this.decisionEngine.setGoals(goals);
  }

  /**
   * Add a goal
   */
  addGoal(goal: AgentGoal): void {
    this.decisionEngine.addGoal(goal);
  }

  /**
   * Reset the session
   */
  reset(): void {
    this.turnCount = 0;
    this.running = false;
    this.worldModel.clear();
    this.actionExecutor.clearActionLog();
    this.decisionEngine.clearDecisionLog();
    this.stats = this.createEmptyStats();
  }

  // ============================================
  // Private Methods
  // ============================================

  private createEmptyStats(): AgentStats {
    return {
      totalCommands: 0,
      successfulCommands: 0,
      failedCommands: 0,
      roomsVisited: new Set(),
      npcsEncountered: new Set(),
      itemsCollected: 0,
      combatEncounters: 0,
      questsCompleted: 0,
      totalTurns: 0,
      duration: 0,
      commandsPerMinute: 0,
      llmCalls: 0,
      ruleBasedDecisions: 0,
    };
  }

  private updateStats(result: AgentActionResult): void {
    this.stats.totalCommands++;
    if (result.success) {
      this.stats.successfulCommands++;
    } else {
      this.stats.failedCommands++;
    }

    // Track rooms visited
    const roomId = this.game.player.currentRoomId;
    if (roomId) {
      this.stats.roomsVisited.add(roomId);
    }

    // Update LLM vs rule-based counts
    const decisionStats = this.decisionEngine.getStats();
    this.stats.llmCalls = decisionStats.llmPowered;
    this.stats.ruleBasedDecisions = decisionStats.ruleBased;
  }

  private log(message: string): void {
    if (this.options.verbose) {
      console.log(`[AgentSession] ${message}`);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default AgentSession;