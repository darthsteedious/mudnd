import { EventEmitter } from 'events';

/**
 * Represents a combatant in the initiative order.
 */
export interface Combatant {
  /** Unique identifier for the combatant */
  id: string;
  /** Display name of the combatant */
  name: string;
  /** Initiative roll result */
  initiative: number;
  /** Whether this is a player character (true) or NPC/monster (false) */
  isPlayer: boolean;
  /** Dexterity modifier for tiebreaker */
  dexterityModifier?: number;
}

/**
 * Represents an action taken during combat.
 */
export interface CombatAction {
  /** Type of combat action */
  type: 'attack' | 'cast' | 'item' | 'move' | 'wait';
  /** Target of the action (optional) */
  target?: string;
  /** Additional action data (roll results, damage, conditions, etc.) */
  data?: CombatActionData;
}

/**
 * Additional data for combat actions.
 */
export interface CombatActionData {
  /** Dice roll information */
  roll?: {
    result: number;
    modifier: number;
    total: number;
  };
  /** Damage dealt */
  damage?: number;
  /** Target's remaining HP after damage */
  targetHP?: number;
  /** Healing applied */
  healing?: number;
  /** Condition applied or removed */
  condition?: string;
  /** Whether condition is applied (true) or removed (false) */
  applied?: boolean;
  /** Duration of condition in rounds */
  duration?: number;
  /** Spell or item used */
  spell?: string;
  item?: string;
  /** Movement data */
  newPosition?: { x: number; y: number };
  /** Any additional custom data */
  [key: string]: unknown;
}

/**
 * Combat event types.
 */
export type CombatEventType =
  | 'combat:start'
  | 'combat:end'
  | 'combat:turn'
  | 'combat:action'
  | 'combatant:join'
  | 'combatant:leave'
  | 'turn:timeout';

/**
 * Combat event payload.
 */
export interface CombatEvent<P = unknown> {
  /** Event type */
  type: CombatEventType;
  /** Encounter ID */
  encounterId: string;
  /** Event payload */
  payload?: P;
}

/**
 * Combat start event payload.
 */
export interface CombatStartPayload {
  participants: Combatant[];
}

/**
 * Combat end event payload.
 */
export interface CombatEndPayload {
  encounterId: string;
}

/**
 * Turn change event payload.
 */
export interface TurnPayload {
  playerId: string;
  round: number;
}

/**
 * Combat action event payload.
 */
export interface ActionPayload {
  playerId: string;
  action: CombatAction;
  broadcast: boolean;
}

/**
 * Combatant join event payload.
 */
export interface JoinPayload {
  combatant: Combatant;
}

/**
 * Combatant leave event payload.
 */
export interface LeavePayload {
  playerId: string;
}

/**
 * Turn timeout event payload.
 */
export interface TimeoutPayload {
  playerId: string;
}

/**
 * Pending action from a player.
 */
interface PendingAction {
  playerId: string;
  action: CombatAction;
  timestamp: Date;
}

/**
 * Combat state for a single encounter.
 */
export interface CombatState {
  /** Unique encounter identifier */
  encounterId: string;
  /** Whether combat is active */
  isActive: boolean;
  /** Current round number */
  round: number;
  /** All participants in combat */
  participants: Combatant[];
  /** Turn order by participant ID (sorted by initiative) */
  turnOrder: string[];
  /** Index in turnOrder for current turn */
  turnIndex: number;
  /** ID of combatant whose turn it is */
  activeTurn: string;
  /** Actions submitted this turn */
  pendingActions: PendingAction[];
  /** Whether turn timer has been started */
  turnTimerStarted: boolean;
}

/**
 * Options for starting combat.
 */
export interface StartCombatOptions {
  /** Turn timeout in milliseconds (0 to disable) */
  turnTimeoutMs?: number;
}

/**
 * Options for submitting an action.
 */
export interface SubmitActionOptions {
  /** Whether to advance turn after submitting */
  advanceTurn?: boolean;
}

/**
 * Manages turn-based combat synchronization across multiple players.
 * Handles initiative order, turn queuing, action broadcasting, and turn notifications.
 */
export class CombatSync extends EventEmitter {
  private combats: Map<string, CombatState> = new Map();
  private turnTimers: Map<string, NodeJS.Timeout> = new Map();
  private defaultTurnTimeoutMs: number;

  constructor(defaultTurnTimeoutMs: number = 60000) {
    super();
    this.defaultTurnTimeoutMs = defaultTurnTimeoutMs;
  }

  /**
   * Starts a new combat encounter.
   * @param encounterId Unique identifier for this encounter
   * @param participants Array of combatants participating in combat
   * @param options Optional configuration
   */
  startCombat(
    encounterId: string,
    participants: Combatant[],
    options: StartCombatOptions = {}
  ): void {
    if (this.combats.has(encounterId)) {
      throw new Error(`Combat already exists for encounter: ${encounterId}`);
    }

    // Sort by initiative descending
    const sortedParticipants = [...participants].sort((a, b) => {
      if (b.initiative !== a.initiative) {
        return b.initiative - a.initiative;
      }
      // Tiebreaker: higher DEX goes first
      const dexA = a.dexterityModifier ?? 0;
      const dexB = b.dexterityModifier ?? 0;
      return dexB - dexA;
    });

    const turnOrder = sortedParticipants.map(p => p.id);
    const activeTurn = turnOrder[0] ?? '';

    const state: CombatState = {
      encounterId,
      isActive: true,
      round: 1,
      participants: sortedParticipants,
      turnOrder,
      turnIndex: 0,
      activeTurn,
      pendingActions: [],
      turnTimerStarted: false
    };

    this.combats.set(encounterId, state);

    // Start turn timer
    const timeoutMs = options.turnTimeoutMs ?? this.defaultTurnTimeoutMs;
    if (timeoutMs > 0 && turnOrder.length > 0) {
      this.startTurnTimer(encounterId, timeoutMs);
      state.turnTimerStarted = true;
    }

    this.emit('combat:start', {
      encounterId,
      participants: sortedParticipants
    });
  }

  /**
   * Ends a combat encounter and cleans up state.
   * @param encounterId The encounter to end
   */
  endCombat(encounterId: string): void {
    const state = this.combats.get(encounterId);
    if (!state) {
      return; // Combat doesn't exist, nothing to do
    }

    state.isActive = false;
    this.clearTurnTimer(encounterId);
    this.combats.delete(encounterId);

    this.emit('combat:end', { encounterId });
  }

  /**
   * Submits an action for the current turn.
   * @param encounterId The encounter ID
   * @param playerId The player submitting the action
   * @param action The combat action
   * @param options Optional submission options
   */
  submitAction(
    encounterId: string,
    playerId: string,
    action: CombatAction,
    options: SubmitActionOptions = {}
  ): void {
    const state = this.combats.get(encounterId);
    if (!state) {
      throw new Error(`Combat not found: ${encounterId}`);
    }

    // Verify player is in combat (check this first for better error messages)
    const participant = state.participants.find(p => p.id === playerId);
    if (!participant) {
      throw new Error(`Player ${playerId} is not a participant in this combat`);
    }

    // Verify it's this player's turn
    if (state.activeTurn !== playerId) {
      throw new Error(`Not your turn. Current turn: ${state.activeTurn}`);
    }

    // Record pending action
    const pendingAction: PendingAction = {
      playerId,
      action,
      timestamp: new Date()
    };
    state.pendingActions.push(pendingAction);

    // Broadcast action to all participants
    this.emit('combat:action', {
      encounterId,
      playerId,
      action,
      broadcast: true
    });

    // Advance turn if requested
    if (options.advanceTurn) {
      this.advanceTurn(encounterId);
    }
  }

  /**
   * Advances to the next turn in initiative order.
   * @param encounterId The encounter ID
   */
  advanceTurn(encounterId: string): void {
    const state = this.combats.get(encounterId);
    if (!state || state.turnOrder.length === 0) {
      return;
    }

    // Clear pending actions for previous turn
    state.pendingActions = [];

    // Clear previous turn timer
    this.clearTurnTimer(encounterId);

    // Advance to next combatant
    state.turnIndex++;
    if (state.turnIndex >= state.turnOrder.length) {
      state.turnIndex = 0;
      state.round++;
    }

    state.activeTurn = state.turnOrder[state.turnIndex] ?? '';

    // Emit turn:start event for new turn
    this.emit('combat:turn', {
      encounterId,
      playerId: state.activeTurn,
      round: state.round
    });

    // Start new turn timer
    this.startTurnTimer(encounterId, this.defaultTurnTimeoutMs);
    state.turnTimerStarted = true;
  }

  /**
   * Adds a combatant to an ongoing combat.
   * @param encounterId The encounter ID
   * @param combatant The combatant to add
   */
  joinCombat(encounterId: string, combatant: Combatant): void {
    const state = this.combats.get(encounterId);
    if (!state) {
      throw new Error(`Combat not found: ${encounterId}`);
    }

    // Check for duplicate
    if (state.participants.find(p => p.id === combatant.id)) {
      throw new Error(`Combatant ${combatant.id} is already in combat`);
    }

    // Add participant
    state.participants.push(combatant);

    // Insert into turn order at correct position
    const insertIndex = state.turnOrder.findIndex(id => {
      const p = state.participants.find(part => part.id === id);
      if (!p) return false;
      return p.initiative < combatant.initiative;
    });

    if (insertIndex === -1) {
      // Add to end
      state.turnOrder.push(combatant.id);
    } else {
      // Insert at position
      state.turnOrder.splice(insertIndex, 0, combatant.id);
      // Adjust turn index if needed
      if (insertIndex <= state.turnIndex) {
        state.turnIndex++;
      }
    }

    this.emit('combatant:join', {
      encounterId,
      combatant
    });
  }

  /**
   * Removes a combatant from combat.
   * @param encounterId The encounter ID
   * @param playerId The player to remove
   */
  leaveCombat(encounterId: string, playerId: string): void {
    const state = this.combats.get(encounterId);
    if (!state) {
      return;
    }

    const participantIndex = state.participants.findIndex(p => p.id === playerId);
    if (participantIndex === -1) {
      return; // Not in combat
    }

    const turnIndex = state.turnOrder.indexOf(playerId);

    // Remove from participants
    state.participants.splice(participantIndex, 1);

    // Remove from turn order
    if (turnIndex !== -1) {
      state.turnOrder.splice(turnIndex, 1);

      // If it was their turn, advance to next
      if (state.activeTurn === playerId) {
        // Clear timer for this turn
        this.clearTurnTimer(encounterId);

        if (state.turnOrder.length === 0) {
          // Last participant - emit leave event first, then end combat
          this.emit('combatant:leave', {
            encounterId,
            playerId
          });
          this.combats.delete(encounterId);
          this.emit('combat:end', { encounterId });
          return;
        }

        // Adjust turn index if needed
        if (turnIndex < state.turnIndex) {
          state.turnIndex--;
        } else if (turnIndex === state.turnIndex) {
          // They were the current turn - don't advance index,
          // just let the next person go
          if (state.turnIndex >= state.turnOrder.length) {
            state.turnIndex = 0;
            state.round++;
          }
        }

        state.activeTurn = state.turnOrder[state.turnIndex] ?? '';

        // Emit turn event for new active combatant
        this.emit('combat:turn', {
          encounterId,
          playerId: state.activeTurn,
          round: state.round
        });
        this.startTurnTimer(encounterId, this.defaultTurnTimeoutMs);
      } else {
        // Adjust turn index if removed player was before current
        if (turnIndex < state.turnIndex) {
          state.turnIndex--;
        }
      }
    }

    this.emit('combatant:leave', {
      encounterId,
      playerId
    });
  }

  /**
   * Gets the current combat state for an encounter.
   * @param encounterId The encounter ID
   * @returns The combat state or undefined if not found
   */
  getCombatState(encounterId: string): CombatState | undefined {
    return this.combats.get(encounterId);
  }

  /**
   * Gets the combatant whose turn it currently is.
   * @param encounterId The encounter ID
   * @returns The active combatant or undefined
   */
  getActiveCombatant(encounterId: string): Combatant | undefined {
    const state = this.combats.get(encounterId);
    if (!state || !state.activeTurn) {
      return undefined;
    }
    return state.participants.find(p => p.id === state.activeTurn);
  }

  /**
   * Checks if it's a specific player's turn.
   * @param encounterId The encounter ID
   * @param playerId The player ID to check
   * @returns True if it's that player's turn
   */
  isPlayerTurn(encounterId: string, playerId: string): boolean {
    const state = this.combats.get(encounterId);
    if (!state) {
      return false;
    }
    return state.activeTurn === playerId;
  }

  /**
   * Starts a turn timer for auto-skip on timeout.
   */
  private startTurnTimer(encounterId: string, timeoutMs: number): void {
    if (timeoutMs <= 0) {
      return;
    }

    // Clear any existing timer
    this.clearTurnTimer(encounterId);

    const timer = setTimeout(() => {
      const state = this.combats.get(encounterId);
      if (!state || !state.isActive) {
        return;
      }

      const playerId = state.activeTurn;

      // Emit timeout event
      this.emit('turn:timeout', {
        encounterId,
        playerId
      });

      // Auto-advance turn
      this.advanceTurn(encounterId);
    }, timeoutMs);

    this.turnTimers.set(encounterId, timer);
  }

  /**
   * Clears the turn timer for an encounter.
   */
  private clearTurnTimer(encounterId: string): void {
    const timer = this.turnTimers.get(encounterId);
    if (timer) {
      clearTimeout(timer);
      this.turnTimers.delete(encounterId);
    }
  }

  /**
   * Removes all event listeners and clears all combats.
   */
  override removeAllListeners(): this {
    super.removeAllListeners();
    this.combats.clear();
    this.turnTimers.forEach(timer => clearTimeout(timer));
    this.turnTimers.clear();
    return this;
  }
}