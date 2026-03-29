import { describe, it, expect } from 'vitest';
import { Spell, SpellLevel, SpellSchool, CastingTime, SpellRange, ComponentType, SpellData } from './Spell';

describe('Spell', () => {
  describe('Spell Types', () => {
    it('should define spell levels correctly', () => {
      const levels: SpellLevel[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      expect(levels).toHaveLength(10);
    });

    it('should define spell schools correctly', () => {
      const schools: SpellSchool[] = [
        'abjuration',
        'conjuration',
        'divination',
        'enchantment',
        'evocation',
        'illusion',
        'necromancy',
        'transmutation'
      ];
      expect(schools).toHaveLength(8);
    });

    it('should define component types correctly', () => {
      const components: ComponentType[] = ['V', 'S', 'M'];
      expect(components).toHaveLength(3);
    });
  });

  describe('Spell Creation', () => {
    it('should create a basic cantrip', () => {
      const fireBolt = new Spell({
        id: 'fire-bolt',
        name: 'Fire Bolt',
        level: 0,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 120 },
        components: ['V', 'S'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Hurl a mote of fire at a creature or object.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(fireBolt.id).toBe('fire-bolt');
      expect(fireBolt.name).toBe('Fire Bolt');
      expect(fireBolt.level).toBe(0);
      expect(fireBolt.school).toBe('evocation');
      expect(fireBolt.castingTime).toBe('action');
      expect(fireBolt.range).toEqual({ feet: 120 });
      expect(fireBolt.components).toEqual(['V', 'S']);
      expect(fireBolt.duration).toBe('instantaneous');
      expect(fireBolt.concentration).toBe(false);
      expect(fireBolt.ritual).toBe(false);
      expect(fireBolt.classes).toEqual(['Sorcerer', 'Wizard']);
    });

    it('should create a spell with material components', () => {
      const identify = new Spell({
        id: 'identify',
        name: 'Identify',
        level: 1,
        school: 'divination',
        castingTime: 'action',
        range: 'touch',
        components: ['V', 'S', 'M'],
        materials: 'a pearl worth at least 100 gp and an owl feather',
        duration: 'instantaneous',
        concentration: false,
        ritual: true,
        description: 'You choose one object or creature.',
        classes: ['Bard', 'Wizard']
      });

      expect(identify.level).toBe(1);
      expect(identify.components).toContain('M');
      expect(identify.materials).toBe('a pearl worth at least 100 gp and an owl feather');
      expect(identify.ritual).toBe(true);
    });

    it('should create a concentration spell', () => {
      const holdPerson = new Spell({
        id: 'hold-person',
        name: 'Hold Person',
        level: 2,
        school: 'enchantment',
        castingTime: 'action',
        range: { feet: 60 },
        components: ['V', 'S', 'M'],
        materials: 'a small straight piece of iron',
        duration: '1 minute',
        concentration: true,
        ritual: false,
        description: 'Choose a humanoid that you can see within range.',
        classes: ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Warlock', 'Wizard']
      });

      expect(holdPerson.concentration).toBe(true);
      expect(holdPerson.level).toBe(2);
    });

    it('should create a spell with bonus action casting time', () => {
      const healingWord = new Spell({
        id: 'healing-word',
        name: 'Healing Word',
        level: 1,
        school: 'evocation',
        castingTime: 'bonus_action',
        range: { feet: 60 },
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'A creature of your choice regains hit points.',
        classes: ['Bard', 'Cleric', 'Druid']
      });

      expect(healingWord.castingTime).toBe('bonus_action');
    });

    it('should create a spell with reaction casting time', () => {
      const shield = new Spell({
        id: 'shield',
        name: 'Shield',
        level: 1,
        school: 'abjuration',
        castingTime: 'reaction',
        range: 'self',
        components: ['V', 'S'],
        duration: '1 round',
        concentration: false,
        ritual: false,
        description: 'An invisible barrier of magical force appears.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(shield.castingTime).toBe('reaction');
      expect(shield.range).toBe('self');
    });

    it('should create a spell with longer casting time in minutes', () => {
      const findFamiliar = new Spell({
        id: 'find-familiar',
        name: 'Find Familiar',
        level: 1,
        school: 'conjuration',
        castingTime: 60, // 60 minutes = 1 hour
        range: { feet: 10 },
        components: ['V', 'S', 'M'],
        materials: '10 gp worth of charcoal, incense, and herbs',
        duration: 'instantaneous',
        concentration: false,
        ritual: true,
        description: 'You gain the service of a familiar.',
        classes: ['Wizard']
      });

      expect(findFamiliar.castingTime).toBe(60);
    });

    it('should create a high-level spell', () => {
      const wish = new Spell({
        id: 'wish',
        name: 'Wish',
        level: 9,
        school: 'conjuration',
        castingTime: 'action',
        range: 'self',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Wish is the mightiest spell a mortal creature can cast.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(wish.level).toBe(9);
      expect(wish.school).toBe('conjuration');
    });

    it('should create a spell with sight range', () => {
      const teleport = new Spell({
        id: 'teleport',
        name: 'Teleport',
        level: 7,
        school: 'conjuration',
        castingTime: 'action',
        range: 'sight',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'This spell instantly transports you and optionally other creatures.',
        classes: ['Bard', 'Sorcerer', 'Wizard']
      });

      expect(teleport.range).toBe('sight');
    });
  });

  describe('isCantrip', () => {
    it('should return true for cantrips', () => {
      const fireBolt = new Spell({
        id: 'fire-bolt',
        name: 'Fire Bolt',
        level: 0,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 120 },
        components: ['V', 'S'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Hurl a mote of fire.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(fireBolt.isCantrip()).toBe(true);
    });

    it('should return false for leveled spells', () => {
      const fireball = new Spell({
        id: 'fireball',
        name: 'Fireball',
        level: 3,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 150 },
        components: ['V', 'S', 'M'],
        materials: 'a tiny ball of bat guano and sulfur',
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'A bright streak flashes from your pointing finger.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(fireball.isCantrip()).toBe(false);
    });
  });

  describe('requiresMaterials', () => {
    it('should return true when spell has material components', () => {
      const fireball = new Spell({
        id: 'fireball',
        name: 'Fireball',
        level: 3,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 150 },
        components: ['V', 'S', 'M'],
        materials: 'a tiny ball of bat guano and sulfur',
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'A bright streak flashes.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(fireball.requiresMaterials()).toBe(true);
    });

    it('should return false when spell has no material components', () => {
      const magicMissile = new Spell({
        id: 'magic-missile',
        name: 'Magic Missile',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 120 },
        components: ['V', 'S'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'You create three glowing darts of magical force.',
        classes: ['Sorcerer', 'Wizard']
      });

      expect(magicMissile.requiresMaterials()).toBe(false);
    });
  });

  describe('toData/fromData', () => {
    it('should serialize and deserialize a spell', () => {
      const original = new Spell({
        id: 'fireball',
        name: 'Fireball',
        level: 3,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 150 },
        components: ['V', 'S', 'M'],
        materials: 'a tiny ball of bat guano and sulfur',
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'A bright streak flashes from your pointing finger.',
        classes: ['Sorcerer', 'Wizard']
      });

      const data = original.toData();
      const restored = Spell.fromData(data);

      expect(restored.id).toBe(original.id);
      expect(restored.name).toBe(original.name);
      expect(restored.level).toBe(original.level);
      expect(restored.school).toBe(original.school);
      expect(restored.castingTime).toBe(original.castingTime);
      expect(restored.range).toEqual(original.range);
      expect(restored.components).toEqual(original.components);
      expect(restored.materials).toBe(original.materials);
      expect(restored.duration).toBe(original.duration);
      expect(restored.concentration).toBe(original.concentration);
      expect(restored.ritual).toBe(original.ritual);
      expect(restored.description).toBe(original.description);
      expect(restored.classes).toEqual(original.classes);
    });

    it('should handle optional materials in serialization', () => {
      const spell = new Spell({
        id: 'mage-hand',
        name: 'Mage Hand',
        level: 0,
        school: 'conjuration',
        castingTime: 'action',
        range: { feet: 30 },
        components: ['V', 'S'],
        duration: '1 minute',
        concentration: false,
        ritual: false,
        description: 'A spectral, floating hand appears.',
        classes: ['Bard', 'Sorcerer', 'Warlock', 'Wizard']
      });

      const data = spell.toData();
      expect(data.materials).toBeUndefined();

      const restored = Spell.fromData(data);
      expect(restored.materials).toBeUndefined();
    });
  });

  describe('Static Spell Instances', () => {
    it('should have common cantrips defined', () => {
      expect(Spell.FIRE_BOLT.name).toBe('Fire Bolt');
      expect(Spell.FIRE_BOLT.level).toBe(0);
      expect(Spell.MAGE_HAND.name).toBe('Mage Hand');
      expect(Spell.RAY_OF_FROST.name).toBe('Ray of Frost');
    });

    it('should have common 1st level spells defined', () => {
      expect(Spell.MAGIC_MISSILE.name).toBe('Magic Missile');
      expect(Spell.MAGIC_MISSILE.level).toBe(1);
      expect(Spell.SHIELD.name).toBe('Shield');
      expect(Spell.HEALING_WORD.name).toBe('Healing Word');
    });

    it('should have common higher level spells defined', () => {
      expect(Spell.FIREBALL.level).toBe(3);
      expect(Spell.HASTE.level).toBe(3);
      expect(Spell.COUNTERSPELL.level).toBe(3);
      expect(Spell.WISH.level).toBe(9);
    });
  });

  describe('Utility Methods', () => {
    it('should get casting time description', () => {
      const actionSpell = new Spell({
        id: 'test1',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: 'self',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(actionSpell.castingTimeDescription).toBe('1 action');

      const bonusSpell = new Spell({
        id: 'test2',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 'bonus_action',
        range: 'self',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(bonusSpell.castingTimeDescription).toBe('1 bonus action');

      const minuteSpell = new Spell({
        id: 'test3',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 10,
        range: 'self',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(minuteSpell.castingTimeDescription).toBe('10 minutes');
    });

    it('should get range description', () => {
      const touchSpell = new Spell({
        id: 'test1',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: 'touch',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(touchSpell.rangeDescription).toBe('Touch');

      const selfSpell = new Spell({
        id: 'test2',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: 'self',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(selfSpell.rangeDescription).toBe('Self');

      const feetSpell = new Spell({
        id: 'test3',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: { feet: 120 },
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(feetSpell.rangeDescription).toBe('120 feet');

      const sightSpell = new Spell({
        id: 'test4',
        name: 'Test',
        level: 1,
        school: 'evocation',
        castingTime: 'action',
        range: 'sight',
        components: ['V'],
        duration: 'instantaneous',
        concentration: false,
        ritual: false,
        description: 'Test',
        classes: ['Wizard']
      });
      expect(sightSpell.rangeDescription).toBe('Sight');
    });
  });
});