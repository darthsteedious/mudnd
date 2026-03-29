import { describe, it, expect } from 'vitest';
import { SpellSlots, SpellSlotsData, SlotProgression } from './SpellSlots';

describe('SpellSlots', () => {
  describe('SlotProgression', () => {
    it('should provide correct slots for full casters', () => {
      // Wizard level 1: 2 slots at 1st level
      const wizardSlots = SlotProgression.getSlotsForLevel('wizard', 1);
      expect(wizardSlots[1]).toBe(2);
      expect(wizardSlots[2]).toBeUndefined();
    });

    it('should provide correct slots for half casters', () => {
      // Paladin level 2: 2 slots at 1st level
      const paladinSlots = SlotProgression.getSlotsForLevel('paladin', 2);
      expect(paladinSlots[1]).toBe(2);
    });

    it('should provide correct slots for warlocks (Pact Magic)', () => {
      // Warlock level 1: 1 slot at 1st level
      const warlockSlots = SlotProgression.getSlotsForLevel('warlock', 1);
      expect(warlockSlots[1]).toBe(1);

      // Warlock level 5: 2 slots at 3rd level
      const warlock5Slots = SlotProgression.getSlotsForLevel('warlock', 5);
      expect(warlock5Slots[3]).toBe(2);
    });

    it('should return empty for non-casters', () => {
      const fighterSlots = SlotProgression.getSlotsForLevel('fighter', 1);
      expect(Object.keys(fighterSlots)).toHaveLength(0);
    });

    it('should return correct slots at higher levels', () => {
      // Wizard level 5: 4 slots at 1st, 3 slots at 2nd, 2 slots at 3rd
      const wizard5Slots = SlotProgression.getSlotsForLevel('wizard', 5);
      expect(wizard5Slots[1]).toBe(4);
      expect(wizard5Slots[2]).toBe(3);
      expect(wizard5Slots[3]).toBe(2);
    });

    it('should return correct slots for level 20 caster', () => {
      // Wizard level 20: 4 at 1st-2nd, 3 at 3rd-5th, 2 at 6th-7th, 1 at 8th-9th
      const wizard20Slots = SlotProgression.getSlotsForLevel('wizard', 20);
      expect(wizard20Slots[1]).toBe(4);
      expect(wizard20Slots[2]).toBe(3);
      expect(wizard20Slots[3]).toBe(3);
      expect(wizard20Slots[4]).toBe(3);
      expect(wizard20Slots[5]).toBe(3);
      expect(wizard20Slots[6]).toBe(2);
      expect(wizard20Slots[7]).toBe(2);
      expect(wizard20Slots[8]).toBe(1);
      expect(wizard20Slots[9]).toBe(1);
    });
  });

  describe('SpellSlots Creation', () => {
    it('should create spell slots for a caster', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 1
      });

      expect(slots.className).toBe('wizard');
      expect(slots.level).toBe(1);
    });

    it('should initialize with maximum slots', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 1
      });

      // Level 1 wizard has 2 first-level slots
      expect(slots.getAvailableSlots(1)).toBe(2);
      expect(slots.getMaxSlots(1)).toBe(2);
    });

    it('should allow non-caster classes with no slots', () => {
      const slots = new SpellSlots({
        className: 'fighter',
        level: 1
      });

      expect(slots.className).toBe('fighter');
      expect(slots.getAvailableSlots(1)).toBe(0);
      expect(slots.getAllAvailableSlots()).toEqual({});
    });
  });

  describe('Using Slots', () => {
    it('should consume a spell slot', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      expect(slots.getAvailableSlots(3)).toBe(2);
      const result = slots.useSlot(3);
      expect(result).toBe(true);
      expect(slots.getAvailableSlots(3)).toBe(1);
    });

    it('should fail to consume slot if none available', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 1
      });

      // Use both slots
      slots.useSlot(1);
      slots.useSlot(1);

      // Try to use another
      const result = slots.useSlot(1);
      expect(result).toBe(false);
    });

    it('should fail to use slot for spell level not available', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 1
      });

      const result = slots.useSlot(2);
      expect(result).toBe(false);
    });

    it('should track used slots separately by level', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      // Use some slots at different levels
      slots.useSlot(1);
      slots.useSlot(1);
      slots.useSlot(3);

      expect(slots.getAvailableSlots(1)).toBe(2); // Started with 4
      expect(slots.getAvailableSlots(2)).toBe(3); // Unchanged
      expect(slots.getAvailableSlots(3)).toBe(1); // Started with 2
    });
  });

  describe('Restoring Slots', () => {
    it('should restore all slots on long rest', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      // Use some slots
      slots.useSlot(1);
      slots.useSlot(1);
      slots.useSlot(3);

      slots.longRest();

      // All slots restored
      expect(slots.getAvailableSlots(1)).toBe(4);
      expect(slots.getAvailableSlots(2)).toBe(3);
      expect(slots.getAvailableSlots(3)).toBe(2);
    });

    it('should restore warlock slots on short rest', () => {
      const slots = new SpellSlots({
        className: 'warlock',
        level: 5
      });

      // Use the pact magic slots
      slots.useSlot(3);

      // Short rest restores warlock slots
      slots.shortRest();

      expect(slots.getAvailableSlots(3)).toBe(2);
    });

    it('should not restore non-warlock slots on short rest', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      slots.useSlot(1);
      slots.useSlot(3);

      slots.shortRest();

      // Non-warlock slots not restored on short rest
      expect(slots.getAvailableSlots(1)).toBe(3);
      expect(slots.getAvailableSlots(3)).toBe(1);
    });
  });

  describe('Slot Queries', () => {
    it('should check if slot is available', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      expect(slots.hasSlotAvailable(1)).toBe(true);
      expect(slots.hasSlotAvailable(9)).toBe(false);

      // Use all level 3 slots
      slots.useSlot(3);
      slots.useSlot(3);

      expect(slots.hasSlotAvailable(3)).toBe(false);
    });

    it('should get all available slots', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      const allSlots = slots.getAllAvailableSlots();
      expect(allSlots[1]).toBe(4);
      expect(allSlots[2]).toBe(3);
      expect(allSlots[3]).toBe(2);
      expect(allSlots[4]).toBeUndefined();
    });

    it('should get all max slots', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      const allMaxSlots = slots.getAllMaxSlots();
      expect(allMaxSlots[1]).toBe(4);
      expect(allMaxSlots[2]).toBe(3);
      expect(allMaxSlots[3]).toBe(2);
    });
  });

  describe('Serialization', () => {
    it('should serialize and deserialize spell slots', () => {
      const original = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      // Use some slots
      original.useSlot(1);
      original.useSlot(3);

      const data = original.toData();
      const restored = SpellSlots.fromData(data);

      expect(restored.className).toBe('wizard');
      expect(restored.level).toBe(5);
      expect(restored.getAvailableSlots(1)).toBe(3);
      expect(restored.getAvailableSlots(2)).toBe(3);
      expect(restored.getAvailableSlots(3)).toBe(1);
    });

    it('should handle warlock slots in serialization', () => {
      const original = new SpellSlots({
        className: 'warlock',
        level: 5
      });

      original.useSlot(3);

      const data = original.toData();
      const restored = SpellSlots.fromData(data);

      expect(restored.className).toBe('warlock');
      expect(restored.level).toBe(5);
      expect(restored.getAvailableSlots(3)).toBe(1);
    });
  });

  describe('Multi-classing Support', () => {
    it('should support multi-class slot calculation', () => {
      // A Wizard 3 / Cleric 2 would have caster level 5
      const slots = SpellSlots.fromMulticlass([{ className: 'wizard', level: 3 }, { className: 'cleric', level: 2 }]);

      expect(slots.level).toBe(5);
      expect(slots.getAvailableSlots(3)).toBe(2);
    });

    it('should handle half-caster multi-classing', () => {
      // Ranger levels count as half for multiclass spell slots
      // Ranger 4 = caster level 2
      const slots = SpellSlots.fromMulticlass([{ className: 'ranger', level: 4 }]);

      expect(slots.getAvailableSlots(1)).toBe(3);
    });

    it('should combine full and half casters correctly', () => {
      // Wizard 4 + Paladin 4
      // Wizard 4 = caster level 4
      // Paladin 4 = caster level 2 (half)
      // Total caster level = 6
      const slots = SpellSlots.fromMulticlass([
        { className: 'wizard', level: 4 },
        { className: 'paladin', level: 4 }
      ]);

      expect(slots.level).toBe(6);
    });
  });

  describe('Edge Cases', () => {
    it('should handle level 0 caster (no slots)', () => {
      const slots = new SpellSlots({
        className: 'fighter',
        level: 1
      });

      expect(slots.getAvailableSlots(1)).toBe(0);
    });

    it('should throw for invalid spell levels', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 1
      });

      expect(() => slots.useSlot(0)).toThrow();
      expect(() => slots.useSlot(10)).toThrow();
      expect(() => slots.getAvailableSlots(0)).toThrow();
    });

    it('should handle Arcane Recovery (recover slots on short rest)', () => {
      const slots = new SpellSlots({
        className: 'wizard',
        level: 5
      });

      // Use some slots
      slots.useSlot(1);
      slots.useSlot(2);

      // Arcane Recovery allows recovering slots equal to half wizard level
      // At level 5, can recover up to 2 slots worth of spell levels
      slots.recoverSlots(1, 1); // Recover one 1st level slot

      expect(slots.getAvailableSlots(1)).toBe(4); // Back to max
    });
  });
});