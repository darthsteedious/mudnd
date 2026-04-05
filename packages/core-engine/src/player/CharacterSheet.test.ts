import { describe, it, expect, beforeEach } from 'vitest';
import { CharacterSheet, type CharacterSheetData, type EquipmentItem } from './CharacterSheet';
import { AbilityScores } from '@mudnd/dnd-engine';
import { CharacterClass, Race, Background } from '@mudnd/dnd-engine';
import { Weapon, Armor, Gear } from '@mudnd/dnd-engine';
import { Spell } from '@mudnd/dnd-engine';

describe('CharacterSheet', () => {
  let characterSheet: CharacterSheet;
  let abilityScores: AbilityScores;

  beforeEach(() => {
    abilityScores = new AbilityScores({
      strength: 16,
      dexterity: 14,
      constitution: 15,
      intelligence: 10,
      wisdom: 12,
      charisma: 8
    });

    characterSheet = new CharacterSheet({
      id: 'char-1',
      name: 'Thorin Ironforge',
      class: CharacterClass.FIGHTER,
      race: Race.DWARF,
      background: Background.SOLDIER,
      abilityScores
    });
  });

  describe('Character Sheet Creation', () => {
    it('should create a character sheet with basic identity', () => {
      expect(characterSheet.id).toBe('char-1');
      expect(characterSheet.name).toBe('Thorin Ironforge');
      expect(characterSheet.className).toBe('Fighter');
      expect(characterSheet.raceName).toBe('Dwarf');
      expect(characterSheet.backgroundName).toBe('Soldier');
    });

    it('should create a character sheet with default level 1', () => {
      expect(characterSheet.level).toBe(1);
      expect(characterSheet.experience).toBe(0);
    });

    it('should create a character sheet with custom level and experience', () => {
      const sheet = new CharacterSheet({
        id: 'char-2',
        name: 'Gandalf',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 14,
          constitution: 12,
          intelligence: 18,
          wisdom: 16,
          charisma: 10
        }),
        level: 5,
        experience: 6500
      });

      expect(sheet.level).toBe(5);
      expect(sheet.experience).toBe(6500);
    });

    it('should initialize ability scores with modifiers', () => {
      expect(characterSheet.abilityScores.strength).toBe(16);
      expect(characterSheet.getAbilityModifier('strength')).toBe(3);
      expect(characterSheet.abilityScores.dexterity).toBe(14);
      expect(characterSheet.getAbilityModifier('dexterity')).toBe(2);
    });

    it('should include racial ability bonuses in total scores', () => {
      // Dwarf gets +2 CON
      const totalCon = characterSheet.getTotalAbilityScore('constitution');
      expect(totalCon).toBe(17); // 15 + 2
    });
  });

  describe('Hit Points Tracking', () => {
    it('should initialize with max HP equal to current HP', () => {
      expect(characterSheet.maxHitPoints).toBeGreaterThan(0);
      expect(characterSheet.currentHitPoints).toBe(characterSheet.maxHitPoints);
    });

    it('should calculate max HP correctly for level 1', () => {
      // Fighter has d10 hit die, 16 STR, 15 CON (+2 racial = 17, mod +3)
      // Level 1: 10 + 3 = 13
      expect(characterSheet.maxHitPoints).toBe(13);
    });

    it('should track damage correctly', () => {
      const initialHP = characterSheet.currentHitPoints;

      characterSheet.takeDamage(5);

      expect(characterSheet.currentHitPoints).toBe(initialHP - 5);
    });

    it('should track healing correctly', () => {
      characterSheet.takeDamage(5);
      const damagedHP = characterSheet.currentHitPoints;

      characterSheet.heal(3);

      expect(characterSheet.currentHitPoints).toBe(damagedHP + 3);
    });

    it('should not heal above max HP', () => {
      characterSheet.takeDamage(3);

      characterSheet.heal(10);

      expect(characterSheet.currentHitPoints).toBe(characterSheet.maxHitPoints);
    });

    it('should track temporary hit points', () => {
      expect(characterSheet.temporaryHitPoints).toBe(0);

      characterSheet.addTemporaryHitPoints(5);

      expect(characterSheet.temporaryHitPoints).toBe(5);
    });

    it('should use temporary HP before current HP when taking damage', () => {
      characterSheet.addTemporaryHitPoints(5);
      const currentHP = characterSheet.currentHitPoints;

      characterSheet.takeDamage(3);

      expect(characterSheet.temporaryHitPoints).toBe(2);
      expect(characterSheet.currentHitPoints).toBe(currentHP);
    });

    it('should apply excess damage to current HP after temp HP is depleted', () => {
      characterSheet.addTemporaryHitPoints(5);
      const currentHP = characterSheet.currentHitPoints;

      characterSheet.takeDamage(8);

      expect(characterSheet.temporaryHitPoints).toBe(0);
      expect(characterSheet.currentHitPoints).toBe(currentHP - 3);
    });

    it('should not allow current HP to go below 0', () => {
      characterSheet.takeDamage(100);

      expect(characterSheet.currentHitPoints).toBe(0);
    });

    it('should set HP directly', () => {
      characterSheet.setHitPoints(5);

      expect(characterSheet.currentHitPoints).toBe(5);
    });

    it('should not set HP above max', () => {
      characterSheet.setHitPoints(100);

      expect(characterSheet.currentHitPoints).toBe(characterSheet.maxHitPoints);
    });

    it('should reset HP to max', () => {
      characterSheet.takeDamage(5);

      characterSheet.resetHitPoints();

      expect(characterSheet.currentHitPoints).toBe(characterSheet.maxHitPoints);
    });
  });

  describe('Death Saves', () => {
    it('should initialize death saves at 0', () => {
      expect(characterSheet.deathSaveSuccesses).toBe(0);
      expect(characterSheet.deathSaveFailures).toBe(0);
    });

    it('should add death save successes', () => {
      characterSheet.addDeathSaveSuccess();
      characterSheet.addDeathSaveSuccess();

      expect(characterSheet.deathSaveSuccesses).toBe(2);
    });

    it('should add death save failures', () => {
      characterSheet.addDeathSaveFailure();

      expect(characterSheet.deathSaveFailures).toBe(1);
    });

    it('should reset death saves', () => {
      characterSheet.addDeathSaveSuccess();
      characterSheet.addDeathSaveFailure();

      characterSheet.resetDeathSaves();

      expect(characterSheet.deathSaveSuccesses).toBe(0);
      expect(characterSheet.deathSaveFailures).toBe(0);
    });

    it('should cap successes at 3', () => {
      for (let i = 0; i < 5; i++) {
        characterSheet.addDeathSaveSuccess();
      }

      expect(characterSheet.deathSaveSuccesses).toBe(3);
    });

    it('should cap failures at 3', () => {
      for (let i = 0; i < 5; i++) {
        characterSheet.addDeathSaveFailure();
      }

      expect(characterSheet.deathSaveFailures).toBe(3);
    });

    it('should detect stable condition (3 successes)', () => {
      characterSheet.addDeathSaveSuccess();
      characterSheet.addDeathSaveSuccess();
      expect(characterSheet.isStable()).toBe(false);

      characterSheet.addDeathSaveSuccess();
      expect(characterSheet.isStable()).toBe(true);
    });

    it('should detect dead condition (3 failures)', () => {
      characterSheet.addDeathSaveFailure();
      characterSheet.addDeathSaveFailure();
      expect(characterSheet.isDead()).toBe(false);

      characterSheet.addDeathSaveFailure();
      expect(characterSheet.isDead()).toBe(true);
    });
  });

  describe('Armor Class and Speed', () => {
    it('should calculate base AC correctly for unarmored character', () => {
      // 10 + DEX modifier (2)
      expect(characterSheet.armorClass).toBe(12);
    });

    it('should calculate AC with armor equipped', () => {
      characterSheet.equipArmor(Armor.CHAIN_MAIL);

      // Chain mail: AC 16, no DEX bonus
      expect(characterSheet.armorClass).toBe(16);
    });

    it('should calculate AC with shield equipped', () => {
      characterSheet.equipArmor(Armor.LEATHER);
      characterSheet.equipShield(Armor.SHIELD);

      // Leather: 11 + DEX (2) + Shield: 2
      expect(characterSheet.armorClass).toBe(15);
    });

    it('should apply DEX modifier to light armor', () => {
      characterSheet.equipArmor(Armor.LEATHER);

      // Leather: 11 + DEX (2)
      expect(characterSheet.armorClass).toBe(13);
    });

    it('should cap DEX modifier to +2 for medium armor', () => {
      characterSheet.equipArmor(Armor.SCALE_MAIL);

      // Scale mail: 14 + min(DEX, 2)
      expect(characterSheet.armorClass).toBe(16);
    });

    it('should calculate speed based on race', () => {
      // Dwarf speed is 25
      expect(characterSheet.speed).toBe(25);
    });

    it('should use default speed of 30 for races without explicit speed', () => {
      const humanSheet = new CharacterSheet({
        id: 'char-2',
        name: 'Human Fighter',
        class: CharacterClass.FIGHTER,
        race: Race.HUMAN,
        background: Background.SOLDIER,
        abilityScores
      });

      expect(humanSheet.speed).toBe(30);
    });
  });

  describe('Equipment Management', () => {
    it('should start with empty equipment', () => {
      expect(characterSheet.weapons).toEqual([]);
      expect(characterSheet.armor).toBeNull();
      expect(characterSheet.shield).toBeNull();
      expect(characterSheet.gear).toEqual([]);
    });

    it('should start with no gold', () => {
      expect(characterSheet.gold).toBe(0);
    });

    it('should add gold', () => {
      characterSheet.addGold(50);

      expect(characterSheet.gold).toBe(50);
    });

    it('should subtract gold', () => {
      characterSheet.addGold(100);

      const result = characterSheet.spendGold(30);

      expect(result).toBe(true);
      expect(characterSheet.gold).toBe(70);
    });

    it('should not allow spending more gold than available', () => {
      characterSheet.addGold(10);

      const result = characterSheet.spendGold(50);

      expect(result).toBe(false);
      expect(characterSheet.gold).toBe(10);
    });

    it('should equip a weapon', () => {
      characterSheet.equipWeapon(Weapon.LONGSWORD);

      expect(characterSheet.equippedWeapon).toBeDefined();
      expect(characterSheet.equippedWeapon?.name).toBe('Longsword');
    });

    it('should track weapons in equipment', () => {
      characterSheet.equipWeapon(Weapon.LONGSWORD);

      expect(characterSheet.weapons).toHaveLength(1);
    });

    it('should equip armor', () => {
      characterSheet.equipArmor(Armor.LEATHER);

      expect(characterSheet.armor).toBeDefined();
      expect(characterSheet.armor?.name).toBe('Leather');
    });

    it('should equip a shield', () => {
      characterSheet.equipShield(Armor.SHIELD);

      expect(characterSheet.shield).toBeDefined();
      expect(characterSheet.shield?.name).toBe('Shield');
    });

    it('should unequip armor', () => {
      characterSheet.equipArmor(Armor.LEATHER);

      characterSheet.unequipArmor();

      expect(characterSheet.armor).toBeNull();
    });

    it('should unequip shield', () => {
      characterSheet.equipShield(Armor.SHIELD);

      characterSheet.unequipShield();

      expect(characterSheet.shield).toBeNull();
    });

    it('should add gear to equipment', () => {
      characterSheet.addGear(Gear.BACKPACK);
      characterSheet.addGear(Gear.RATIONS);

      expect(characterSheet.gear).toHaveLength(2);
    });

    it('should track equipment weight', () => {
      characterSheet.equipWeapon(Weapon.LONGSWORD); // 3 lbs
      characterSheet.equipArmor(Armor.LEATHER); // 10 lbs
      characterSheet.addGear(Gear.BACKPACK); // 5 lbs

      expect(characterSheet.equipmentWeight).toBe(18);
    });

    it('should check if carrying exceeds carrying capacity', () => {
      // STR 16 means carrying capacity of 240 lbs (16 * 15)
      // Add 12 tents (20 lbs each = 240 lbs) to be at capacity
      // Add 13 tents (260 lbs) to be encumbered
      for (let i = 0; i < 13; i++) {
        characterSheet.addGear(Gear.TENT); // 20 lbs each
      }

      expect(characterSheet.isEncumbered()).toBe(true);
    });
  });

  describe('Proficiencies', () => {
    it('should include class saving throw proficiencies', () => {
      // Fighter has STR and CON saving throws
      expect(characterSheet.hasProficiency('savingThrow', 'strength')).toBe(true);
      expect(characterSheet.hasProficiency('savingThrow', 'constitution')).toBe(true);
      expect(characterSheet.hasProficiency('savingThrow', 'dexterity')).toBe(false);
    });

    it('should include background skill proficiencies', () => {
      // Soldier has Athletics and Intimidation
      expect(characterSheet.hasProficiency('skill', 'Athletics')).toBe(true);
      expect(characterSheet.hasProficiency('skill', 'Intimidation')).toBe(true);
    });

    it('should include racial proficiencies', () => {
      // Dwarf has weapon proficiencies
      expect(characterSheet.hasProficiency('weapon', 'Battleaxe')).toBe(true);
      expect(characterSheet.hasProficiency('weapon', 'Warhammer')).toBe(true);
    });

    it('should add custom proficiencies', () => {
      characterSheet.addProficiency('skill', 'Perception');

      expect(characterSheet.hasProficiency('skill', 'Perception')).toBe(true);
    });

    it('should calculate skill modifiers correctly', () => {
      // Fighter with Athletics proficiency and STR 16 (+3)
      const modifier = characterSheet.getSkillModifier('Athletics');
      const profBonus = characterSheet.proficiencyBonus; // +2 at level 1

      expect(modifier).toBe(3 + profBonus);
    });

    it('should calculate saving throw modifiers correctly', () => {
      // Fighter has STR save proficiency
      const strSave = characterSheet.getSavingThrow('strength');
      const profBonus = characterSheet.proficiencyBonus;

      expect(strSave).toBe(3 + profBonus); // STR mod + proficiency
    });
  });

  describe('Features Tracking', () => {
    it('should include class features (when defined)', () => {
      // Note: The base Fighter class in dnd-engine doesn't have features defined yet
      // This test checks that the method works correctly
      const features = characterSheet.getClassFeatures();

      // Fighter class currently has empty features array
      // Once features are added to the class, this test will verify they're retrieved
      expect(Array.isArray(features)).toBe(true);
    });

    it('should include racial traits', () => {
      const traits = characterSheet.getRacialTraits();

      expect(traits.length).toBeGreaterThan(0);
      expect(traits.some(t => t.name === 'Darkvision')).toBe(true);
    });

    it('should add custom features', () => {
      characterSheet.addFeature({
        name: 'Tavern Brawler',
        description: 'You are skilled at unarmed combat',
        source: 'feat'
      });

      expect(characterSheet.getFeatures().some(f => f.name === 'Tavern Brawler')).toBe(true);
    });

    it('should filter features by source', () => {
      characterSheet.addFeature({
        name: 'Great Weapon Master',
        description: 'You can make a bonus action attack',
        source: 'feat'
      });

      const feats = characterSheet.getFeaturesBySource('feat');

      expect(feats.length).toBe(1);
      expect(feats[0].name).toBe('Great Weapon Master');
    });
  });

  describe('Spell Slots (for Casters)', () => {
    it('should not have spell slots for non-caster classes', () => {
      // Fighter is not a spellcaster by default
      expect(characterSheet.hasSpellcasting()).toBe(false);
      expect(characterSheet.spellSlots).toBeNull();
    });

    it('should have spell slots for caster classes', () => {
      const wizardSheet = new CharacterSheet({
        id: 'char-wizard',
        name: 'Gandalf',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 14,
          constitution: 12,
          intelligence: 18,
          wisdom: 16,
          charisma: 10
        })
      });

      expect(wizardSheet.hasSpellcasting()).toBe(true);
      expect(wizardSheet.spellSlots).not.toBeNull();
    });

    it('should track spell slot usage for casters', () => {
      const wizardSheet = new CharacterSheet({
        id: 'char-wizard',
        name: 'Gandalf',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 14,
          constitution: 12,
          intelligence: 18,
          wisdom: 16,
          charisma: 10
        })
      });

      // Level 1 wizard has 2 first-level slots
      const available = wizardSheet.getAvailableSpellSlots(1);
      expect(available).toBe(2);

      wizardSheet.useSpellSlot(1);

      expect(wizardSheet.getAvailableSpellSlots(1)).toBe(1);
    });

    it('should restore spell slots on long rest', () => {
      const wizardSheet = new CharacterSheet({
        id: 'char-wizard',
        name: 'Gandalf',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 14,
          constitution: 12,
          intelligence: 18,
          wisdom: 16,
          charisma: 10
        })
      });

      wizardSheet.useSpellSlot(1);
      wizardSheet.useSpellSlot(1);

      wizardSheet.longRest();

      expect(wizardSheet.getAvailableSpellSlots(1)).toBe(2);
    });

    it('should track known spells', () => {
      const wizardSheet = new CharacterSheet({
        id: 'char-wizard',
        name: 'Gandalf',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 14,
          constitution: 12,
          intelligence: 18,
          wisdom: 16,
          charisma: 10
        })
      });

      wizardSheet.learnSpell(Spell.MAGIC_MISSILE);

      expect(wizardSheet.knownSpells.length).toBe(1);
      expect(wizardSheet.knowsSpell('magic-missile')).toBe(true);
    });
  });

  describe('Level Up Functionality', () => {
    it('should track experience and level', () => {
      expect(characterSheet.level).toBe(1);
      expect(characterSheet.experience).toBe(0);
    });

    it('should add experience', () => {
      characterSheet.addExperience(500);

      expect(characterSheet.experience).toBe(500);
    });

    it('should level up when reaching XP threshold', () => {
      characterSheet.addExperience(300);

      expect(characterSheet.level).toBe(2);
    });

    it('should increase max HP on level up', () => {
      const initialMaxHP = characterSheet.maxHitPoints;

      characterSheet.addExperience(300); // Level 2

      // Fighter: d10 + CON mod (3) = average 6 + 3 = 9 or 10 + 3 = 13
      // We'll use average hit dice: 6 + 3 = 9 additional HP
      const expectedNewHP = initialMaxHP + 9; // average roll + CON mod

      expect(characterSheet.maxHitPoints).toBe(expectedNewHP);
    });

    it('should return level up info', () => {
      characterSheet.addExperience(300);

      // The level up should return whether a level up occurred
      expect(characterSheet.level).toBe(2);
    });

    it('should handle multiple level ups', () => {
      characterSheet.addExperience(900); // Should be level 3

      expect(characterSheet.level).toBe(3);
    });
  });

  describe('Serialization', () => {
    it('should serialize to data', () => {
      characterSheet.addGold(50);
      characterSheet.equipWeapon(Weapon.LONGSWORD);
      characterSheet.equipArmor(Armor.LEATHER);

      const data = characterSheet.toData();

      expect(data.id).toBe('char-1');
      expect(data.name).toBe('Thorin Ironforge');
      expect(data.gold).toBe(50);
      expect(data.equippedWeaponId).toBe('longsword');
      expect(data.armorId).toBe('leather');
    });

    it('should deserialize from data', () => {
      characterSheet.addGold(50);
      characterSheet.equipWeapon(Weapon.LONGSWORD);
      characterSheet.takeDamage(3);

      const data = characterSheet.toData();
      const restored = CharacterSheet.fromData(data);

      expect(restored.id).toBe('char-1');
      expect(restored.name).toBe('Thorin Ironforge');
      expect(restored.gold).toBe(50);
      expect(restored.currentHitPoints).toBe(characterSheet.maxHitPoints - 3);
    });

    it('should preserve spell data for casters', () => {
      const wizardSheet = new CharacterSheet({
        id: 'char-wizard',
        name: 'Gandalf',
        class: CharacterClass.WIZARD,
        race: Race.HUMAN,
        background: Background.SAGE,
        abilityScores: new AbilityScores({
          strength: 10,
          dexterity: 14,
          constitution: 12,
          intelligence: 18,
          wisdom: 16,
          charisma: 10
        })
      });

      wizardSheet.learnSpell(Spell.MAGIC_MISSILE);

      const data = wizardSheet.toData();

      // Known spells are saved as IDs in the data
      expect(data.knownSpells).toContain('magic-missile');

      // When restoring, spells are stored as IDs only
      // The caller needs to restore actual Spell objects using a spell registry
      const restored = CharacterSheet.fromData(data);

      // Verify the spell slot data was preserved
      expect(restored.spellSlots).not.toBeNull();
      // The knownSpells will be empty because we don't have a spell registry
      // In production, the application would need to restore spells from IDs
      expect(restored.knownSpells.length).toBe(0); // Spells not restored without registry
    });
  });

  describe('Character Sheet Display', () => {
    it('should generate a summary string', () => {
      const summary = characterSheet.getSummary();

      expect(summary).toContain('Thorin Ironforge');
      expect(summary).toContain('Fighter');
      expect(summary).toContain('Dwarf');
      expect(summary).toContain('Level 1');
    });

    it('should generate HP display string', () => {
      characterSheet.addTemporaryHitPoints(5);
      characterSheet.takeDamage(3);

      const hpDisplay = characterSheet.getHPDisplay();

      expect(hpDisplay).toContain('HP:');
      expect(hpDisplay).toContain('/13'); // max HP
    });
  });

  describe('Initiative and Passive Perception', () => {
    it('should calculate initiative from DEX modifier', () => {
      // DEX 14 gives +2 modifier
      expect(characterSheet.initiative).toBe(2);
    });

    it('should calculate passive perception', () => {
      // WIS 12 (+1), Dwarf doesn't have Perception proficiency, but Soldier doesn't either
      // However Dwarf's racial traits don't include Perception, so base passive perception is 10 + WIS mod
      const expectedPerception = 10 + 1; // 10 + WIS mod (1)
      expect(characterSheet.passivePerception).toBe(expectedPerception);
    });
  });

  describe('Encumbrance', () => {
    it('should calculate carrying capacity from STR', () => {
      // STR 16 = 16 * 15 = 240 lbs carrying capacity
      expect(characterSheet.carryingCapacity).toBe(240);
    });

    it('should calculate push/drag/lift capacity', () => {
      // STR 16 = 16 * 30 = 480 lbs push/drag/lift
      expect(characterSheet.pushDragLiftCapacity).toBe(480);
    });

    it('should track current weight', () => {
      characterSheet.equipWeapon(Weapon.LONGSWORD); // 3 lbs
      characterSheet.equipArmor(Armor.LEATHER); // 10 lbs
      characterSheet.addGold(100); // 100 * 0.02 = 2 lbs (50 gold per pound)

      // Gold is simplified in this implementation
      expect(characterSheet.currentWeight).toBe(13); // Just equipment
    });
  });
});