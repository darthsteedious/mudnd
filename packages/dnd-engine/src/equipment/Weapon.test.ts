import { describe, it, expect } from 'vitest';
import { Weapon, WeaponProperty, WeaponCategory, WeaponType, DamageType } from './Weapon';

describe('Weapon', () => {
  describe('constructor', () => {
    it('should create a simple melee weapon', () => {
      const dagger = new Weapon({
        id: 'dagger',
        name: 'Dagger',
        category: 'simple',
        type: 'melee',
        damage: { dice: '1d4', type: 'piercing' },
        properties: ['finesse', 'light', 'thrown']
      });

      expect(dagger.id).toBe('dagger');
      expect(dagger.name).toBe('Dagger');
      expect(dagger.category).toBe('simple');
      expect(dagger.type).toBe('melee');
      expect(dagger.damage.dice).toBe('1d4');
      expect(dagger.damage.type).toBe('piercing');
      expect(dagger.properties).toEqual(['finesse', 'light', 'thrown']);
    });

    it('should create a martial melee weapon', () => {
      const longsword = new Weapon({
        id: 'longsword',
        name: 'Longsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '1d8', type: 'slashing' },
        properties: ['versatile'],
        versatileDamage: '1d10'
      });

      expect(longsword.category).toBe('martial');
      expect(longsword.versatileDamage).toBe('1d10');
    });

    it('should create a ranged weapon with range', () => {
      const longbow = new Weapon({
        id: 'longbow',
        name: 'Longbow',
        category: 'martial',
        type: 'ranged',
        damage: { dice: '1d8', type: 'piercing' },
        properties: ['ammunition', 'twoHanded'],
        range: { min: 0, max: 150 }
      });

      expect(longbow.type).toBe('ranged');
      expect(longbow.range?.min).toBe(0);
      expect(longbow.range?.max).toBe(150);
    });

    it('should create a thrown weapon with range', () => {
      const dagger = new Weapon({
        id: 'dagger',
        name: 'Dagger',
        category: 'simple',
        type: 'melee',
        damage: { dice: '1d4', type: 'piercing' },
        properties: ['finesse', 'light', 'thrown'],
        range: { min: 0, max: 20 }
      });

      expect(dagger.range?.max).toBe(20);
    });

    it('should handle optional weight and cost', () => {
      const greatsword = new Weapon({
        id: 'greatsword',
        name: 'Greatsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '2d6', type: 'slashing' },
        properties: ['heavy', 'twoHanded'],
        weight: 6,
        cost: { gold: 50 }
      });

      expect(greatsword.weight).toBe(6);
      expect(greatsword.cost?.gold).toBe(50);
    });
  });

  describe('hasProperty', () => {
    it('should return true for properties the weapon has', () => {
      const dagger = new Weapon({
        id: 'dagger',
        name: 'Dagger',
        category: 'simple',
        type: 'melee',
        damage: { dice: '1d4', type: 'piercing' },
        properties: ['finesse', 'light', 'thrown']
      });

      expect(dagger.hasProperty('finesse')).toBe(true);
      expect(dagger.hasProperty('light')).toBe(true);
      expect(dagger.hasProperty('thrown')).toBe(true);
    });

    it('should return false for properties the weapon does not have', () => {
      const dagger = new Weapon({
        id: 'dagger',
        name: 'Dagger',
        category: 'simple',
        type: 'melee',
        damage: { dice: '1d4', type: 'piercing' },
        properties: ['finesse', 'light', 'thrown']
      });

      expect(dagger.hasProperty('heavy')).toBe(false);
      expect(dagger.hasProperty('reach')).toBe(false);
      expect(dagger.hasProperty('twoHanded')).toBe(false);
    });
  });

  describe('isFinesse', () => {
    it('should return true for finesse weapons', () => {
      const dagger = new Weapon({
        id: 'dagger',
        name: 'Dagger',
        category: 'simple',
        type: 'melee',
        damage: { dice: '1d4', type: 'piercing' },
        properties: ['finesse', 'light', 'thrown']
      });

      expect(dagger.isFinesse()).toBe(true);
    });

    it('should return false for non-finesse weapons', () => {
      const longsword = new Weapon({
        id: 'longsword',
        name: 'Longsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '1d8', type: 'slashing' },
        properties: ['versatile']
      });

      expect(longsword.isFinesse()).toBe(false);
    });
  });

  describe('isRanged', () => {
    it('should return true for ranged weapons', () => {
      const longbow = new Weapon({
        id: 'longbow',
        name: 'Longbow',
        category: 'martial',
        type: 'ranged',
        damage: { dice: '1d8', type: 'piercing' },
        properties: ['ammunition', 'twoHanded']
      });

      expect(longbow.isRanged()).toBe(true);
    });

    it('should return false for melee weapons', () => {
      const longsword = new Weapon({
        id: 'longsword',
        name: 'Longsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '1d8', type: 'slashing' },
        properties: ['versatile']
      });

      expect(longsword.isRanged()).toBe(false);
    });
  });

  describe('isTwoHanded', () => {
    it('should return true for two-handed weapons', () => {
      const greatsword = new Weapon({
        id: 'greatsword',
        name: 'Greatsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '2d6', type: 'slashing' },
        properties: ['heavy', 'twoHanded']
      });

      expect(greatsword.isTwoHanded()).toBe(true);
    });

    it('should return false for one-handed weapons', () => {
      const longsword = new Weapon({
        id: 'longsword',
        name: 'Longsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '1d8', type: 'slashing' },
        properties: ['versatile']
      });

      expect(longsword.isTwoHanded()).toBe(false);
    });
  });

  describe('toData/fromData', () => {
    it('should serialize and deserialize a weapon', () => {
      const original = new Weapon({
        id: 'longsword',
        name: 'Longsword',
        category: 'martial',
        type: 'melee',
        damage: { dice: '1d8', type: 'slashing' },
        properties: ['versatile'],
        versatileDamage: '1d10',
        weight: 3,
        cost: { gold: 15 }
      });

      const data = original.toData();
      const restored = Weapon.fromData(data);

      expect(restored.id).toBe(original.id);
      expect(restored.name).toBe(original.name);
      expect(restored.category).toBe(original.category);
      expect(restored.type).toBe(original.type);
      expect(restored.damage.dice).toBe(original.damage.dice);
      expect(restored.damage.type).toBe(original.damage.type);
      expect(restored.properties).toEqual(original.properties);
      expect(restored.versatileDamage).toBe(original.versatileDamage);
      expect(restored.weight).toBe(original.weight);
      expect(restored.cost?.gold).toBe(original.cost?.gold);
    });

    it('should serialize a weapon with range', () => {
      const longbow = new Weapon({
        id: 'longbow',
        name: 'Longbow',
        category: 'martial',
        type: 'ranged',
        damage: { dice: '1d8', type: 'piercing' },
        properties: ['ammunition', 'twoHanded'],
        range: { min: 0, max: 150 }
      });

      const data = longbow.toData();
      expect(data.range?.min).toBe(0);
      expect(data.range?.max).toBe(150);
    });
  });

  describe('Static Weapon Instances', () => {
    it('should have DAGGER as a simple melee weapon', () => {
      expect(Weapon.DAGGER.id).toBe('dagger');
      expect(Weapon.DAGGER.name).toBe('Dagger');
      expect(Weapon.DAGGER.category).toBe('simple');
      expect(Weapon.DAGGER.type).toBe('melee');
      expect(Weapon.DAGGER.damage.dice).toBe('1d4');
      expect(Weapon.DAGGER.damage.type).toBe('piercing');
      expect(Weapon.DAGGER.hasProperty('finesse')).toBe(true);
      expect(Weapon.DAGGER.hasProperty('light')).toBe(true);
      expect(Weapon.DAGGER.hasProperty('thrown')).toBe(true);
    });

    it('should have LONGSWORD as a martial melee weapon', () => {
      expect(Weapon.LONGSWORD.id).toBe('longsword');
      expect(Weapon.LONGSWORD.name).toBe('Longsword');
      expect(Weapon.LONGSWORD.category).toBe('martial');
      expect(Weapon.LONGSWORD.type).toBe('melee');
      expect(Weapon.LONGSWORD.damage.dice).toBe('1d8');
      expect(Weapon.LONGSWORD.damage.type).toBe('slashing');
      expect(Weapon.LONGSWORD.hasProperty('versatile')).toBe(true);
      expect(Weapon.LONGSWORD.versatileDamage).toBe('1d10');
    });

    it('should have GREATSWORD as a two-handed martial weapon', () => {
      expect(Weapon.GREATSWORD.id).toBe('greatsword');
      expect(Weapon.GREATSWORD.damage.dice).toBe('2d6');
      expect(Weapon.GREATSWORD.hasProperty('heavy')).toBe(true);
      expect(Weapon.GREATSWORD.hasProperty('twoHanded')).toBe(true);
    });

    it('should have LONGBOW as a ranged martial weapon', () => {
      expect(Weapon.LONGBOW.id).toBe('longbow');
      expect(Weapon.LONGBOW.name).toBe('Longbow');
      expect(Weapon.LONGBOW.category).toBe('martial');
      expect(Weapon.LONGBOW.type).toBe('ranged');
      expect(Weapon.LONGBOW.damage.dice).toBe('1d8');
      expect(Weapon.LONGBOW.damage.type).toBe('piercing');
      expect(Weapon.LONGBOW.hasProperty('ammunition')).toBe(true);
      expect(Weapon.LONGBOW.hasProperty('twoHanded')).toBe(true);
      expect(Weapon.LONGBOW.range?.min).toBe(150);
      expect(Weapon.LONGBOW.range?.max).toBe(600);
    });

    it('should have SHORTBOW as a ranged simple weapon', () => {
      expect(Weapon.SHORTBOW.id).toBe('shortbow');
      expect(Weapon.SHORTBOW.category).toBe('simple');
      expect(Weapon.SHORTBOW.type).toBe('ranged');
    });

    it('should have HANDAXE as a thrown simple weapon', () => {
      expect(Weapon.HANDAXE.id).toBe('handaxe');
      expect(Weapon.HANDAXE.category).toBe('simple');
      expect(Weapon.HANDAXE.hasProperty('thrown')).toBe(true);
      expect(Weapon.HANDAXE.damage.dice).toBe('1d6');
      expect(Weapon.HANDAXE.damage.type).toBe('slashing');
    });

    it('should have RAPIER as a finesse martial weapon', () => {
      expect(Weapon.RAPIER.id).toBe('rapier');
      expect(Weapon.RAPIER.category).toBe('martial');
      expect(Weapon.RAPIER.hasProperty('finesse')).toBe(true);
      expect(Weapon.RAPIER.damage.dice).toBe('1d8');
      expect(Weapon.RAPIER.damage.type).toBe('piercing');
    });

    it('should have SHORTSWORD as a finesse simple weapon', () => {
      expect(Weapon.SHORTSWORD.id).toBe('shortsword');
      expect(Weapon.SHORTSWORD.category).toBe('simple');
      expect(Weapon.SHORTSWORD.hasProperty('finesse')).toBe(true);
      expect(Weapon.SHORTSWORD.hasProperty('light')).toBe(true);
    });

    it('should have LIGHT_CROSSBOW as a ranged simple weapon with loading', () => {
      expect(Weapon.LIGHT_CROSSBOW.id).toBe('light-crossbow');
      expect(Weapon.LIGHT_CROSSBOW.category).toBe('simple');
      expect(Weapon.LIGHT_CROSSBOW.type).toBe('ranged');
      expect(Weapon.LIGHT_CROSSBOW.hasProperty('ammunition')).toBe(true);
      expect(Weapon.LIGHT_CROSSBOW.hasProperty('loading')).toBe(true);
    });

    it('should have MACE as a simple melee weapon', () => {
      expect(Weapon.MACE.id).toBe('mace');
      expect(Weapon.MACE.category).toBe('simple');
      expect(Weapon.MACE.type).toBe('melee');
      expect(Weapon.MACE.damage.type).toBe('bludgeoning');
    });

    it('should have BATTLEAXE as a versatile martial weapon', () => {
      expect(Weapon.BATTLEAXE.id).toBe('battleaxe');
      expect(Weapon.BATTLEAXE.category).toBe('martial');
      expect(Weapon.BATTLEAXE.hasProperty('versatile')).toBe(true);
      expect(Weapon.BATTLEAXE.versatileDamage).toBe('1d10');
    });

    it('should have HEAVY_CROSSBOW as a heavy ranged weapon', () => {
      expect(Weapon.HEAVY_CROSSBOW.id).toBe('heavy-crossbow');
      expect(Weapon.HEAVY_CROSSBOW.hasProperty('heavy')).toBe(true);
      expect(Weapon.HEAVY_CROSSBOW.hasProperty('loading')).toBe(true);
    });

    it('should have PIKE as a reach martial weapon', () => {
      expect(Weapon.PIKE.id).toBe('pike');
      expect(Weapon.PIKE.hasProperty('reach')).toBe(true);
      expect(Weapon.PIKE.hasProperty('heavy')).toBe(true);
      expect(Weapon.PIKE.hasProperty('twoHanded')).toBe(true);
    });
  });
});