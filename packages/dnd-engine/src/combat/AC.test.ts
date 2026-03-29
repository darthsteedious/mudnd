import { describe, it, expect } from 'vitest';
import { AC, ArmorType } from './AC';

describe('AC', () => {
  describe('Unarmored Defense', () => {
    it('should calculate base AC as 10 + DEX modifier for unarmored characters', () => {
      const ac = new AC({ dexterityModifier: 3 });
      expect(ac.getValue()).toBe(13); // 10 + 3
    });

    it('should handle negative DEX modifier', () => {
      const ac = new AC({ dexterityModifier: -2 });
      expect(ac.getValue()).toBe(8); // 10 + (-2)
    });

    it('should handle zero DEX modifier', () => {
      const ac = new AC({ dexterityModifier: 0 });
      expect(ac.getValue()).toBe(10); // 10 + 0
    });
  });

  describe('Monk Unarmored Defense', () => {
    it('should calculate Monk AC as 10 + DEX + WIS', () => {
      const ac = new AC({
        dexterityModifier: 3,
        wisdomModifier: 2,
        unarmoredDefense: 'monk'
      });
      expect(ac.getValue()).toBe(15); // 10 + 3 + 2
    });

    it('should handle negative WIS modifier for Monk', () => {
      const ac = new AC({
        dexterityModifier: 2,
        wisdomModifier: -1,
        unarmoredDefense: 'monk'
      });
      expect(ac.getValue()).toBe(11); // 10 + 2 + (-1)
    });
  });

  describe('Barbarian Unarmored Defense', () => {
    it('should calculate Barbarian AC as 10 + DEX + CON', () => {
      const ac = new AC({
        dexterityModifier: 2,
        constitutionModifier: 3,
        unarmoredDefense: 'barbarian'
      });
      expect(ac.getValue()).toBe(15); // 10 + 2 + 3
    });

    it('should handle negative CON modifier for Barbarian', () => {
      const ac = new AC({
        dexterityModifier: 1,
        constitutionModifier: -2,
        unarmoredDefense: 'barbarian'
      });
      expect(ac.getValue()).toBe(9); // 10 + 1 + (-2)
    });
  });

  describe('Light Armor', () => {
    it('should calculate AC with light armor (base AC + full DEX)', () => {
      const ac = new AC({
        dexterityModifier: 4,
        armor: {
          type: 'light',
          baseAC: 12 // Leather armor
        }
      });
      expect(ac.getValue()).toBe(16); // 12 + 4
    });

    it('should apply full DEX modifier with light armor', () => {
      const ac = new AC({
        dexterityModifier: 5,
        armor: {
          type: 'light',
          baseAC: 11 // Padded armor
        }
      });
      expect(ac.getValue()).toBe(16); // 11 + 5
    });

    it('should handle negative DEX with light armor', () => {
      const ac = new AC({
        dexterityModifier: -1,
        armor: {
          type: 'light',
          baseAC: 12
        }
      });
      expect(ac.getValue()).toBe(11); // 12 + (-1)
    });
  });

  describe('Medium Armor', () => {
    it('should calculate AC with medium armor (base AC + DEX, max +2)', () => {
      const ac = new AC({
        dexterityModifier: 4,
        armor: {
          type: 'medium',
          baseAC: 14 // Chain shirt
        }
      });
      expect(ac.getValue()).toBe(16); // 14 + 2 (capped)
    });

    it('should allow full DEX modifier when under +2 with medium armor', () => {
      const ac = new AC({
        dexterityModifier: 1,
        armor: {
          type: 'medium',
          baseAC: 13 // Scale mail
        }
      });
      expect(ac.getValue()).toBe(14); // 13 + 1 (under cap)
    });

    it('should handle negative DEX with medium armor', () => {
      const ac = new AC({
        dexterityModifier: -2,
        armor: {
          type: 'medium',
          baseAC: 14
        }
      });
      expect(ac.getValue()).toBe(12); // 14 + (-2)
    });

    it('should apply max +2 DEX even when modifier is higher', () => {
      const ac = new AC({
        dexterityModifier: 5,
        armor: {
          type: 'medium',
          baseAC: 15 // Breastplate
        }
      });
      expect(ac.getValue()).toBe(17); // 15 + 2 (capped at +2)
    });
  });

  describe('Heavy Armor', () => {
    it('should calculate AC with heavy armor (base AC, no DEX)', () => {
      const ac = new AC({
        dexterityModifier: 4,
        armor: {
          type: 'heavy',
          baseAC: 16 // Chain mail
        }
      });
      expect(ac.getValue()).toBe(16); // 16 + 0 (no DEX)
    });

    it('should not apply negative DEX with heavy armor', () => {
      const ac = new AC({
        dexterityModifier: -3,
        armor: {
          type: 'heavy',
          baseAC: 18 // Plate armor
        }
      });
      expect(ac.getValue()).toBe(18); // 18 + 0 (no DEX penalty)
    });

    it('should ignore high positive DEX with heavy armor', () => {
      const ac = new AC({
        dexterityModifier: 5,
        armor: {
          type: 'heavy',
          baseAC: 14 // Ring mail
        }
      });
      expect(ac.getValue()).toBe(14); // 14 + 0
    });
  });

  describe('Shields', () => {
    it('should add +2 AC for shields', () => {
      const ac = new AC({
        dexterityModifier: 2,
        shield: true
      });
      expect(ac.getValue()).toBe(14); // 10 + 2 + 2
    });

    it('should add shield bonus to armor AC', () => {
      const ac = new AC({
        dexterityModifier: 3,
        armor: {
          type: 'medium',
          baseAC: 14
        },
        shield: true
      });
      expect(ac.getValue()).toBe(18); // 14 + 2 (capped DEX) + 2 (shield)
    });

    it('should add shield bonus to heavy armor', () => {
      const ac = new AC({
        dexterityModifier: 2,
        armor: {
          type: 'heavy',
          baseAC: 18
        },
        shield: true
      });
      expect(ac.getValue()).toBe(20); // 18 + 0 + 2
    });
  });

  describe('Natural Armor', () => {
    it('should calculate AC with natural armor (base AC + DEX)', () => {
      const ac = new AC({
        dexterityModifier: 2,
        naturalArmor: {
          baseAC: 14
        }
      });
      expect(ac.getValue()).toBe(16); // 14 + 2
    });

    it('should apply full DEX modifier with natural armor', () => {
      const ac = new AC({
        dexterityModifier: 5,
        naturalArmor: {
          baseAC: 12
        }
      });
      expect(ac.getValue()).toBe(17); // 12 + 5
    });

    it('should handle negative DEX with natural armor', () => {
      const ac = new AC({
        dexterityModifier: -1,
        naturalArmor: {
          baseAC: 13
        }
      });
      expect(ac.getValue()).toBe(12); // 13 + (-1)
    });

    it('should prefer natural armor over unarmored defense when specified', () => {
      const ac = new AC({
        dexterityModifier: 3,
        constitutionModifier: 3,
        naturalArmor: {
          baseAC: 14
        },
        unarmoredDefense: 'barbarian'
      });
      // Natural armor takes precedence over unarmored defense
      expect(ac.getValue()).toBe(17); // 14 + 3, not 10 + 3 + 3
    });
  });

  describe('Magic Bonuses', () => {
    it('should add magic bonus to AC', () => {
      const ac = new AC({
        dexterityModifier: 2,
        magicBonus: 1
      });
      expect(ac.getValue()).toBe(13); // 10 + 2 + 1
    });

    it('should add magic bonus to armored AC', () => {
      const ac = new AC({
        dexterityModifier: 2,
        armor: {
          type: 'medium',
          baseAC: 14
        },
        shield: true,
        magicBonus: 2
      });
      expect(ac.getValue()).toBe(20); // 14 + 2 (capped DEX) + 2 (shield) + 2 (magic)
    });
  });

  describe('Combined defenses', () => {
    it('should calculate AC with +1 leather armor and shield', () => {
      const ac = new AC({
        dexterityModifier: 3,
        armor: {
          type: 'light',
          baseAC: 12
        },
        shield: true,
        magicBonus: 1
      });
      expect(ac.getValue()).toBe(18); // 12 + 3 + 2 + 1
    });

    it('should calculate AC with medium armor, shield, and magic bonus', () => {
      const ac = new AC({
        dexterityModifier: 4, // Capped to +2 for medium
        armor: {
          type: 'medium',
          baseAC: 15
        },
        shield: true,
        magicBonus: 1
      });
      expect(ac.getValue()).toBe(20); // 15 + 2 + 2 + 1
    });
  });

  describe('Edge cases', () => {
    it('should handle all negative modifiers', () => {
      const ac = new AC({
        dexterityModifier: -2,
        constitutionModifier: -1,
        unarmoredDefense: 'barbarian'
      });
      expect(ac.getValue()).toBe(7); // 10 + (-2) + (-1)
    });

    it('should handle minimum AC of 1', () => {
      const ac = new AC({
        dexterityModifier: -10
      });
      expect(ac.getValue()).toBe(1); // max(1, 10 + (-10))
    });

    it('should correctly identify armor type', () => {
      const unarmored = new AC({ dexterityModifier: 2 });
      expect(unarmored.getArmorType()).toBe('unarmored');

      const light = new AC({
        dexterityModifier: 2,
        armor: { type: 'light', baseAC: 12 }
      });
      expect(light.getArmorType()).toBe('light');

      const medium = new AC({
        dexterityModifier: 2,
        armor: { type: 'medium', baseAC: 14 }
      });
      expect(medium.getArmorType()).toBe('medium');

      const heavy = new AC({
        dexterityModifier: 2,
        armor: { type: 'heavy', baseAC: 16 }
      });
      expect(heavy.getArmorType()).toBe('heavy');
    });

    it('should break down AC components', () => {
      const ac = new AC({
        dexterityModifier: 4,
        armor: {
          type: 'medium',
          baseAC: 14
        },
        shield: true,
        magicBonus: 1
      });

      const breakdown = ac.getBreakdown();
      expect(breakdown).toEqual({
        base: 14,
        dexterityModifier: 2,
        shield: 2,
        magicBonus: 1,
        total: 19
      });
    });

    it('should provide breakdown for unarmored defense', () => {
      const ac = new AC({
        dexterityModifier: 3,
        wisdomModifier: 2,
        unarmoredDefense: 'monk'
      });

      const breakdown = ac.getBreakdown();
      expect(breakdown).toEqual({
        base: 10,
        dexterityModifier: 3,
        wisdomModifier: 2,
        shield: 0,
        magicBonus: 0,
        total: 15
      });
    });
  });

  describe('Clone and modify', () => {
    it('should create a copy of AC', () => {
      const original = new AC({
        dexterityModifier: 3,
        armor: { type: 'light', baseAC: 12 },
        shield: true
      });

      const copy = original.clone();
      expect(copy.getValue()).toBe(original.getValue());
    });

    it('should allow modifying cloned AC', () => {
      const original = new AC({
        dexterityModifier: 3,
        armor: { type: 'light', baseAC: 12 },
        shield: true
      });

      const modified = original.clone();
      modified.setShield(false);

      expect(original.getValue()).toBe(17); // 12 + 3 + 2
      expect(modified.getValue()).toBe(15); // 12 + 3
    });

    it('should allow setting new armor', () => {
      const ac = new AC({
        dexterityModifier: 4,
        armor: { type: 'light', baseAC: 12 }
      });

      ac.setArmor({ type: 'medium', baseAC: 14 });
      expect(ac.getValue()).toBe(16); // 14 + 2 (capped DEX)
    });

    it('should allow removing armor', () => {
      const ac = new AC({
        dexterityModifier: 4,
        armor: { type: 'light', baseAC: 12 }
      });

      ac.setArmor(undefined);
      expect(ac.getValue()).toBe(14); // 10 + 4 (unarmored)
    });
  });
});