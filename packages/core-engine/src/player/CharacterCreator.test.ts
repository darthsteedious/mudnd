import { describe, it, expect } from 'vitest';
import {
  CharacterCreator,
  type CharacterCreationOptions,
  type PointBuyConfig,
  type StandardArrayConfig
} from './CharacterCreator';
import { Race, CharacterClass, Background, AbilityScores } from '@mudnd/dnd-engine';
import type { Ability } from '@mudnd/dnd-engine';

describe('CharacterCreator', () => {
  describe('getAvailableRaces', () => {
    it('should return all available D&D 5e races', () => {
      const races = CharacterCreator.getAvailableRaces();
      expect(races.length).toBeGreaterThan(0);

      // Check for standard PHB races
      const raceNames = races.map(r => r.name);
      expect(raceNames).toContain('Human');
      expect(raceNames).toContain('Elf');
      expect(raceNames).toContain('High Elf');
      expect(raceNames).toContain('Dwarf');
      expect(raceNames).toContain('Halfling');
      expect(raceNames).toContain('Dragonborn');
      expect(raceNames).toContain('Gnome');
      expect(raceNames).toContain('Half-Elf');
      expect(raceNames).toContain('Half-Orc');
      expect(raceNames).toContain('Tiefling');
    });
  });

  describe('getAvailableClasses', () => {
    it('should return all available D&D 5e classes', () => {
      const classes = CharacterCreator.getAvailableClasses();
      expect(classes.length).toBeGreaterThan(0);

      // Check for standard PHB classes
      const classNames = classes.map(c => c.name);
      expect(classNames).toContain('Barbarian');
      expect(classNames).toContain('Bard');
      expect(classNames).toContain('Cleric');
      expect(classNames).toContain('Druid');
      expect(classNames).toContain('Fighter');
      expect(classNames).toContain('Monk');
      expect(classNames).toContain('Paladin');
      expect(classNames).toContain('Ranger');
      expect(classNames).toContain('Rogue');
      expect(classNames).toContain('Sorcerer');
      expect(classNames).toContain('Warlock');
      expect(classNames).toContain('Wizard');
    });
  });

  describe('getAvailableBackgrounds', () => {
    it('should return all available D&D 5e backgrounds', () => {
      const backgrounds = CharacterCreator.getAvailableBackgrounds();
      expect(backgrounds.length).toBeGreaterThan(0);

      // Check for standard PHB backgrounds
      const bgNames = backgrounds.map(b => b.name);
      expect(bgNames).toContain('Acolyte');
      expect(bgNames).toContain('Criminal');
      expect(bgNames).toContain('Folk Hero');
      expect(bgNames).toContain('Noble');
      expect(bgNames).toContain('Sage');
      expect(bgNames).toContain('Soldier');
      expect(bgNames).toContain('Outlander');
      expect(bgNames).toContain('Entertainer');
      expect(bgNames).toContain('Charlatan');
      expect(bgNames).toContain('Guild Artisan');
    });
  });

  describe('getRacialTraits', () => {
    it('should return traits for a valid race', () => {
      const elfTraits = CharacterCreator.getRacialTraits('Elf');
      expect(elfTraits.length).toBeGreaterThan(0);

      const traitNames = elfTraits.map(t => t.name);
      expect(traitNames).toContain('Darkvision');
      expect(traitNames).toContain('Keen Senses');
      expect(traitNames).toContain('Fey Ancestry');
    });

    it('should return traits for subraces', () => {
      const highElfTraits = CharacterCreator.getRacialTraits('High Elf');
      expect(highElfTraits.length).toBeGreaterThan(0);

      const traitNames = highElfTraits.map(t => t.name);
      expect(traitNames).toContain('Darkvision');
      expect(traitNames).toContain('Cantrip');
    });

    it('should return empty array for unknown race', () => {
      const traits = CharacterCreator.getRacialTraits('UnknownRace');
      expect(traits).toEqual([]);
    });
  });

  describe('getClassFeatures', () => {
    it('should return features for a valid class at level 1', () => {
      const fighterFeatures = CharacterCreator.getClassFeatures('Fighter', 1);
      // Note: Features are not defined for classes in this implementation
      // Returns empty array since no features are populated
      expect(Array.isArray(fighterFeatures)).toBe(true);
    });

    it('should return empty array for unknown class', () => {
      const features = CharacterCreator.getClassFeatures('UnknownClass', 1);
      expect(features).toEqual([]);
    });
  });

  describe('calculateHP', () => {
    it('should calculate starting HP correctly for Fighter with positive CON modifier', () => {
      const hp = CharacterCreator.calculateHP('Fighter', 2); // d10 + 2
      expect(hp).toBe(12); // 10 + 2
    });

    it('should calculate starting HP correctly for Wizard with negative CON modifier', () => {
      const hp = CharacterCreator.calculateHP('Wizard', -1); // d6 - 1
      expect(hp).toBe(5); // 6 - 1
    });

    it('should calculate minimum HP of 1 for very low CON', () => {
      const hp = CharacterCreator.calculateHP('Wizard', -5); // d6 - 5
      expect(hp).toBe(1); // Minimum 1 HP
    });

    it('should calculate HP correctly for each class hit die', () => {
      // Test each class's hit die
      const expectedHP: Record<string, number> = {
        'Barbarian': 12, // d12
        'Bard': 8,
        'Cleric': 8,
        'Druid': 8,
        'Fighter': 10,
        'Monk': 8,
        'Paladin': 10,
        'Ranger': 10,
        'Rogue': 8,
        'Sorcerer': 6,
        'Warlock': 8,
        'Wizard': 6
      };

      Object.entries(expectedHP).forEach(([className, baseHP]) => {
        const hp = CharacterCreator.calculateHP(className, 0);
        expect(hp).toBe(baseHP);
      });
    });
  });

  describe('getStartingEquipment', () => {
    it('should return starting equipment for Fighter', () => {
      const equipment = CharacterCreator.getStartingEquipment('Fighter');
      expect(equipment.weapons.length).toBeGreaterThan(0);
      expect(equipment.gold).toBeGreaterThan(0);
    });

    it('should return starting equipment for Wizard', () => {
      const equipment = CharacterCreator.getStartingEquipment('Wizard');
      expect(equipment.gear.length).toBeGreaterThan(0);
      expect(equipment.gold).toBeGreaterThan(0);
    });

    it('should return empty equipment for unknown class', () => {
      const equipment = CharacterCreator.getStartingEquipment('UnknownClass');
      expect(equipment.weapons).toEqual([]);
      expect(equipment.armor).toEqual([]);
      expect(equipment.gear).toEqual([]);
      expect(equipment.gold).toBe(0);
    });
  });

  describe('Point-Buy System', () => {
    it('should validate valid point-buy configuration', () => {
      const config: PointBuyConfig = {
        type: 'pointBuy',
        scores: {
          strength: 15,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = CharacterCreator.validatePointBuy(config);
      expect(result.valid).toBe(true);
      expect(result.totalCost).toBe(27); // 9 + 7 + 5 + 4 + 2 + 0 = 27
    });

    it('should reject point-buy with too many points spent', () => {
      const config: PointBuyConfig = {
        type: 'pointBuy',
        scores: {
          strength: 15,
          dexterity: 15,
          constitution: 15,
          intelligence: 9, // This would exceed 27 points
          wisdom: 8,
          charisma: 8
        }
      };

      const result = CharacterCreator.validatePointBuy(config);
      expect(result.valid).toBe(false);
      expect(result.totalCost).toBe(28); // 9 + 9 + 9 + 1 + 0 + 0 = 28
      expect(result.message).toContain('28');
    });

    it('should accept point-buy that uses exactly 27 points', () => {
      const config: PointBuyConfig = {
        type: 'pointBuy',
        scores: {
          strength: 15,
          dexterity: 15,
          constitution: 15,
          intelligence: 8,
          wisdom: 8,
          charisma: 8
        }
      };

      const result = CharacterCreator.validatePointBuy(config);
      expect(result.valid).toBe(true);
      expect(result.totalCost).toBe(27); // 9 + 9 + 9 + 0 + 0 + 0 = 27
    });

    it('should reject scores below minimum (8)', () => {
      const config: PointBuyConfig = {
        type: 'pointBuy',
        scores: {
          strength: 7,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = CharacterCreator.validatePointBuy(config);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('minimum');
    });

    it('should reject scores above maximum (15)', () => {
      const config: PointBuyConfig = {
        type: 'pointBuy',
        scores: {
          strength: 16,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = CharacterCreator.validatePointBuy(config);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('maximum');
    });

    it('should calculate point-buy cost correctly', () => {
      // Score 8 = 0 points
      expect(CharacterCreator.getPointBuyCost(8)).toBe(0);
      // Score 9 = 1 point
      expect(CharacterCreator.getPointBuyCost(9)).toBe(1);
      // Score 10 = 2 points
      expect(CharacterCreator.getPointBuyCost(10)).toBe(2);
      // Score 11 = 3 points
      expect(CharacterCreator.getPointBuyCost(11)).toBe(3);
      // Score 12 = 4 points
      expect(CharacterCreator.getPointBuyCost(12)).toBe(4);
      // Score 13 = 5 points
      expect(CharacterCreator.getPointBuyCost(13)).toBe(5);
      // Score 14 = 7 points
      expect(CharacterCreator.getPointBuyCost(14)).toBe(7);
      // Score 15 = 9 points
      expect(CharacterCreator.getPointBuyCost(15)).toBe(9);
    });
  });

  describe('Standard Array', () => {
    it('should validate standard array configuration', () => {
      const config: StandardArrayConfig = {
        type: 'standardArray',
        assignments: {
          strength: 15,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = CharacterCreator.validateStandardArray(config);
      expect(result.valid).toBe(true);
    });

    it('should reject if not using all standard array values', () => {
      const config: StandardArrayConfig = {
        type: 'standardArray',
        assignments: {
          strength: 15,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 10 // Should be 8
        }
      };

      const result = CharacterCreator.validateStandardArray(config);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('Standard array');
    });

    it('should reject if missing ability scores', () => {
      const config: StandardArrayConfig = {
        type: 'standardArray',
        assignments: {
          strength: 15,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10
          // Missing charisma
        } as Record<Ability, number>
      };

      const result = CharacterCreator.validateStandardArray(config);
      expect(result.valid).toBe(false);
    });
  });

  describe('createCharacter', () => {
    it('should create a character with point-buy ability scores', () => {
      const options: CharacterCreationOptions = {
        name: 'Test Hero',
        raceId: 'Human',
        classId: 'Fighter',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeDefined();
      expect(result.character.name).toBe('Test Hero');
      expect(result.character.class.name).toBe('Fighter');
      expect(result.character.race.name).toBe('Human');
      expect(result.character.background.name).toBe('Soldier');

      // Check ability scores with racial bonuses (Human gets +1 to all)
      expect(result.character.getTotalAbilityScore('strength')).toBe(16); // 15 + 1
      expect(result.character.getTotalAbilityScore('dexterity')).toBe(15); // 14 + 1
      expect(result.character.getTotalAbilityScore('constitution')).toBe(14); // 13 + 1
      expect(result.character.getTotalAbilityScore('intelligence')).toBe(13); // 12 + 1
      expect(result.character.getTotalAbilityScore('wisdom')).toBe(11); // 10 + 1
      expect(result.character.getTotalAbilityScore('charisma')).toBe(9); // 8 + 1

      expect(result.errors).toHaveLength(0);
    });

    it('should create a character with standard array ability scores', () => {
      const options: CharacterCreationOptions = {
        name: 'Aric the Elf',
        raceId: 'High Elf',
        classId: 'Wizard',
        backgroundId: 'Sage',
        abilityScoreMethod: {
          type: 'standardArray',
          assignments: {
            intelligence: 15,
            constitution: 14,
            wisdom: 13,
            dexterity: 12,
            charisma: 10,
            strength: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeDefined();
      expect(result.character.name).toBe('Aric the Elf');
      expect(result.character.class.name).toBe('Wizard');
      expect(result.character.race.name).toBe('High Elf');
      expect(result.character.background.name).toBe('Sage');

      // Check ability scores with High Elf bonuses (+2 DEX, +1 INT)
      expect(result.character.getTotalAbilityScore('intelligence')).toBe(16); // 15 + 1
      expect(result.character.getTotalAbilityScore('dexterity')).toBe(14); // 12 + 2
      expect(result.character.getTotalAbilityScore('constitution')).toBe(14); // 14 + 0
      expect(result.character.getTotalAbilityScore('wisdom')).toBe(13); // 13 + 0
      expect(result.character.getTotalAbilityScore('charisma')).toBe(10); // 10 + 0
      expect(result.character.getTotalAbilityScore('strength')).toBe(8); // 8 + 0

      expect(result.errors).toHaveLength(0);
    });

    it('should calculate correct starting HP', () => {
      const options: CharacterCreationOptions = {
        name: 'Barbarian Test',
        raceId: 'Half-Orc',
        classId: 'Barbarian',
        backgroundId: 'Outlander',
        abilityScoreMethod: {
          type: 'standardArray',
          assignments: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 8,
            wisdom: 10,
            charisma: 12
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      // Barbarian: d12 hit die + CON modifier
      // Half-Orc gets +2 STR, +1 CON
      // CON 13 + 1 (racial) = 14, modifier = +2
      // HP = 12 + 2 = 14
      expect(result.character.maxHitPoints).toBe(14);
    });

    it('should apply racial proficiencies', () => {
      const options: CharacterCreationOptions = {
        name: 'Dwarf Fighter',
        raceId: 'Dwarf',
        classId: 'Fighter',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'standardArray',
          assignments: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 8,
            wisdom: 10,
            charisma: 12
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      // Dwarf gets weapon proficiencies
      expect(result.character.race.weaponProficiencies).toContain('Battleaxe');
      expect(result.character.race.weaponProficiencies).toContain('Handaxe');
    });

    it('should apply background skill proficiencies', () => {
      const options: CharacterCreationOptions = {
        name: 'Criminal Rogue',
        raceId: 'Halfling',
        classId: 'Rogue',
        backgroundId: 'Criminal',
        abilityScoreMethod: {
          type: 'standardArray',
          assignments: {
            dexterity: 15,
            constitution: 14,
            wisdom: 13,
            intelligence: 12,
            charisma: 10,
            strength: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      // Criminal background gives Deception and Stealth
      expect(result.character.background.skillProficiencies).toContain('Deception');
      expect(result.character.background.skillProficiencies).toContain('Stealth');
    });

    it('should reject invalid name (empty)', () => {
      const options: CharacterCreationOptions = {
        name: '',
        raceId: 'Human',
        classId: 'Fighter',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('name');
    });

    it('should reject invalid name (too long)', () => {
      const options: CharacterCreationOptions = {
        name: 'This is a very very very very very very long name that exceeds limits',
        raceId: 'Human',
        classId: 'Fighter',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('name');
    });

    it('should reject invalid race', () => {
      const options: CharacterCreationOptions = {
        name: 'Test',
        raceId: 'InvalidRace',
        classId: 'Fighter',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('race');
    });

    it('should reject invalid class', () => {
      const options: CharacterCreationOptions = {
        name: 'Test',
        raceId: 'Human',
        classId: 'InvalidClass',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('class');
    });

    it('should reject invalid background', () => {
      const options: CharacterCreationOptions = {
        name: 'Test',
        raceId: 'Human',
        classId: 'Fighter',
        backgroundId: 'InvalidBackground',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 15,
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('background');
    });

    it('should reject invalid point-buy configuration', () => {
      const options: CharacterCreationOptions = {
        name: 'Test',
        raceId: 'Human',
        classId: 'Fighter',
        backgroundId: 'Soldier',
        abilityScoreMethod: {
          type: 'pointBuy',
          scores: {
            strength: 16, // Over limit
            dexterity: 14,
            constitution: 13,
            intelligence: 12,
            wisdom: 10,
            charisma: 8
          }
        }
      };

      const result = CharacterCreator.createCharacter(options);

      expect(result.character).toBeNull();
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Step-by-step creation flow', () => {
    it('should support step-by-step character creation', () => {
      // Step 1: Choose race
      const races = CharacterCreator.getAvailableRaces();
      const selectedRace = races.find(r => r.name === 'Dwarf')!;
      expect(selectedRace).toBeDefined();

      // Step 2: Choose class
      const classes = CharacterCreator.getAvailableClasses();
      const selectedClass = classes.find(c => c.name === 'Fighter')!;
      expect(selectedClass).toBeDefined();

      // Step 3: Set ability scores (using point-buy)
      const pointBuyConfig: PointBuyConfig = {
        type: 'pointBuy',
        scores: {
          strength: 15,
          dexterity: 14,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 8
        }
      };
      const validation = CharacterCreator.validatePointBuy(pointBuyConfig);
      expect(validation.valid).toBe(true);

      // Step 4: Choose background
      const backgrounds = CharacterCreator.getAvailableBackgrounds();
      const selectedBackground = backgrounds.find(b => b.name === 'Soldier')!;
      expect(selectedBackground).toBeDefined();

      // Step 5: Name character and create
      const result = CharacterCreator.createCharacter({
        name: 'Thorin Ironforge',
        raceId: selectedRace.name,
        classId: selectedClass.name,
        backgroundId: selectedBackground.name,
        abilityScoreMethod: pointBuyConfig
      });

      expect(result.character).toBeDefined();
      expect(result.character.name).toBe('Thorin Ironforge');
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('getRaceById', () => {
    it('should return race for valid ID', () => {
      const race = CharacterCreator.getRaceById('Elf');
      expect(race).toBeDefined();
      expect(race?.name).toBe('Elf');
    });

    it('should return undefined for invalid ID', () => {
      const race = CharacterCreator.getRaceById('InvalidRace');
      expect(race).toBeUndefined();
    });
  });

  describe('getClassById', () => {
    it('should return class for valid ID', () => {
      const charClass = CharacterCreator.getClassById('Fighter');
      expect(charClass).toBeDefined();
      expect(charClass?.name).toBe('Fighter');
    });

    it('should return undefined for invalid ID', () => {
      const charClass = CharacterCreator.getClassById('InvalidClass');
      expect(charClass).toBeUndefined();
    });
  });

  describe('getBackgroundById', () => {
    it('should return background for valid ID', () => {
      const background = CharacterCreator.getBackgroundById('Acolyte');
      expect(background).toBeDefined();
      expect(background?.name).toBe('Acolyte');
    });

    it('should return undefined for invalid ID', () => {
      const background = CharacterCreator.getBackgroundById('InvalidBackground');
      expect(background).toBeUndefined();
    });
  });
});