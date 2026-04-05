/**
 * Tests for RuleBasedDecisionEngine
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RuleBasedDecisionEngine } from './RuleBasedDecision';
import type { AgentObservation } from '../perception/ObservationTypes';
import type { AgentGoal } from '../action/ActionTypes';

describe('RuleBasedDecisionEngine', () => {
  let engine: RuleBasedDecisionEngine;

  beforeEach(() => {
    engine = new RuleBasedDecisionEngine();
  });

  const createObservation = (overrides: Partial<AgentObservation> = {}): AgentObservation => ({
    state: 'exploring',
    currentRoom: {
      id: 'room-1',
      name: 'Test Room',
      description: 'A test room',
      exits: [],
      items: [],
      npcs: [],
      visited: true,
      visitCount: 1,
    },
    location: 'room-1',
    lastCommandSuccess: true,
    lastCommandMessage: '',
    stateChanges: [],
    availableExits: [{ direction: 'north', destinationId: 'room-2', used: false }],
    availableItems: [],
    availableNPCs: [],
    hp: 10,
    maxHp: 10,
    inCombat: false,
    inventory: [],
    inventoryCapacity: 10,
    inventoryCount: 0,
    activeQuests: [],
    completedQuests: [],
    worldKnowledge: {
      roomsDiscovered: 1,
      roomsExplored: 0,
      npcsMet: 0,
      itemsFound: 0,
      knownExits: new Map(),
      unexploredAreas: [],
    },
    isStuck: false,
    hasUnexploredExits: true,
    hasItemsToCollect: false,
    hasNPCsToTalk: false,
    hasActiveObjectives: false,
    questNeedsGuidance: false,
    ...overrides,
  });

  describe('goals', () => {
    it('should set goals', () => {
      const goals: AgentGoal[] = [
        { type: 'explore' },
        { type: 'complete-quest', questId: 'quest-1' },
      ];

      engine.setGoals(goals);
      const trackedGoals = engine.getGoals();

      expect(trackedGoals).toHaveLength(2);
      expect(trackedGoals[0].type).toBe('explore');
      expect(trackedGoals[1].type).toBe('complete-quest');
    });

    it('should add a goal', () => {
      engine.addGoal({ type: 'explore' });
      expect(engine.getGoals()).toHaveLength(1);

      engine.addGoal({ type: 'survive' });
      expect(engine.getGoals()).toHaveLength(2);
    });

    it('should remove a goal', () => {
      engine.setGoals([{ type: 'explore' }]);
      const goals = engine.getGoals();

      engine.removeGoal(goals[0].id);
      expect(engine.getGoals()).toHaveLength(0);
    });

    it('should get active goal', () => {
      engine.setGoals([
        { type: 'explore', priority: 5 },
        { type: 'survive', priority: 10 },
      ]);

      const activeGoal = engine.getActiveGoal();
      expect(activeGoal?.type).toBe('survive'); // Higher priority
    });
  });

  describe('decide', () => {
    it('should use combat rule when in combat', async () => {
      const observation = createObservation({
        state: 'in-combat',
        inCombat: true,
        enemies: [{ id: 'enemy-1', name: 'Goblin', hp: 5, maxHp: 5, isPlayer: false, conditions: [] }],
      });

      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('attack');
      expect(decision.method).toBe('rule-based');
      expect(decision.confidence).toBe(0.9);
    });

    it('should use flee rule when hp is low', async () => {
      const observation = createObservation({
        state: 'in-combat',
        inCombat: true,
        hp: 1,
        maxHp: 10,
        enemies: [{ id: 'enemy-1', name: 'Goblin', hp: 5, maxHp: 5, isPlayer: false, conditions: [] }],
      });

      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('move');
      expect(decision.reasoning).toContain('survive-flee');
    });

    it('should use dialogue rule when in dialogue', async () => {
      const observation = createObservation({
        state: 'in-dialogue',
        availableNPCs: [{ id: 'npc-1', name: 'Guard', talked: false, topicsDiscussed: [] }],
      });

      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('talk');
    });

    it('should explore unexplored exits', async () => {
      const observation = createObservation({
        hasUnexploredExits: true,
        availableExits: [
          { direction: 'north', destinationId: 'room-2', used: false },
        ],
      });

      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('move');
      if (decision.action.type === 'move') {
        expect(decision.action.direction).toBe('north');
      }
    });

    it('should talk to NPCs', async () => {
      const observation = createObservation({
        hasNPCsToTalk: true,
        availableNPCs: [
          { id: 'npc-1', name: 'Guard', talked: false, topicsDiscussed: [] },
        ],
      });

      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('talk');
    });

    it('should collect items', async () => {
      const observation = createObservation({
        hasItemsToCollect: true,
        availableItems: [
          { id: 'item-1', name: 'Sword', examined: false },
        ],
      });

      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('take');
    });

    it('should look around when no other rules match', async () => {
      const observation = createObservation({
        hasUnexploredExits: false,
        hasItemsToCollect: false,
        hasNPCsToTalk: false,
        availableExits: [],
        availableItems: [],
        availableNPCs: [],
      });

      const decision = await engine.decide(observation);

      // The look-around rule (priority 10) always matches with condition () => true
      expect(decision.action.type).toBe('look');
      expect(decision.method).toBe('rule-based');
    });
  });

  describe('custom rules', () => {
    it('should add custom rule', async () => {
      engine.addRule({
        name: 'custom-rule',
        priority: 200, // Higher than default
        condition: (obs) => obs.location === 'room-1',
        action: () => ({ type: 'wait' }),
      });

      const observation = createObservation({ location: 'room-1' });
      const decision = await engine.decide(observation);

      expect(decision.action.type).toBe('wait');
      expect(decision.reasoning).toContain('custom-rule');
    });

    it('should remove custom rule', async () => {
      engine.addRule({
        name: 'custom-rule',
        priority: 200,
        condition: () => true,
        action: () => ({ type: 'wait' }),
      });

      engine.removeRule('custom-rule');

      const observation = createObservation();
      const decision = await engine.decide(observation);

      // Should fall back to default rules
      expect(decision.action.type).not.toBe('wait');
    });
  });

  describe('action history', () => {
    it('should track action history', async () => {
      const observation = createObservation({
        hasUnexploredExits: true,
        availableExits: [{ direction: 'north', used: false }],
      });

      await engine.decide(observation);
      await engine.decide(observation);

      const history = engine.getActionHistory();
      expect(history).toHaveLength(2);
    });

    it('should clear action history', async () => {
      const observation = createObservation();
      await engine.decide(observation);

      engine.clearActionHistory();
      expect(engine.getActionHistory()).toHaveLength(0);
    });

    it('should limit history size', async () => {
      const observation = createObservation();

      for (let i = 0; i < 60; i++) {
        await engine.decide(observation);
      }

      const history = engine.getActionHistory();
      expect(history.length).toBeLessThanOrEqual(50);
    });
  });

  describe('goal progress', () => {
    it('should update goal progress', () => {
      engine.setGoals([{ type: 'explore' }]);
      const goals = engine.getGoals();

      engine.updateGoalProgress(goals[0].id, 50);

      const updatedGoals = engine.getGoals();
      expect(updatedGoals[0].progress).toBe(50);
    });
  });
});