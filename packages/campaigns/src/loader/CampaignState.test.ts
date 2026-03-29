import { describe, it, expect, beforeEach } from 'vitest';
import { CampaignStateManager, CampaignState } from './CampaignState';
import { QuestLine } from '../built-in/Campaign';

describe('CampaignStateManager', () => {
  let manager: CampaignStateManager;
  let state: CampaignState;

  beforeEach(() => {
    manager = new CampaignStateManager();
    state = manager.createInitialState('test-campaign');
  });

  describe('createInitialState', () => {
    it('should create state with correct initial values', () => {
      expect(state.campaignId).toBe('test-campaign');
      expect(state.currentChapter).toBe('chapter-1');
      expect(state.currentLocation).toBe('');
      expect(state.completedObjectives).toEqual([]);
      expect(state.completedQuests).toEqual([]);
      expect(state.failedQuests).toEqual([]);
      expect(state.visitedLocations.size).toBe(0);
      expect(state.discoveredSecrets.size).toBe(0);
      expect(state.unlockedRegions.size).toBe(0);
      expect(state.npcRelationships.size).toBe(0);
      expect(state.npcFlags.size).toBe(0);
      expect(state.acquiredItems.size).toBe(0);
      expect(state.usedItems.size).toBe(0);
      expect(state.choices.size).toBe(0);
      expect(state.consequences.size).toBe(0);
    });

    it('should initialize game time correctly', () => {
      expect(state.gameTime.day).toBe(1);
      expect(state.gameTime.hour).toBe(8);
      expect(state.gameTime.minute).toBe(0);
      expect(state.gameTime.events).toEqual([]);
    });

    it('should initialize stats with zeros', () => {
      expect(state.stats.questsCompleted).toBe(0);
      expect(state.stats.questsFailed).toBe(0);
      expect(state.stats.npcsMet).toBe(0);
      expect(state.stats.locationsVisited).toBe(0);
      expect(state.stats.combatsWon).toBe(0);
      expect(state.stats.combatsLost).toBe(0);
      expect(state.stats.itemsCollected).toBe(0);
      expect(state.stats.secretsFound).toBe(0);
      expect(state.stats.playTime).toBe(0);
    });
  });

  describe('startQuest', () => {
    it('should start a quest', () => {
      const newState = manager.startQuest(state, 'quest-1');
      expect(newState).toBeDefined();
      expect(newState.lastPlayedAt).toBeInstanceOf(Date);

      const progress = manager.getQuestProgress(newState, 'quest-1');
      expect(progress?.status).toBe('in-progress');
    });

    it('should not start an already started quest', () => {
      manager.startQuest(state, 'quest-1');
      const newState = manager.startQuest(state, 'quest-1');
      // Should return same state reference since no change
      expect(newState).toBe(state);
    });
  });

  describe('completeObjective', () => {
    it('should complete an objective', () => {
      manager.startQuest(state, 'quest-1');
      const newState = manager.completeObjective(state, 'obj-1');
      expect(newState.completedObjectives).toContain('obj-1');
    });

    it('should not duplicate completed objectives', () => {
      manager.startQuest(state, 'quest-1');
      const state1 = manager.completeObjective(state, 'obj-1');
      const state2 = manager.completeObjective(state1, 'obj-1');
      expect(state2.completedObjectives.filter(o => o === 'obj-1')).toHaveLength(1);
    });
  });

  describe('completeQuest', () => {
    it('should complete a quest', () => {
      manager.startQuest(state, 'quest-1');
      const newState = manager.completeQuest(state, 'quest-1');
      expect(newState.completedQuests).toContain('quest-1');
      expect(newState.stats.questsCompleted).toBe(1);
    });

    it('should return same state for non-existent quest', () => {
      const newState = manager.completeQuest(state, 'non-existent');
      expect(newState).toBe(state);
    });
  });

  describe('failQuest', () => {
    it('should fail a quest', () => {
      manager.startQuest(state, 'quest-1');
      const newState = manager.failQuest(state, 'quest-1');
      expect(newState.failedQuests).toContain('quest-1');
      expect(newState.stats.questsFailed).toBe(1);
    });

    it('should return same state for non-existent quest', () => {
      const newState = manager.failQuest(state, 'non-existent');
      expect(newState).toBe(state);
    });
  });

  describe('getQuestProgress', () => {
    it('should return not-started for new quest', () => {
      const progress = manager.getQuestProgress(state, 'quest-1');
      expect(progress?.status).toBe('not-started');
    });

    it('should return in-progress for started quest', () => {
      manager.startQuest(state, 'quest-1');
      const progress = manager.getQuestProgress(state, 'quest-1');
      expect(progress?.status).toBe('in-progress');
    });

    it('should return completed for completed quest', () => {
      manager.startQuest(state, 'quest-1');
      const completedState = manager.completeQuest(state, 'quest-1');
      const progress = manager.getQuestProgress(completedState, 'quest-1');
      expect(progress?.status).toBe('completed');
    });

    it('should return failed for failed quest', () => {
      manager.startQuest(state, 'quest-1');
      const failedState = manager.failQuest(state, 'quest-1');
      const progress = manager.getQuestProgress(failedState, 'quest-1');
      expect(progress?.status).toBe('failed');
    });
  });

  describe('visitLocation', () => {
    it('should track location visit', () => {
      const newState = manager.visitLocation(state, 'location-1');
      expect(newState.visitedLocations.has('location-1')).toBe(true);
      expect(newState.currentLocation).toBe('location-1');
      expect(newState.stats.locationsVisited).toBe(1);
    });

    it('should not increment count for re-visits', () => {
      const state1 = manager.visitLocation(state, 'location-1');
      const state2 = manager.visitLocation(state1, 'location-1');
      expect(state2.stats.locationsVisited).toBe(1);
    });
  });

  describe('hasVisited', () => {
    it('should return false for unvisited location', () => {
      expect(manager.hasVisited(state, 'location-1')).toBe(false);
    });

    it('should return true for visited location', () => {
      const newState = manager.visitLocation(state, 'location-1');
      expect(manager.hasVisited(newState, 'location-1')).toBe(true);
    });
  });

  describe('unlockRegion', () => {
    it('should unlock a region', () => {
      const newState = manager.unlockRegion(state, 'region-1');
      expect(newState.unlockedRegions.has('region-1')).toBe(true);
    });

    it('should not duplicate unlocked regions', () => {
      const state1 = manager.unlockRegion(state, 'region-1');
      const state2 = manager.unlockRegion(state1, 'region-1');
      expect(state2.unlockedRegions.size).toBe(1);
    });
  });

  describe('meetNPC', () => {
    it('should record meeting an NPC', () => {
      const newState = manager.meetNPC(state, 'npc-1');
      const npcRel = newState.npcRelationships.get('npc-1');
      expect(npcRel).toBeDefined();
      expect(npcRel?.status).toBe('met');
      expect(npcRel?.interactions).toBe(1);
      expect(newState.stats.npcsMet).toBe(1);
    });

    it('should not create duplicate NPC entries', () => {
      const state1 = manager.meetNPC(state, 'npc-1');
      const state2 = manager.meetNPC(state1, 'npc-1');
      expect(state2.stats.npcsMet).toBe(1);
    });
  });

  describe('updateRelationship', () => {
    it('should update relationship for existing NPC', () => {
      const state1 = manager.meetNPC(state, 'npc-1');
      const state2 = manager.updateRelationship(state1, 'npc-1', 10);
      const npcRel = state2.npcRelationships.get('npc-1');
      expect(npcRel?.relationship).toBe(10);
      expect(npcRel?.interactions).toBe(2);
    });

    it('should create new NPC if does not exist', () => {
      const newState = manager.updateRelationship(state, 'npc-1', 5);
      const npcRel = newState.npcRelationships.get('npc-1');
      expect(npcRel?.relationship).toBe(5);
    });

    it('should clamp relationship to -100 to 100', () => {
      const state1 = manager.meetNPC(state, 'npc-1');
      const state2 = manager.updateRelationship(state1, 'npc-1', 150);
      expect(state2.npcRelationships.get('npc-1')?.relationship).toBe(100);

      const state3 = manager.updateRelationship(state2, 'npc-1', -250);
      expect(state3.npcRelationships.get('npc-1')?.relationship).toBe(-100);
    });
  });

  describe('setNPCStatus', () => {
    it('should set NPC status', () => {
      const state1 = manager.meetNPC(state, 'npc-1');
      const state2 = manager.setNPCStatus(state1, 'npc-1', 'friendly');
      const npcRel = state2.npcRelationships.get('npc-1');
      expect(npcRel?.status).toBe('friendly');
    });

    it('should create NPC if does not exist', () => {
      const newState = manager.setNPCStatus(state, 'npc-1', 'hostile');
      const npcRel = newState.npcRelationships.get('npc-1');
      expect(npcRel?.status).toBe('hostile');
    });
  });

  describe('setNPCFlag', () => {
    it('should set flag for NPC', () => {
      const state1 = manager.meetNPC(state, 'npc-1');
      const state2 = manager.setNPCFlag(state1, 'npc-1', 'traded');
      const flags = state2.npcFlags.get('npc-1');
      expect(flags?.has('traded')).toBe(true);
    });

    it('should create flag set if does not exist', () => {
      const newState = manager.setNPCFlag(state, 'npc-1', 'traded');
      expect(newState.npcFlags.get('npc-1')?.has('traded')).toBe(true);
    });
  });

  describe('acquireItem', () => {
    it('should track acquired item', () => {
      const newState = manager.acquireItem(state, 'item-1');
      expect(newState.acquiredItems.has('item-1')).toBe(true);
      expect(newState.stats.itemsCollected).toBe(1);
    });

    it('should not duplicate items', () => {
      const state1 = manager.acquireItem(state, 'item-1');
      const state2 = manager.acquireItem(state1, 'item-1');
      expect(state2.stats.itemsCollected).toBe(1);
    });
  });

  describe('useItem', () => {
    it('should mark item as used', () => {
      const state1 = manager.acquireItem(state, 'item-1');
      const state2 = manager.useItem(state1, 'item-1');
      expect(state2.usedItems.has('item-1')).toBe(true);
    });

    it('should not mark item as used if not acquired', () => {
      const newState = manager.useItem(state, 'item-1');
      expect(newState.usedItems.has('item-1')).toBe(false);
    });
  });

  describe('hasItem', () => {
    it('should return false for non-acquired item', () => {
      expect(manager.hasItem(state, 'item-1')).toBe(false);
    });

    it('should return true for acquired item', () => {
      const newState = manager.acquireItem(state, 'item-1');
      expect(manager.hasItem(newState, 'item-1')).toBe(true);
    });

    it('should return false for used item', () => {
      const state1 = manager.acquireItem(state, 'item-1');
      const state2 = manager.useItem(state1, 'item-1');
      expect(manager.hasItem(state2, 'item-1')).toBe(false);
    });
  });

  describe('advanceTime', () => {
    it('should advance time correctly', () => {
      const newState = manager.advanceTime(state, 2, 30);
      expect(newState.gameTime.hour).toBe(10);
      expect(newState.gameTime.minute).toBe(30);
    });

    it('should wrap minutes to hours', () => {
      const newState = manager.advanceTime(state, 0, 90);
      expect(newState.gameTime.hour).toBe(9);
      expect(newState.gameTime.minute).toBe(30);
    });

    it('should wrap hours to days', () => {
      const newState = manager.advanceTime(state, 20, 0);
      expect(newState.gameTime.day).toBe(2);
      expect(newState.gameTime.hour).toBe(4);
    });
  });

  describe('makeChoice', () => {
    it('should record a choice', () => {
      const newState = manager.makeChoice(state, 'choice-1', 'option-a');
      expect(newState.choices.get('choice-1')).toBe('option-a');
    });

    it('should overwrite previous choice', () => {
      const state1 = manager.makeChoice(state, 'choice-1', 'option-a');
      const state2 = manager.makeChoice(state1, 'choice-1', 'option-b');
      expect(state2.choices.get('choice-1')).toBe('option-b');
    });
  });

  describe('getChoice', () => {
    it('should return undefined for unmade choice', () => {
      expect(manager.getChoice(state, 'choice-1')).toBeUndefined();
    });

    it('should return choice for made choice', () => {
      const newState = manager.makeChoice(state, 'choice-1', 'option-a');
      expect(manager.getChoice(newState, 'choice-1')).toBe('option-a');
    });
  });

  describe('addConsequence', () => {
    it('should add a consequence', () => {
      const newState = manager.addConsequence(state, 'consequence-1');
      expect(newState.consequences.has('consequence-1')).toBe(true);
    });

    it('should not duplicate consequences', () => {
      const state1 = manager.addConsequence(state, 'consequence-1');
      const state2 = manager.addConsequence(state1, 'consequence-1');
      expect(state2.consequences.size).toBe(1);
    });
  });

  describe('hasConsequence', () => {
    it('should return false for non-existent consequence', () => {
      expect(manager.hasConsequence(state, 'consequence-1')).toBe(false);
    });

    it('should return true for existing consequence', () => {
      const newState = manager.addConsequence(state, 'consequence-1');
      expect(manager.hasConsequence(newState, 'consequence-1')).toBe(true);
    });
  });

  describe('serialize/deserialize', () => {
    it('should serialize and deserialize state correctly', () => {
      // Set up some state
      manager.startQuest(state, 'quest-1');
      const state1 = manager.visitLocation(state, 'location-1');
      const state2 = manager.meetNPC(state1, 'npc-1');
      const state3 = manager.acquireItem(state2, 'item-1');
      const state4 = manager.makeChoice(state3, 'choice-1', 'option-a');
      const state5 = manager.addConsequence(state4, 'consequence-1');

      // Serialize
      const serialized = manager.serialize(state5);

      // Create a new manager and deserialize
      const newManager = new CampaignStateManager();
      const deserialized = newManager.deserialize(serialized);

      // Verify state
      expect(deserialized.campaignId).toBe(state5.campaignId);
      expect(deserialized.visitedLocations.has('location-1')).toBe(true);
      expect(deserialized.npcRelationships.has('npc-1')).toBe(true);
      expect(deserialized.acquiredItems.has('item-1')).toBe(true);
      expect(deserialized.choices.get('choice-1')).toBe('option-a');
      expect(deserialized.consequences.has('consequence-1')).toBe(true);

      // Verify quest progress
      const progress = newManager.getQuestProgress(deserialized, 'quest-1');
      expect(progress?.status).toBe('in-progress');
    });

    it('should handle empty state serialization', () => {
      const serialized = manager.serialize(state);
      const newManager = new CampaignStateManager();
      const deserialized = newManager.deserialize(serialized);

      expect(deserialized.campaignId).toBe(state.campaignId);
      expect(deserialized.visitedLocations.size).toBe(0);
      expect(deserialized.npcRelationships.size).toBe(0);
    });
  });

  describe('getCompletionPercentage', () => {
    it('should calculate percentage correctly', () => {
      const questLines: QuestLine[] = [
        {
          id: 'quest-1',
          name: 'Quest 1',
          type: 'main',
          status: 'available',
          description: 'A quest',
          objectives: [
            { id: 'obj-1', description: 'Objective 1', completed: false },
            { id: 'obj-2', description: 'Objective 2', completed: false },
          ],
          rewards: { xp: 100, gold: 50 },
          difficulty: 'medium',
        },
        {
          id: 'quest-2',
          name: 'Quest 2',
          type: 'side',
          status: 'available',
          description: 'Another quest',
          objectives: [
            { id: 'obj-3', description: 'Objective 3', completed: false },
          ],
          rewards: { xp: 50, gold: 25 },
          difficulty: 'easy',
        },
      ];

      manager.startQuest(state, 'quest-1');
      const state1 = manager.completeObjective(state, 'obj-1');
      const state2 = manager.completeObjective(state1, 'obj-2');

      const percentage = manager.getCompletionPercentage(state2, questLines);
      expect(percentage).toBe(67); // 2/3 objectives = 66.67% -> rounds to 67
    });

    it('should return 0 for empty quest lines', () => {
      const percentage = manager.getCompletionPercentage(state, []);
      expect(percentage).toBe(0);
    });

    it('should fall back to quest completion when no objectives', () => {
      const questLines: QuestLine[] = [
        {
          id: 'quest-1',
          name: 'Quest 1',
          type: 'main',
          status: 'completed',
          description: 'A quest',
          objectives: [],
          rewards: { xp: 100, gold: 50 },
          difficulty: 'medium',
        },
        {
          id: 'quest-2',
          name: 'Quest 2',
          type: 'side',
          status: 'available',
          description: 'Another quest',
          objectives: [],
          rewards: { xp: 50, gold: 25 },
          difficulty: 'easy',
        },
      ];

      manager.startQuest(state, 'quest-1');
      const completedState = manager.completeQuest(state, 'quest-1');

      const percentage = manager.getCompletionPercentage(completedState, questLines);
      expect(percentage).toBe(50); // 1/2 quests completed
    });
  });

  describe('getStats', () => {
    it('should return a copy of stats', () => {
      const stats = manager.getStats(state);
      expect(stats).toEqual(state.stats);
      expect(stats).not.toBe(state.stats); // Should be a copy
    });
  });

  describe('Error handling', () => {
    it('should handle invalid JSON in deserialize', () => {
      expect(() => manager.deserialize('invalid json')).toThrow();
    });

    it('should handle empty state operations', () => {
      // All operations should work on empty state
      const state1 = manager.visitLocation(state, 'loc-1');
      expect(state1.visitedLocations.size).toBe(1);

      const state2 = manager.meetNPC(state, 'npc-1');
      expect(state2.npcRelationships.size).toBe(1);
    });
  });
});