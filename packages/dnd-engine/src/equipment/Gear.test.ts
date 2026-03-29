import { describe, it, expect } from 'vitest';
import { Gear, GearCategory } from './Gear';

describe('Gear', () => {
  describe('constructor', () => {
    it('should create basic adventuring gear', () => {
      const backpack = new Gear({
        id: 'backpack',
        name: 'Backpack',
        category: 'adventuring'
      });

      expect(backpack.id).toBe('backpack');
      expect(backpack.name).toBe('Backpack');
      expect(backpack.category).toBe('adventuring');
    });

    it('should create gear with weight and cost', () => {
      const bedroll = new Gear({
        id: 'bedroll',
        name: 'Bedroll',
        category: 'adventuring',
        weight: 7,
        cost: { gold: 1 }
      });

      expect(bedroll.weight).toBe(7);
      expect(bedroll.cost?.gold).toBe(1);
    });

    it('should create gear with description', () => {
      const crowbar = new Gear({
        id: 'crowbar',
        name: 'Crowbar',
        category: 'adventuring',
        weight: 5,
        cost: { gold: 2 },
        description: 'Grants advantage on Strength checks to pry things open'
      });

      expect(crowbar.description).toBe('Grants advantage on Strength checks to pry things open');
    });

    it('should create consumable gear with uses', () => {
      const healersKit = new Gear({
        id: 'healers-kit',
        name: "Healer's Kit",
        category: 'adventuring',
        weight: 3,
        cost: { gold: 5 },
        uses: 10
      });

      expect(healersKit.uses).toBe(10);
    });

    it('should create tools', () => {
      const thievesTools = new Gear({
        id: 'thieves-tools',
        name: "Thieves' Tools",
        category: 'tools',
        weight: 1,
        cost: { gold: 25 }
      });

      expect(thievesTools.category).toBe('tools');
    });

    it('should create mounts', () => {
      const horse = new Gear({
        id: 'riding-horse',
        name: 'Riding Horse',
        category: 'mounts',
        cost: { gold: 75 }
      });

      expect(horse.category).toBe('mounts');
    });
  });

  describe('isConsumable', () => {
    it('should return true for gear with uses', () => {
      const healersKit = new Gear({
        id: 'healers-kit',
        name: "Healer's Kit",
        category: 'adventuring',
        uses: 10
      });

      expect(healersKit.isConsumable()).toBe(true);
    });

    it('should return false for gear without uses', () => {
      const backpack = new Gear({
        id: 'backpack',
        name: 'Backpack',
        category: 'adventuring'
      });

      expect(backpack.isConsumable()).toBe(false);
    });
  });

  describe('isTool', () => {
    it('should return true for tools', () => {
      const thievesTools = new Gear({
        id: 'thieves-tools',
        name: "Thieves' Tools",
        category: 'tools'
      });

      expect(thievesTools.isTool()).toBe(true);
    });

    it('should return false for non-tools', () => {
      const backpack = new Gear({
        id: 'backpack',
        name: 'Backpack',
        category: 'adventuring'
      });

      expect(backpack.isTool()).toBe(false);
    });
  });

  describe('isAdventuringGear', () => {
    it('should return true for adventuring gear', () => {
      const backpack = new Gear({
        id: 'backpack',
        name: 'Backpack',
        category: 'adventuring'
      });

      expect(backpack.isAdventuringGear()).toBe(true);
    });

    it('should return false for other categories', () => {
      const horse = new Gear({
        id: 'riding-horse',
        name: 'Riding Horse',
        category: 'mounts'
      });

      expect(horse.isAdventuringGear()).toBe(false);
    });
  });

  describe('toData/fromData', () => {
    it('should serialize and deserialize gear', () => {
      const original = new Gear({
        id: 'healers-kit',
        name: "Healer's Kit",
        category: 'adventuring',
        weight: 3,
        cost: { gold: 5 },
        uses: 10
      });

      const data = original.toData();
      const restored = Gear.fromData(data);

      expect(restored.id).toBe(original.id);
      expect(restored.name).toBe(original.name);
      expect(restored.category).toBe(original.category);
      expect(restored.weight).toBe(original.weight);
      expect(restored.cost?.gold).toBe(original.cost?.gold);
      expect(restored.uses).toBe(original.uses);
    });

    it('should handle gear without optional fields', () => {
      const backpack = new Gear({
        id: 'backpack',
        name: 'Backpack',
        category: 'adventuring'
      });

      const data = backpack.toData();
      const restored = Gear.fromData(data);

      expect(restored.id).toBe('backpack');
      expect(restored.weight).toBeUndefined();
      expect(restored.cost).toBeUndefined();
      expect(restored.description).toBeUndefined();
      expect(restored.uses).toBeUndefined();
    });

    it('should serialize gear with description', () => {
      const crowbar = new Gear({
        id: 'crowbar',
        name: 'Crowbar',
        category: 'adventuring',
        description: 'Grants advantage on Strength checks to pry things open'
      });

      const data = crowbar.toData();
      const restored = Gear.fromData(data);

      expect(restored.description).toBe('Grants advantage on Strength checks to pry things open');
    });
  });

  describe('Static Gear Instances', () => {
    describe('Adventuring Gear', () => {
      it('should have BACKPACK', () => {
        expect(Gear.BACKPACK.id).toBe('backpack');
        expect(Gear.BACKPACK.name).toBe('Backpack');
        expect(Gear.BACKPACK.category).toBe('adventuring');
        expect(Gear.BACKPACK.weight).toBe(5);
        expect(Gear.BACKPACK.cost?.gold).toBe(2);
      });

      it('should have BEDROLL', () => {
        expect(Gear.BEDROLL.id).toBe('bedroll');
        expect(Gear.BEDROLL.category).toBe('adventuring');
        expect(Gear.BEDROLL.weight).toBe(7);
        expect(Gear.BEDROLL.cost?.gold).toBe(1);
      });

      it('should have RATIONS', () => {
        expect(Gear.RATIONS.id).toBe('rations');
        expect(Gear.RATIONS.category).toBe('adventuring');
        expect(Gear.RATIONS.weight).toBe(2);
        expect(Gear.RATIONS.cost?.gold).toBe(0.5);
      });

      it('should have TORCH', () => {
        expect(Gear.TORCH.id).toBe('torch');
        expect(Gear.TORCH.category).toBe('adventuring');
        expect(Gear.TORCH.weight).toBe(1);
      });

      it('should have ROPE', () => {
        expect(Gear.ROPE.id).toBe('rope');
        expect(Gear.ROPE.category).toBe('adventuring');
        expect(Gear.ROPE.weight).toBe(10);
      });

      it('should have WATERSKIN', () => {
        expect(Gear.WATERSKIN.id).toBe('waterskin');
        expect(Gear.WATERSKIN.category).toBe('adventuring');
      });

      it('should have CROWBAR', () => {
        expect(Gear.CROWBAR.id).toBe('crowbar');
        expect(Gear.CROWBAR.category).toBe('adventuring');
        expect(Gear.CROWBAR.description).toBeDefined();
      });

      it('should have HEALERS_KIT with uses', () => {
        expect(Gear.HEALERS_KIT.id).toBe('healers-kit');
        expect(Gear.HEALERS_KIT.category).toBe('adventuring');
        expect(Gear.HEALERS_KIT.uses).toBe(10);
        expect(Gear.HEALERS_KIT.isConsumable()).toBe(true);
      });
    });

    describe('Tools', () => {
      it('should have THIEVES_TOOLS', () => {
        expect(Gear.THIEVES_TOOLS.id).toBe('thieves-tools');
        expect(Gear.THIEVES_TOOLS.name).toBe("Thieves' Tools");
        expect(Gear.THIEVES_TOOLS.category).toBe('tools');
        expect(Gear.THIEVES_TOOLS.weight).toBe(1);
        expect(Gear.THIEVES_TOOLS.cost?.gold).toBe(25);
        expect(Gear.THIEVES_TOOLS.isTool()).toBe(true);
      });

      it('should have DISGUISE_KIT', () => {
        expect(Gear.DISGUISE_KIT.id).toBe('disguise-kit');
        expect(Gear.DISGUISE_KIT.category).toBe('tools');
        expect(Gear.DISGUISE_KIT.cost?.gold).toBe(25);
      });

      it('should have FORGERY_KIT', () => {
        expect(Gear.FORGERY_KIT.id).toBe('forgery-kit');
        expect(Gear.FORGERY_KIT.category).toBe('tools');
        expect(Gear.FORGERY_KIT.cost?.gold).toBe(15);
      });

      it('should have HERBALISM_KIT', () => {
        expect(Gear.HERBALISM_KIT.id).toBe('herbalism-kit');
        expect(Gear.HERBALISM_KIT.category).toBe('tools');
        expect(Gear.HERBALISM_KIT.cost?.gold).toBe(5);
      });

      it('should have NAVIGATORS_TOOLS', () => {
        expect(Gear.NAVIGATORS_TOOLS.id).toBe('navigators-tools');
        expect(Gear.NAVIGATORS_TOOLS.category).toBe('tools');
      });

      it('should have POISONERS_KIT', () => {
        expect(Gear.POISONERS_KIT.id).toBe('poisoners-kit');
        expect(Gear.POISONERS_KIT.category).toBe('tools');
      });
    });

    describe('Mounts', () => {
      it('should have RIDING_HORSE', () => {
        expect(Gear.RIDING_HORSE.id).toBe('riding-horse');
        expect(Gear.RIDING_HORSE.category).toBe('mounts');
        expect(Gear.RIDING_HORSE.cost?.gold).toBe(75);
      });

      it('should have WARHORSE', () => {
        expect(Gear.WARHORSE.id).toBe('warhorse');
        expect(Gear.WARHORSE.category).toBe('mounts');
        expect(Gear.WARHORSE.cost?.gold).toBe(400);
      });

      it('should have PONY', () => {
        expect(Gear.PONY.id).toBe('pony');
        expect(Gear.PONY.category).toBe('mounts');
        expect(Gear.PONY.cost?.gold).toBe(30);
      });

      it('should have CAMEL', () => {
        expect(Gear.CAMEL.id).toBe('camel');
        expect(Gear.CAMEL.category).toBe('mounts');
        expect(Gear.CAMEL.cost?.gold).toBe(50);
      });
    });

    describe('Exotic', () => {
      it('should have BAG_OF_HOLDING', () => {
        expect(Gear.BAG_OF_HOLDING.id).toBe('bag-of-holding');
        expect(Gear.BAG_OF_HOLDING.category).toBe('exotic');
        expect(Gear.BAG_OF_HOLDING.description).toBeDefined();
      });

      it('should have IMMOVABLE_ROD', () => {
        expect(Gear.IMMOVABLE_ROD.id).toBe('immovable-rod');
        expect(Gear.IMMOVABLE_ROD.category).toBe('exotic');
      });
    });
  });
});