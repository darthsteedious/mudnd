import { describe, it, expect, beforeEach } from 'vitest';
import { TradeSync, TradeSession, TradeSide } from './TradeSync';
import type { Item } from '@mudnd/shared';

// Helper to create test items
function createItem(id: string, name: string, weight: number = 1, value: number = 0): Item {
  return {
    id,
    name,
    description: `A ${name}`,
    takeable: true,
    weight,
    value
  };
}

// Helper to create a mock player inventory provider
function createMockPlayer(playerId: string, items: Item[] = [], gold: number = 0, capacity: number = 100) {
  return {
    id: playerId,
    inventory: {
      items: [...items],
      capacity,
      get weight() {
        return this.items.reduce((sum, i) => sum + (i.weight ?? 0), 0);
      }
    },
    gold
  };
}

describe('TradeSync', () => {
  let tradeSync: TradeSync;
  let playerA: ReturnType<typeof createMockPlayer>;
  let playerB: ReturnType<typeof createMockPlayer>;
  let sword: Item;
  let shield: Item;
  let potion: Item;

  beforeEach(() => {
    tradeSync = new TradeSync();
    sword = createItem('sword-1', 'Sword', 5, 10);
    shield = createItem('shield-1', 'Shield', 8, 15);
    potion = createItem('potion-1', 'Health Potion', 0.5, 5);

    playerA = createMockPlayer('player-a', [sword], 100);
    playerB = createMockPlayer('player-b', [shield, potion], 50);
  });

  describe('requestTrade', () => {
    it('should create a pending trade session', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      expect(session.id).toBeDefined();
      expect(session.status).toBe('pending');
      expect(session.playerA.playerId).toBe('player-a');
      expect(session.playerB.playerId).toBe('player-b');
    });

    it('should initialize both sides with empty items and zero gold', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      expect(session.playerA.items).toEqual([]);
      expect(session.playerA.gold).toBe(0);
      expect(session.playerA.confirmed).toBe(false);
      expect(session.playerB.items).toEqual([]);
      expect(session.playerB.gold).toBe(0);
      expect(session.playerB.confirmed).toBe(false);
    });

    it('should throw error if player tries to trade with themselves', () => {
      expect(() => tradeSync.requestTrade('player-a', 'player-a')).toThrow(
        'Cannot trade with yourself'
      );
    });
  });

  describe('acceptTrade', () => {
    it('should change trade status to accepted', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      tradeSync.acceptTrade(session.id, 'player-b');

      const acceptedSession = tradeSync.getTrade(session.id);
      expect(acceptedSession?.status).toBe('accepted');
    });

    it('should throw error if trade does not exist', () => {
      expect(() => tradeSync.acceptTrade('nonexistent', 'player-b')).toThrow(
        'Trade not found'
      );
    });

    it('should throw error if acceptor is not the target player', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      expect(() => tradeSync.acceptTrade(session.id, 'player-c')).toThrow(
        'Only the target player can accept the trade'
      );
    });

    it('should throw error if trade is not in pending status', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      expect(() => tradeSync.acceptTrade(session.id, 'player-b')).toThrow(
        'Trade is not pending'
      );
    });
  });

  describe('rejectTrade', () => {
    it('should cancel the trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      tradeSync.rejectTrade(session.id, 'player-b');

      const rejectedSession = tradeSync.getTrade(session.id);
      expect(rejectedSession?.status).toBe('cancelled');
    });

    it('should throw error if rejector is not the target player', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      expect(() => tradeSync.rejectTrade(session.id, 'player-c')).toThrow(
        'Only the target player can reject the trade'
      );
    });
  });

  describe('addToTrade', () => {
    it('should add items to player side of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: (playerId, itemId) => playerId === 'player-a' && itemId === 'sword-1'
      });

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.playerA.items).toHaveLength(1);
      expect(updatedSession?.playerA.items[0]).toEqual(sword);
    });

    it('should add gold to player side of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      tradeSync.addToTrade(session.id, 'player-a', [], 50, {
        hasItem: () => false,
        hasGold: (playerId, amount) => playerId === 'player-a' && amount <= 100
      });

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.playerA.gold).toBe(50);
    });

    it('should throw error if player does not have the item', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      expect(() =>
        tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
          hasItem: () => false
        })
      ).toThrow('Player does not have item');
    });

    it('should throw error if player does not have enough gold', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      expect(() =>
        tradeSync.addToTrade(session.id, 'player-a', [], 200, {
          hasItem: () => false,
          hasGold: () => false
        })
      ).toThrow('Player does not have enough gold');
    });

    it('should throw error if trade is not in accepted status', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      expect(() =>
        tradeSync.addToTrade(session.id, 'player-a', [sword], 0, { hasItem: () => true })
      ).toThrow('Trade is not active');
    });

    it('should throw error if player is not part of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      expect(() =>
        tradeSync.addToTrade(session.id, 'player-c', [sword], 0, { hasItem: () => true })
      ).toThrow('Player is not part of this trade');
    });

    it('should reset confirmation when items are added', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.confirmTrade(session.id, 'player-a');

      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: () => true
      });

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.playerA.confirmed).toBe(false);
      expect(updatedSession?.playerB.confirmed).toBe(false);
    });
  });

  describe('removeFromTrade', () => {
    it('should remove items from player side of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: () => true
      });

      tradeSync.removeFromTrade(session.id, 'player-a', [sword], 0);

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.playerA.items).toHaveLength(0);
    });

    it('should remove gold from player side of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.addToTrade(session.id, 'player-a', [], 50, {
        hasItem: () => false,
        hasGold: () => true
      });

      tradeSync.removeFromTrade(session.id, 'player-a', [], 30);

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.playerA.gold).toBe(20);
    });

    it('should throw error if player tries to remove item not in trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      expect(() =>
        tradeSync.removeFromTrade(session.id, 'player-a', [sword], 0)
      ).toThrow('Item not in trade');
    });

    it('should throw error if player tries to remove more gold than in trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.addToTrade(session.id, 'player-a', [], 50, {
        hasItem: () => false,
        hasGold: () => true
      });

      expect(() =>
        tradeSync.removeFromTrade(session.id, 'player-a', [], 100)
      ).toThrow('Cannot remove more gold than in trade');
    });
  });

  describe('confirmTrade', () => {
    it('should mark player side as confirmed', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      tradeSync.confirmTrade(session.id, 'player-a');

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.playerA.confirmed).toBe(true);
      expect(updatedSession?.playerB.confirmed).toBe(false);
    });

    it('should change status to confirmed when both players confirm', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');

      const updatedSession = tradeSync.getTrade(session.id);
      expect(updatedSession?.status).toBe('confirmed');
    });

    it('should throw error if player is not part of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      expect(() => tradeSync.confirmTrade(session.id, 'player-c')).toThrow(
        'Player is not part of this trade'
      );
    });
  });

  describe('cancelTrade', () => {
    it('should cancel the trade from either player', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      tradeSync.cancelTrade(session.id, 'player-a');

      const cancelledSession = tradeSync.getTrade(session.id);
      expect(cancelledSession?.status).toBe('cancelled');
    });

    it('should throw error if canceller is not part of trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      expect(() => tradeSync.cancelTrade(session.id, 'player-c')).toThrow(
        'Player is not part of this trade'
      );
    });

    it('should throw error if trade is already completed', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');
      tradeSync.executeTrade(session.id, {
        transferItem: () => {},
        transferGold: () => true,
        canReceiveItems: () => true
      });

      expect(() => tradeSync.cancelTrade(session.id, 'player-a')).toThrow(
        'Cannot cancel completed trade'
      );
    });
  });

  describe('executeTrade', () => {
    it('should execute trade and mark as completed', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: () => true
      });
      tradeSync.addToTrade(session.id, 'player-b', [shield], 0, {
        hasItem: () => true
      });
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');

      let transferredItems: Array<{ from: string; to: string; item: Item }> = [];
      let transferredGold: Array<{ from: string; to: string; amount: number }> = [];

      tradeSync.executeTrade(session.id, {
        transferItem: (from, to, item) => {
          transferredItems.push({ from, to, item });
        },
        transferGold: (from, to, amount) => {
          transferredGold.push({ from, to, amount });
          return true;
        },
        canReceiveItems: () => true
      });

      const completedSession = tradeSync.getTrade(session.id);
      expect(completedSession?.status).toBe('completed');
      expect(transferredItems).toHaveLength(2);
      expect(transferredItems.find(t => t.from === 'player-a')?.item).toEqual(sword);
      expect(transferredItems.find(t => t.from === 'player-b')?.item).toEqual(shield);
    });

    it('should transfer gold in both directions', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.addToTrade(session.id, 'player-a', [], 50, {
        hasItem: () => false,
        hasGold: () => true
      });
      tradeSync.addToTrade(session.id, 'player-b', [], 20, {
        hasItem: () => false,
        hasGold: () => true
      });
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');

      let goldTransfers: Array<{ from: string; to: string; amount: number }> = [];

      tradeSync.executeTrade(session.id, {
        transferItem: () => {},
        transferGold: (from, to, amount) => {
          goldTransfers.push({ from, to, amount });
          return true;
        },
        canReceiveItems: () => true
      });

      expect(goldTransfers).toHaveLength(2);
      expect(goldTransfers.find(t => t.from === 'player-a')?.amount).toBe(50);
      expect(goldTransfers.find(t => t.from === 'player-b')?.amount).toBe(20);
    });

    it('should throw error if trade is not confirmed by both parties', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.confirmTrade(session.id, 'player-a');

      expect(() =>
        tradeSync.executeTrade(session.id, {
          transferItem: () => {},
          transferGold: () => true,
          canReceiveItems: () => true
        })
      ).toThrow('Trade must be confirmed by both parties');
    });

    it('should check if receiving player has inventory space', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: () => true
      });
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');

      expect(() =>
        tradeSync.executeTrade(session.id, {
          transferItem: () => {},
          transferGold: () => true,
          canReceiveItems: (playerId) => playerId !== 'player-b'
        })
      ).toThrow('player-b does not have enough inventory space');
    });

    it('should rollback on transfer failure', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      // Add items from both sides so there are multiple transfers
      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: () => true
      });
      tradeSync.addToTrade(session.id, 'player-b', [shield], 0, {
        hasItem: () => true
      });
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');

      // Simulate a failure during second item transfer (player-b's shield)
      let callCount = 0;
      expect(() =>
        tradeSync.executeTrade(session.id, {
          transferItem: () => {
            callCount++;
            if (callCount === 2) {
              throw new Error('Transfer failed');
            }
          },
          transferGold: () => true,
          canReceiveItems: () => true
        })
      ).toThrow('Transfer failed');

      // Trade should be cancelled after rollback
      const failedSession = tradeSync.getTrade(session.id);
      expect(failedSession?.status).toBe('cancelled');
    });
  });

  describe('getTrade', () => {
    it('should return undefined for non-existent trade', () => {
      expect(tradeSync.getTrade('nonexistent')).toBeUndefined();
    });

    it('should return the trade session', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');

      const retrieved = tradeSync.getTrade(session.id);
      expect(retrieved).toEqual(session);
    });
  });

  describe('getPendingTrades', () => {
    it('should return all pending trades for a player', () => {
      tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.requestTrade('player-a', 'player-c');
      tradeSync.requestTrade('player-b', 'player-c');

      // player-a is involved in 2 trades (as playerA in both)
      const pendingForA = tradeSync.getPendingTrades('player-a');
      expect(pendingForA).toHaveLength(2);

      // player-b is involved in 2 trades (as playerB in trade 1, as playerA in trade 3)
      const pendingForB = tradeSync.getPendingTrades('player-b');
      expect(pendingForB).toHaveLength(2);

      // player-c is involved in 2 trades (as playerB in both)
      const pendingForC = tradeSync.getPendingTrades('player-c');
      expect(pendingForC).toHaveLength(2);
    });

    it('should not include accepted trades', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      const pending = tradeSync.getPendingTrades('player-b');
      expect(pending).toHaveLength(0);
    });
  });

  describe('edge cases', () => {
    it('should handle empty trades (no items or gold)', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');
      tradeSync.confirmTrade(session.id, 'player-a');
      tradeSync.confirmTrade(session.id, 'player-b');

      let executed = false;
      tradeSync.executeTrade(session.id, {
        transferItem: () => { executed = true; },
        transferGold: () => { executed = true; return true; },
        canReceiveItems: () => true
      });

      const completedSession = tradeSync.getTrade(session.id);
      expect(completedSession?.status).toBe('completed');
      expect(executed).toBe(false); // No transfers needed for empty trade
    });

    it('should handle adding same item multiple times to same trade', () => {
      const session = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session.id, 'player-b');

      // First addition should succeed
      tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
        hasItem: () => true
      });

      // Second addition of same item should fail (item already in trade)
      expect(() =>
        tradeSync.addToTrade(session.id, 'player-a', [sword], 0, {
          hasItem: () => true
        })
      ).toThrow('Item already in trade');
    });

    it('should handle multiple trades between same players', () => {
      const session1 = tradeSync.requestTrade('player-a', 'player-b');
      tradeSync.acceptTrade(session1.id, 'player-b');
      tradeSync.confirmTrade(session1.id, 'player-a');
      tradeSync.confirmTrade(session1.id, 'player-b');
      tradeSync.executeTrade(session1.id, {
        transferItem: () => {},
        transferGold: () => true,
        canReceiveItems: () => true
      });

      // Should allow a new trade after previous one completes
      const session2 = tradeSync.requestTrade('player-a', 'player-b');
      expect(session2.status).toBe('pending');
    });
  });
});