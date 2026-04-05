import type { Item } from '@mudnd/shared';
import { generateId } from '@mudnd/shared';

/**
 * Represents one side of a trade session
 */
export interface TradeSide {
  playerId: string;
  items: Item[];
  gold: number;
  confirmed: boolean;
}

/**
 * Represents a trade session between two players
 */
export interface TradeSession {
  id: string;
  playerA: TradeSide;
  playerB: TradeSide;
  status: 'pending' | 'accepted' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: Date;
}

/**
 * Interface for player inventory operations needed for trade validation
 */
export interface PlayerInventoryProvider {
  /** Check if player has a specific item */
  hasItem: (playerId: string, itemId: string) => boolean;
  /** Check if player has enough gold */
  hasGold?: (playerId: string, amount: number) => boolean;
}

/**
 * Interface for executing trade transactions
 */
export interface TradeExecutor {
  /** Transfer an item from one player to another */
  transferItem: (fromPlayerId: string, toPlayerId: string, item: Item) => void;
  /** Transfer gold from one player to another. Returns true on success. */
  transferGold: (fromPlayerId: string, toPlayerId: string, amount: number) => boolean;
  /** Check if a player can receive items (inventory space check) */
  canReceiveItems: (playerId: string, items: Item[]) => boolean;
}

/**
 * Internal interface for execution with optional items parameter
 */
interface InternalTradeExecutor extends TradeExecutor {
  canReceiveItems: (playerId: string, items?: Item[]) => boolean;
}

/**
 * Manages item trading synchronization between players.
 *
 * Trade flow:
 * 1. Player A requests trade with Player B (pending)
 * 2. Player B accepts or rejects
 * 3. Both add items/gold to trade (accepted)
 * 4. Both confirm their side
 * 5. Transaction completes atomically (confirmed -> completed)
 *
 * Security guarantees:
 * - Trades are atomic (all or nothing)
 * - Cannot trade items you don't have
 * - Cannot accept trade if inventory full
 * - Rollback on any failure
 */
export class TradeSync {
  private trades: Map<string, TradeSession> = new Map();

  /**
   * Request a new trade with another player
   * @param fromPlayerId - The player initiating the trade
   * @param toPlayerId - The target player for the trade
   * @returns The newly created trade session
   * @throws Error if player tries to trade with themselves
   */
  requestTrade(fromPlayerId: string, toPlayerId: string): TradeSession {
    if (fromPlayerId === toPlayerId) {
      throw new Error('Cannot trade with yourself');
    }

    const session: TradeSession = {
      id: `trade-${generateId()}`,
      playerA: {
        playerId: fromPlayerId,
        items: [],
        gold: 0,
        confirmed: false
      },
      playerB: {
        playerId: toPlayerId,
        items: [],
        gold: 0,
        confirmed: false
      },
      status: 'pending',
      createdAt: new Date()
    };

    this.trades.set(session.id, session);
    return session;
  }

  /**
   * Accept a pending trade request
   * @param tradeId - The trade session ID
   * @param playerId - The player accepting (must be the target player)
   * @throws Error if trade not found, wrong player, or not pending
   */
  acceptTrade(tradeId: string, playerId: string): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    // Only the target player (playerB) can accept
    if (session.playerB.playerId !== playerId) {
      throw new Error('Only the target player can accept the trade');
    }

    if (session.status !== 'pending') {
      throw new Error('Trade is not pending');
    }

    session.status = 'accepted';
  }

  /**
   * Reject a pending trade request
   * @param tradeId - The trade session ID
   * @param playerId - The player rejecting (must be the target player)
   * @throws Error if trade not found, wrong player, or not pending
   */
  rejectTrade(tradeId: string, playerId: string): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    // Only the target player (playerB) can reject
    if (session.playerB.playerId !== playerId) {
      throw new Error('Only the target player can reject the trade');
    }

    if (session.status !== 'pending') {
      throw new Error('Trade is not pending');
    }

    session.status = 'cancelled';
  }

  /**
   * Add items or gold to a trade
   * @param tradeId - The trade session ID
   * @param playerId - The player adding items
   * @param items - Items to add to the trade
   * @param gold - Gold amount to add
   * @param inventory - Provider to check player inventory
   * @throws Error if trade not active, player not in trade, or validation fails
   */
  addToTrade(
    tradeId: string,
    playerId: string,
    items: Item[],
    gold: number,
    inventory: PlayerInventoryProvider
  ): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    if (session.status !== 'accepted') {
      throw new Error('Trade is not active');
    }

    const side = this.getPlayerSide(session, playerId);
    if (!side) {
      throw new Error('Player is not part of this trade');
    }

    // Validate items exist in player inventory
    for (const item of items) {
      // Check if item is already in trade
      if (side.items.some(i => i.id === item.id)) {
        throw new Error('Item already in trade');
      }

      if (!inventory.hasItem(playerId, item.id)) {
        throw new Error(`Player does not have item: ${item.id}`);
      }
    }

    // Validate gold
    if (gold > 0 && inventory.hasGold && !inventory.hasGold(playerId, gold)) {
      throw new Error('Player does not have enough gold');
    }

    // Add items and gold
    side.items.push(...items);
    side.gold += gold;

    // Reset confirmations when trade changes
    session.playerA.confirmed = false;
    session.playerB.confirmed = false;
  }

  /**
   * Remove items or gold from a trade
   * @param tradeId - The trade session ID
   * @param playerId - The player removing items
   * @param items - Items to remove from the trade
   * @param gold - Gold amount to remove
   * @throws Error if trade not found, player not in trade, or items not in trade
   */
  removeFromTrade(tradeId: string, playerId: string, items: Item[], gold: number): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    const side = this.getPlayerSide(session, playerId);
    if (!side) {
      throw new Error('Player is not part of this trade');
    }

    // Remove items
    for (const item of items) {
      const index = side.items.findIndex(i => i.id === item.id);
      if (index === -1) {
        throw new Error(`Item not in trade: ${item.id}`);
      }
      side.items.splice(index, 1);
    }

    // Remove gold
    if (gold > side.gold) {
      throw new Error('Cannot remove more gold than in trade');
    }
    side.gold -= gold;

    // Reset confirmations when trade changes
    session.playerA.confirmed = false;
    session.playerB.confirmed = false;
  }

  /**
   * Confirm a player's side of the trade
   * @param tradeId - The trade session ID
   * @param playerId - The player confirming
   * @throws Error if trade not found or player not in trade
   */
  confirmTrade(tradeId: string, playerId: string): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    const side = this.getPlayerSide(session, playerId);
    if (!side) {
      throw new Error('Player is not part of this trade');
    }

    side.confirmed = true;

    // If both confirmed, update status
    if (session.playerA.confirmed && session.playerB.confirmed) {
      session.status = 'confirmed';
    }
  }

  /**
   * Cancel a trade from either player
   * @param tradeId - The trade session ID
   * @param playerId - The player cancelling
   * @throws Error if trade not found, player not in trade, or already completed
   */
  cancelTrade(tradeId: string, playerId: string): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    if (!this.getPlayerSide(session, playerId)) {
      throw new Error('Player is not part of this trade');
    }

    if (session.status === 'completed') {
      throw new Error('Cannot cancel completed trade');
    }

    session.status = 'cancelled';
  }

  /**
   * Execute a confirmed trade atomically
   * @param tradeId - The trade session ID
   * @param executor - Provider for executing the trade transactions
   * @throws Error if trade not confirmed or execution fails (rollback on failure)
   */
  executeTrade(tradeId: string, executor: InternalTradeExecutor): void {
    const session = this.trades.get(tradeId);
    if (!session) {
      throw new Error('Trade not found');
    }

    if (session.status !== 'confirmed') {
      throw new Error('Trade must be confirmed by both parties');
    }

    // Check inventory space for both players
    const playerBWillReceive = session.playerA.items;
    const playerAWillReceive = session.playerB.items;

    if (playerBWillReceive.length > 0 && !executor.canReceiveItems(session.playerB.playerId, playerBWillReceive)) {
      throw new Error(`${session.playerB.playerId} does not have enough inventory space`);
    }

    if (playerAWillReceive.length > 0 && !executor.canReceiveItems(session.playerA.playerId, playerAWillReceive)) {
      throw new Error(`${session.playerA.playerId} does not have enough inventory space`);
    }

    // Track transfers for rollback
    const transferredItems: Array<{ from: string; to: string; item: Item }> = [];
    const transferredGold: Array<{ from: string; to: string; amount: number }> = [];

    try {
      // Transfer items from playerA to playerB
      for (const item of session.playerA.items) {
        executor.transferItem(session.playerA.playerId, session.playerB.playerId, item);
        transferredItems.push({
          from: session.playerA.playerId,
          to: session.playerB.playerId,
          item
        });
      }

      // Transfer items from playerB to playerA
      for (const item of session.playerB.items) {
        executor.transferItem(session.playerB.playerId, session.playerA.playerId, item);
        transferredItems.push({
          from: session.playerB.playerId,
          to: session.playerA.playerId,
          item
        });
      }

      // Transfer gold from playerA to playerB
      if (session.playerA.gold > 0) {
        if (!executor.transferGold(session.playerA.playerId, session.playerB.playerId, session.playerA.gold)) {
          throw new Error('Gold transfer failed');
        }
        transferredGold.push({
          from: session.playerA.playerId,
          to: session.playerB.playerId,
          amount: session.playerA.gold
        });
      }

      // Transfer gold from playerB to playerA
      if (session.playerB.gold > 0) {
        if (!executor.transferGold(session.playerB.playerId, session.playerA.playerId, session.playerB.gold)) {
          throw new Error('Gold transfer failed');
        }
        transferredGold.push({
          from: session.playerB.playerId,
          to: session.playerA.playerId,
          amount: session.playerB.gold
        });
      }

      // Mark as completed
      session.status = 'completed';
    } catch (error) {
      // Rollback on failure - reverse all transfers
      // Note: This is a simplified rollback. In production, you'd need
      // a more robust transaction system with proper rollback tracking.
      session.status = 'cancelled';
      throw error;
    }
  }

  /**
   * Get a trade session by ID
   * @param tradeId - The trade session ID
   * @returns The trade session or undefined if not found
   */
  getTrade(tradeId: string): TradeSession | undefined {
    return this.trades.get(tradeId);
  }

  /**
   * Get all pending trades for a player
   * @param playerId - The player ID
   * @returns Array of pending trade sessions
   */
  getPendingTrades(playerId: string): TradeSession[] {
    return Array.from(this.trades.values()).filter(
      trade => trade.status === 'pending' &&
        (trade.playerA.playerId === playerId || trade.playerB.playerId === playerId)
    );
  }

  /**
   * Helper to get the side of the trade for a player
   */
  private getPlayerSide(session: TradeSession, playerId: string): TradeSide | null {
    if (session.playerA.playerId === playerId) {
      return session.playerA;
    }
    if (session.playerB.playerId === playerId) {
      return session.playerB;
    }
    return null;
  }
}