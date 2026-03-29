import { describe, it, expect } from 'vitest';
import { Armor, ArmorCategory } from './Armor';

describe('Armor', () => {
  describe('constructor', () => {
    it('should create light armor with full dex bonus', () => {
      const leather = new Armor({
        id: 'leather',
        name: 'Leather',
        category: 'light',
        baseAC: 11,
        dexBonus: 'full'
      });

      expect(leather.id).toBe('leather');
      expect(leather.name).toBe('Leather');
      expect(leather.category).toBe('light');
      expect(leather.baseAC).toBe(11);
      expect(leather.dexBonus).toBe('full');
    });

    it('should create medium armor with max +2 dex bonus', () => {
      const chainShirt = new Armor({
        id: 'chain-shirt',
        name: 'Chain Shirt',
        category: 'medium',
        baseAC: 13,
        dexBonus: 'max2'
      });

      expect(chainShirt.category).toBe('medium');
      expect(chainShirt.dexBonus).toBe('max2');
    });

    it('should create heavy armor with no dex bonus', () => {
      const plate = new Armor({
        id: 'plate',
        name: 'Plate',
        category: 'heavy',
        baseAC: 18,
        dexBonus: 'none',
        strengthRequirement: 15,
        stealthDisadvantage: true
      });

      expect(plate.category).toBe('heavy');
      expect(plate.dexBonus).toBe('none');
      expect(plate.strengthRequirement).toBe(15);
      expect(plate.stealthDisadvantage).toBe(true);
    });

    it('should create a shield', () => {
      const shield = new Armor({
        id: 'shield',
        name: 'Shield',
        category: 'shield',
        baseAC: 2,
        dexBonus: 'none'
      });

      expect(shield.category).toBe('shield');
      expect(shield.baseAC).toBe(2);
    });

    it('should handle optional weight and cost', () => {
      const chainMail = new Armor({
        id: 'chain-mail',
        name: 'Chain Mail',
        category: 'heavy',
        baseAC: 16,
        dexBonus: 'none',
        weight: 55,
        cost: { gold: 75 }
      });

      expect(chainMail.weight).toBe(55);
      expect(chainMail.cost?.gold).toBe(75);
    });
  });

  describe('calculateAC', () => {
    it('should calculate AC for light armor with full dex bonus', () => {
      const leather = new Armor({
        id: 'leather',
        name: 'Leather',
        category: 'light',
        baseAC: 11,
        dexBonus: 'full'
      });

      // Dex +3 should give AC 14
      expect(leather.calculateAC(3)).toBe(14);
      // Dex +0 should give AC 11
      expect(leather.calculateAC(0)).toBe(11);
      // Dex +5 should give AC 16
      expect(leather.calculateAC(5)).toBe(16);
    });

    it('should calculate AC for medium armor with max +2 dex bonus', () => {
      const chainShirt = new Armor({
        id: 'chain-shirt',
        name: 'Chain Shirt',
        category: 'medium',
        baseAC: 13,
        dexBonus: 'max2'
      });

      // Dex +2 should give AC 15
      expect(chainShirt.calculateAC(2)).toBe(15);
      // Dex +4 should cap at +2, giving AC 15
      expect(chainShirt.calculateAC(4)).toBe(15);
      // Dex +0 should give AC 13
      expect(chainShirt.calculateAC(0)).toBe(13);
      // Dex +1 should give AC 14
      expect(chainShirt.calculateAC(1)).toBe(14);
    });

    it('should calculate AC for heavy armor with no dex bonus', () => {
      const plate = new Armor({
        id: 'plate',
        name: 'Plate',
        category: 'heavy',
        baseAC: 18,
        dexBonus: 'none'
      });

      // Dex bonus should be ignored
      expect(plate.calculateAC(5)).toBe(18);
      expect(plate.calculateAC(0)).toBe(18);
      expect(plate.calculateAC(-1)).toBe(18);
    });

    it('should handle negative dex modifier', () => {
      const leather = new Armor({
        id: 'leather',
        name: 'Leather',
        category: 'light',
        baseAC: 11,
        dexBonus: 'full'
      });

      // Dex -1 should give AC 10
      expect(leather.calculateAC(-1)).toBe(10);
      // Dex -3 should give AC 8
      expect(leather.calculateAC(-3)).toBe(8);
    });

    it('should handle shield AC (adds to base)', () => {
      const shield = new Armor({
        id: 'shield',
        name: 'Shield',
        category: 'shield',
        baseAC: 2,
        dexBonus: 'none'
      });

      // Shield just adds +2 AC
      expect(shield.calculateAC(0)).toBe(2);
      expect(shield.calculateAC(5)).toBe(2);
    });
  });

  describe('isShield', () => {
    it('should return true for shields', () => {
      const shield = new Armor({
        id: 'shield',
        name: 'Shield',
        category: 'shield',
        baseAC: 2,
        dexBonus: 'none'
      });

      expect(shield.isShield()).toBe(true);
    });

    it('should return false for armor', () => {
      const leather = new Armor({
        id: 'leather',
        name: 'Leather',
        category: 'light',
        baseAC: 11,
        dexBonus: 'full'
      });

      expect(leather.isShield()).toBe(false);
    });
  });

  describe('isHeavyArmor', () => {
    it('should return true for heavy armor', () => {
      const plate = new Armor({
        id: 'plate',
        name: 'Plate',
        category: 'heavy',
        baseAC: 18,
        dexBonus: 'none'
      });

      expect(plate.isHeavyArmor()).toBe(true);
    });

    it('should return false for other armor types', () => {
      const leather = new Armor({
        id: 'leather',
        name: 'Leather',
        category: 'light',
        baseAC: 11,
        dexBonus: 'full'
      });

      expect(leather.isHeavyArmor()).toBe(false);
    });
  });

  describe('toData/fromData', () => {
    it('should serialize and deserialize armor', () => {
      const original = new Armor({
        id: 'plate',
        name: 'Plate',
        category: 'heavy',
        baseAC: 18,
        dexBonus: 'none',
        strengthRequirement: 15,
        stealthDisadvantage: true,
        weight: 65,
        cost: { gold: 1500 }
      });

      const data = original.toData();
      const restored = Armor.fromData(data);

      expect(restored.id).toBe(original.id);
      expect(restored.name).toBe(original.name);
      expect(restored.category).toBe(original.category);
      expect(restored.baseAC).toBe(original.baseAC);
      expect(restored.dexBonus).toBe(original.dexBonus);
      expect(restored.strengthRequirement).toBe(original.strengthRequirement);
      expect(restored.stealthDisadvantage).toBe(original.stealthDisadvantage);
      expect(restored.weight).toBe(original.weight);
      expect(restored.cost?.gold).toBe(original.cost?.gold);
    });

    it('should handle armor without optional fields', () => {
      const leather = new Armor({
        id: 'leather',
        name: 'Leather',
        category: 'light',
        baseAC: 11,
        dexBonus: 'full'
      });

      const data = leather.toData();
      const restored = Armor.fromData(data);

      expect(restored.id).toBe('leather');
      expect(restored.strengthRequirement).toBeUndefined();
      expect(restored.stealthDisadvantage).toBeUndefined();
      expect(restored.weight).toBeUndefined();
      expect(restored.cost).toBeUndefined();
    });
  });

  describe('Static Armor Instances', () => {
    it('should have LEATHER as light armor', () => {
      expect(Armor.LEATHER.id).toBe('leather');
      expect(Armor.LEATHER.name).toBe('Leather');
      expect(Armor.LEATHER.category).toBe('light');
      expect(Armor.LEATHER.baseAC).toBe(11);
      expect(Armor.LEATHER.dexBonus).toBe('full');
    });

    it('should have STUDDED_LEATHER as light armor', () => {
      expect(Armor.STUDDED_LEATHER.id).toBe('studded-leather');
      expect(Armor.STUDDED_LEATHER.category).toBe('light');
      expect(Armor.STUDDED_LEATHER.baseAC).toBe(12);
      expect(Armor.STUDDED_LEATHER.dexBonus).toBe('full');
    });

    it('should have HIDE as medium armor', () => {
      expect(Armor.HIDE.id).toBe('hide');
      expect(Armor.HIDE.category).toBe('medium');
      expect(Armor.HIDE.baseAC).toBe(12);
      expect(Armor.HIDE.dexBonus).toBe('max2');
    });

    it('should have CHAIN_SHIRT as medium armor', () => {
      expect(Armor.CHAIN_SHIRT.id).toBe('chain-shirt');
      expect(Armor.CHAIN_SHIRT.category).toBe('medium');
      expect(Armor.CHAIN_SHIRT.baseAC).toBe(13);
      expect(Armor.CHAIN_SHIRT.dexBonus).toBe('max2');
    });

    it('should have SCALE_MAIL as medium armor with stealth disadvantage', () => {
      expect(Armor.SCALE_MAIL.id).toBe('scale-mail');
      expect(Armor.SCALE_MAIL.category).toBe('medium');
      expect(Armor.SCALE_MAIL.baseAC).toBe(14);
      expect(Armor.SCALE_MAIL.stealthDisadvantage).toBe(true);
    });

    it('should have BREASTPLATE as medium armor', () => {
      expect(Armor.BREASTPLATE.id).toBe('breastplate');
      expect(Armor.BREASTPLATE.category).toBe('medium');
      expect(Armor.BREASTPLATE.baseAC).toBe(14);
      expect(Armor.BREASTPLATE.dexBonus).toBe('max2');
    });

    it('should have HALF_PLATE as medium armor', () => {
      expect(Armor.HALF_PLATE.id).toBe('half-plate');
      expect(Armor.HALF_PLATE.category).toBe('medium');
      expect(Armor.HALF_PLATE.baseAC).toBe(15);
      expect(Armor.HALF_PLATE.stealthDisadvantage).toBe(true);
    });

    it('should have CHAIN_MAIL as heavy armor with strength requirement', () => {
      expect(Armor.CHAIN_MAIL.id).toBe('chain-mail');
      expect(Armor.CHAIN_MAIL.category).toBe('heavy');
      expect(Armor.CHAIN_MAIL.baseAC).toBe(16);
      expect(Armor.CHAIN_MAIL.strengthRequirement).toBe(13);
      expect(Armor.CHAIN_MAIL.stealthDisadvantage).toBe(true);
    });

    it('should have SPLINT as heavy armor', () => {
      expect(Armor.SPLINT.id).toBe('splint');
      expect(Armor.SPLINT.category).toBe('heavy');
      expect(Armor.SPLINT.baseAC).toBe(17);
      expect(Armor.SPLINT.strengthRequirement).toBe(15);
      expect(Armor.SPLINT.stealthDisadvantage).toBe(true);
    });

    it('should have PLATE as heavy armor', () => {
      expect(Armor.PLATE.id).toBe('plate');
      expect(Armor.PLATE.category).toBe('heavy');
      expect(Armor.PLATE.baseAC).toBe(18);
      expect(Armor.PLATE.strengthRequirement).toBe(15);
      expect(Armor.PLATE.stealthDisadvantage).toBe(true);
    });

    it('should have SHIELD as a shield', () => {
      expect(Armor.SHIELD.id).toBe('shield');
      expect(Armor.SHIELD.name).toBe('Shield');
      expect(Armor.SHIELD.category).toBe('shield');
      expect(Armor.SHIELD.baseAC).toBe(2);
      expect(Armor.SHIELD.isShield()).toBe(true);
    });

    it('should have PADDED as light armor with stealth disadvantage', () => {
      expect(Armor.PADDED.id).toBe('padded');
      expect(Armor.PADDED.category).toBe('light');
      expect(Armor.PADDED.baseAC).toBe(11);
      expect(Armor.PADDED.stealthDisadvantage).toBe(true);
    });

    it('should have RING_MAIL as heavy armor', () => {
      expect(Armor.RING_MAIL.id).toBe('ring-mail');
      expect(Armor.RING_MAIL.category).toBe('heavy');
      expect(Armor.RING_MAIL.baseAC).toBe(14);
      expect(Armor.RING_MAIL.stealthDisadvantage).toBe(true);
    });
  });

  describe('AC Calculations for all armor types', () => {
    it('should calculate correct AC for padded armor with +3 dex', () => {
      const ac = Armor.PADDED.calculateAC(3);
      expect(ac).toBe(14); // 11 + 3
    });

    it('should calculate correct AC for studded leather with +4 dex', () => {
      const ac = Armor.STUDDED_LEATHER.calculateAC(4);
      expect(ac).toBe(16); // 12 + 4
    });

    it('should calculate correct AC for half plate with +3 dex (capped at +2)', () => {
      const ac = Armor.HALF_PLATE.calculateAC(3);
      expect(ac).toBe(17); // 15 + 2 (capped)
    });

    it('should calculate correct AC for chain mail (no dex bonus)', () => {
      const ac = Armor.CHAIN_MAIL.calculateAC(3);
      expect(ac).toBe(16); // Just base AC
    });

    it('should calculate correct AC for plate (no dex bonus)', () => {
      const ac = Armor.PLATE.calculateAC(5);
      expect(ac).toBe(18); // Just base AC
    });
  });
});