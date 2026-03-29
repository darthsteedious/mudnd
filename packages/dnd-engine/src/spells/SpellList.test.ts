import { describe, it, expect } from 'vitest';
import { SpellList, SpellListOptions, SpellListData } from './SpellList';
import { Spell } from './Spell';

describe('SpellList', () => {
  describe('Known Spells (Spontaneous Casters)', () => {
    it('should create a spell list for known spells', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 6
      });

      expect(spellList.type).toBe('known');
      expect(spellList.maxKnown).toBe(6);
      expect(spellList.knownSpells).toHaveLength(0);
    });

    it('should add known spells up to maximum', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 2
      });

      // FIRE_BOLT is a cantrip, so it uses cantrip slots, not maxKnown
      const added1 = spellList.learnSpell(Spell.MAGIC_MISSILE);
      const added2 = spellList.learnSpell(Spell.FIREBALL);
      const added3 = spellList.learnSpell(Spell.HASTE);

      expect(added1).toBe(true);
      expect(added2).toBe(true);
      expect(added3).toBe(false); // Max reached (maxKnown=2)

      expect(spellList.knownSpells).toHaveLength(2);
    });

    it('should not learn duplicate spells', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10
      });

      spellList.learnSpell(Spell.MAGIC_MISSILE);
      const added = spellList.learnSpell(Spell.MAGIC_MISSILE);

      expect(added).toBe(false);
      expect(spellList.knownSpells).toHaveLength(1);
    });

    it('should forget known spells', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10
      });

      spellList.learnSpell(Spell.MAGIC_MISSILE);
      spellList.learnSpell(Spell.FIREBALL);

      const removed = spellList.forgetSpell(Spell.FIREBALL.id);

      expect(removed).toBe(true);
      expect(spellList.knownSpells).toHaveLength(1);
      expect(spellList.knownSpells[0].id).toBe('magic-missile');
    });

    it('should check if a spell is known', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10
      });

      spellList.learnSpell(Spell.MAGIC_MISSILE);

      expect(spellList.knowsSpell('magic-missile')).toBe(true);
      expect(spellList.knowsSpell('fire-bolt')).toBe(false);
    });
  });

  describe('Prepared Spells (Prepared Casters)', () => {
    it('should create a spell list for prepared spells', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 6
      });

      expect(spellList.type).toBe('prepared');
      expect(spellList.maxPrepared).toBe(6);
      expect(spellList.preparedSpells).toHaveLength(0);
    });

    it('should prepare spells up to maximum', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 2
      });

      const prepared1 = spellList.prepareSpell(Spell.FIRE_BOLT);
      const prepared2 = spellList.prepareSpell(Spell.MAGIC_MISSILE);
      const prepared3 = spellList.prepareSpell(Spell.FIREBALL);

      expect(prepared1).toBe(true);
      expect(prepared2).toBe(true);
      expect(prepared3).toBe(false); // Max reached

      expect(spellList.preparedSpells).toHaveLength(2);
    });

    it('should unprepare spells', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10
      });

      spellList.prepareSpell(Spell.FIRE_BOLT);
      spellList.prepareSpell(Spell.MAGIC_MISSILE);

      const removed = spellList.unprepareSpell(Spell.FIRE_BOLT.id);

      expect(removed).toBe(true);
      expect(spellList.preparedSpells).toHaveLength(1);
    });

    it('should check if a spell is prepared', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10
      });

      spellList.prepareSpell(Spell.FIRE_BOLT);

      expect(spellList.isPrepared('fire-bolt')).toBe(true);
      expect(spellList.isPrepared('magic-missile')).toBe(false);
    });

    it('should clear all prepared spells', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10
      });

      spellList.prepareSpell(Spell.FIRE_BOLT);
      spellList.prepareSpell(Spell.MAGIC_MISSILE);
      spellList.prepareSpell(Spell.FIREBALL);

      spellList.clearPrepared();

      expect(spellList.preparedSpells).toHaveLength(0);
    });
  });

  describe('Cantrips', () => {
    it('should track cantrips separately from leveled spells', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10,
        maxCantrips: 4
      });

      expect(spellList.maxCantrips).toBe(4);
      expect(spellList.cantrips).toHaveLength(0);
    });

    it('should learn cantrips up to maximum', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10,
        maxCantrips: 2
      });

      const cantrip1 = spellList.learnCantrip(Spell.FIRE_BOLT);
      const cantrip2 = spellList.learnCantrip(Spell.MAGE_HAND);
      const cantrip3 = spellList.learnCantrip(Spell.RAY_OF_FROST);

      expect(cantrip1).toBe(true);
      expect(cantrip2).toBe(true);
      expect(cantrip3).toBe(false); // Max reached

      expect(spellList.cantrips).toHaveLength(2);
    });

    it('should not learn duplicate cantrips', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10,
        maxCantrips: 10
      });

      spellList.learnCantrip(Spell.FIRE_BOLT);
      const added = spellList.learnCantrip(Spell.FIRE_BOLT);

      expect(added).toBe(false);
      expect(spellList.cantrips).toHaveLength(1);
    });

    it('should forget cantrips', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10,
        maxCantrips: 10
      });

      spellList.learnCantrip(Spell.FIRE_BOLT);
      spellList.learnCantrip(Spell.MAGE_HAND);

      const removed = spellList.forgetCantrip(Spell.FIRE_BOLT.id);

      expect(removed).toBe(true);
      expect(spellList.cantrips).toHaveLength(1);
    });
  });

  describe('Spellbook (for Wizards)', () => {
    it('should track spells in spellbook', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true
      });

      expect(spellList.hasSpellbook).toBe(true);
    });

    it('should add spells to spellbook', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true
      });

      spellList.addToSpellbook(Spell.FIRE_BOLT);
      spellList.addToSpellbook(Spell.MAGIC_MISSILE);

      expect(spellList.spellbook).toHaveLength(2);
    });

    it('should not add duplicates to spellbook', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true
      });

      spellList.addToSpellbook(Spell.FIRE_BOLT);
      const added = spellList.addToSpellbook(Spell.FIRE_BOLT);

      expect(added).toBe(false);
      expect(spellList.spellbook).toHaveLength(1);
    });

    it('should prepare from spellbook', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true
      });

      spellList.addToSpellbook(Spell.FIRE_BOLT);
      spellList.addToSpellbook(Spell.MAGIC_MISSILE);

      // Can only prepare spells that are in the spellbook
      const prepared1 = spellList.prepareFromSpellbook(Spell.FIRE_BOLT.id);
      const prepared2 = spellList.prepareFromSpellbook(Spell.FIREBALL.id);

      expect(prepared1).toBe(true);
      expect(prepared2).toBe(false); // Not in spellbook
    });

    it('should remove from spellbook', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true
      });

      spellList.addToSpellbook(Spell.FIRE_BOLT);
      const removed = spellList.removeFromSpellbook(Spell.FIRE_BOLT.id);

      expect(removed).toBe(true);
      expect(spellList.spellbook).toHaveLength(0);
    });
  });

  describe('Spell Level Filtering', () => {
    it('should get spells by level', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10,
        maxCantrips: 4
      });

      spellList.learnCantrip(Spell.FIRE_BOLT); // Cantrip
      spellList.learnSpell(Spell.MAGIC_MISSILE); // Level 1
      spellList.learnSpell(Spell.FIREBALL); // Level 3

      const cantrips = spellList.getSpellsByLevel(0);
      const firstLevel = spellList.getSpellsByLevel(1);
      const thirdLevel = spellList.getSpellsByLevel(3);

      expect(cantrips).toHaveLength(1);
      expect(firstLevel).toHaveLength(1);
      expect(thirdLevel).toHaveLength(1);
    });

    it('should get prepared spells by level', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10
      });

      spellList.prepareSpell(Spell.FIRE_BOLT); // Cantrip
      spellList.prepareSpell(Spell.MAGIC_MISSILE); // Level 1

      const cantrips = spellList.getPreparedByLevel(0);
      const firstLevel = spellList.getPreparedByLevel(1);

      expect(cantrips).toHaveLength(1);
      expect(firstLevel).toHaveLength(1);
    });
  });

  describe('Ritual Spells', () => {
    it('should track ritual spells', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        ritualCasting: true
      });

      expect(spellList.canCastRituals).toBe(true);
    });

    it('should get ritual spells from spellbook', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true,
        ritualCasting: true
      });

      spellList.addToSpellbook(Spell.DETECT_MAGIC); // Has ritual tag
      spellList.addToSpellbook(Spell.FIREBALL); // Not a ritual

      const rituals = spellList.getRitualSpells();

      expect(rituals).toHaveLength(1);
      expect(rituals[0].id).toBe('detect-magic');
    });

    it('should cast ritual without preparing', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true,
        ritualCasting: true
      });

      spellList.addToSpellbook(Spell.DETECT_MAGIC);

      // Can cast ritual even if not prepared
      expect(spellList.canCastRitual('detect-magic')).toBe(true);
      expect(spellList.isPrepared('detect-magic')).toBe(false);
    });
  });

  describe('Serialization', () => {
    it('should serialize and deserialize known spells list', () => {
      const original = new SpellList({
        type: 'known',
        maxKnown: 10,
        maxCantrips: 4
      });

      original.learnCantrip(Spell.FIRE_BOLT);
      original.learnSpell(Spell.MAGIC_MISSILE);
      original.learnSpell(Spell.FIREBALL);

      const data = original.toData();
      const restored = SpellList.fromData(data);

      expect(restored.type).toBe('known');
      expect(restored.maxKnown).toBe(10);
      expect(restored.maxCantrips).toBe(4);
      expect(restored.cantrips).toHaveLength(1);
      expect(restored.knownSpells).toHaveLength(2);
    });

    it('should serialize and deserialize prepared spells list', () => {
      const original = new SpellList({
        type: 'prepared',
        maxPrepared: 10
      });

      original.prepareSpell(Spell.FIRE_BOLT);
      original.prepareSpell(Spell.MAGIC_MISSILE);

      const data = original.toData();
      const restored = SpellList.fromData(data);

      expect(restored.type).toBe('prepared');
      expect(restored.maxPrepared).toBe(10);
      expect(restored.preparedSpells).toHaveLength(2);
    });

    it('should serialize and deserialize spellbook', () => {
      const original = new SpellList({
        type: 'prepared',
        maxPrepared: 10,
        spellbook: true
      });

      original.addToSpellbook(Spell.FIRE_BOLT);
      original.addToSpellbook(Spell.MAGIC_MISSILE);

      const data = original.toData();
      const restored = SpellList.fromData(data);

      expect(restored.hasSpellbook).toBe(true);
      expect(restored.spellbook).toHaveLength(2);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty spell list', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10
      });

      expect(spellList.knownSpells).toHaveLength(0);
      expect(spellList.cantrips).toHaveLength(0);
    });

    it('should handle unlimited maxKnown', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: Infinity
      });

      // Should be able to add many spells
      for (let i = 0; i < 100; i++) {
        const spell = new Spell({
          id: `spell-${i}`,
          name: `Spell ${i}`,
          level: 1,
          school: 'evocation',
          castingTime: 'action',
          range: { feet: 30 },
          components: ['V'],
          duration: 'instantaneous',
          concentration: false,
          ritual: false,
          description: `Test spell ${i}`,
          classes: ['Wizard']
        });
        spellList.learnSpell(spell);
      }

      expect(spellList.knownSpells).toHaveLength(100);
    });

    it('should handle forgetting unknown spell gracefully', () => {
      const spellList = new SpellList({
        type: 'known',
        maxKnown: 10
      });

      const removed = spellList.forgetSpell('nonexistent');

      expect(removed).toBe(false);
    });

    it('should handle unpreparing unknown spell gracefully', () => {
      const spellList = new SpellList({
        type: 'prepared',
        maxPrepared: 10
      });

      const removed = spellList.unprepareSpell('nonexistent');

      expect(removed).toBe(false);
    });
  });
});