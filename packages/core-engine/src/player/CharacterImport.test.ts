import { describe, it, expect } from 'vitest';
import {
  CharacterImport,
  detectFormat,
  validateImport,
  type ImportFormat,
  type ImportValidationResult
} from './CharacterImport';

describe('CharacterImport', () => {
  describe('detectFormat', () => {
    it('should detect D&D Beyond format', () => {
      const dndBeyondData = {
        data: {
          name: 'Gandalf',
          race: {
            fullName: 'High Elf'
          },
          classes: [{
            definition: {
              name: 'Wizard',
              hitDie: 6
            },
            level: 5
          }],
          background: {
            definition: {
              name: 'Sage'
            }
          },
          stats: [
            { id: 1, value: 8 },
            { id: 2, value: 14 },
            { id: 3, value: 12 },
            { id: 4, value: 16 },
            { id: 5, value: 13 },
            { id: 6, value: 10 }
          ]
        }
      };

      expect(detectFormat(dndBeyondData)).toBe('dndbeyond');
    });

    it('should detect Roll20 format', () => {
      const roll20Data = {
        character: {
          name: 'Aragorn',
          race: 'Human',
          class: 'Ranger',
          level: 10,
          background: 'Outlander',
          attributes: {
            strength: { value: 16 },
            dexterity: { value: 14 },
            constitution: { value: 14 },
            intelligence: { value: 10 },
            wisdom: { value: 14 },
            charisma: { value: 12 }
          }
        }
      };

      expect(detectFormat(roll20Data)).toBe('roll20');
    });

    it('should detect Foundry VTT format', () => {
      const foundryData = {
        name: 'Legolas',
        type: 'character',
        data: {
          details: {
            race: 'Elf',
            background: 'Outlander'
          },
          classes: [{
            name: 'Fighter',
            data: { levels: 8 }
          }],
          abilities: {
            str: { value: 12 },
            dex: { value: 18 },
            con: { value: 14 },
            int: { value: 10 },
            wis: { value: 14 },
            cha: { value: 10 }
          }
        }
      };

      expect(detectFormat(foundryData)).toBe('foundry');
    });

    it('should detect generic format', () => {
      const genericData = {
        name: 'Frodo',
        race: 'Halfling',
        className: 'Rogue',
        level: 4,
        background: 'Folk Hero',
        abilityScores: {
          strength: 8,
          dexterity: 16,
          constitution: 12,
          intelligence: 14,
          wisdom: 10,
          charisma: 12
        }
      };

      expect(detectFormat(genericData)).toBe('generic');
    });

    it('should return unknown for unrecognized format', () => {
      const unknownData = {
        foo: 'bar'
      };

      expect(detectFormat(unknownData)).toBe('unknown');
    });
  });

  describe('validateImport', () => {
    it('should validate correct D&D Beyond data', () => {
      const validData = {
        data: {
          name: 'Gimli',
          race: { fullName: 'Dwarf' },
          classes: [{
            definition: { name: 'Fighter' },
            level: 6
          }],
          background: { definition: { name: 'Soldier' } },
          stats: [
            { id: 1, value: 16 },
            { id: 2, value: 12 },
            { id: 3, value: 16 },
            { id: 4, value: 10 },
            { id: 5, value: 12 },
            { id: 6, value: 8 }
          ]
        }
      };

      const result = validateImport(validData, 'dndbeyond');

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should report missing required fields', () => {
      const invalidData = {
        data: {
          name: 'Missing Fields'
          // Missing race, classes, etc.
        }
      };

      const result = validateImport(invalidData, 'dndbeyond');

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.includes('Race') || e.includes('Class') || e.includes('Background'))).toBe(true);
    });

    it('should validate ability scores', () => {
      const invalidScoresData = {
        data: {
          name: 'Bad Scores',
          race: { fullName: 'Human' },
          classes: [{
            definition: { name: 'Fighter' },
            level: 1
          }],
          background: { definition: { name: 'Soldier' } },
          stats: [
            { id: 1, value: 0 }, // Invalid: < 1
            { id: 2, value: 35 },  // Invalid: > 30
            { id: 3, value: 10 },
            { id: 4, value: 10 },
            { id: 5, value: 10 },
            { id: 6, value: 10 }
          ]
        }
      };

      const result = validateImport(invalidScoresData, 'dndbeyond');

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('strength') || e.includes('dexterity'))).toBe(true);
    });

    it('should validate generic format data', () => {
      const validGeneric = {
        name: 'Test Character',
        race: 'Human',
        className: 'Fighter',
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: 16,
          dexterity: 12,
          constitution: 14,
          intelligence: 10,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = validateImport(validGeneric, 'generic');

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('importCharacter', () => {
    describe('D&D Beyond format', () => {
      it('should import basic character data', async () => {
        const dndBeyondData = {
          data: {
            name: 'Gandalf the Grey',
            race: { fullName: 'High Elf' },
            classes: [{
              definition: { name: 'Wizard' },
              level: 17
            }],
            background: { definition: { name: 'Sage' } },
            stats: [
              { id: 1, value: 10 },
              { id: 2, value: 14 },
              { id: 3, value: 14 },
              { id: 4, value: 18 },
              { id: 5, value: 16 },
              { id: 6, value: 12 }
            ]
          }
        };

        const result = await CharacterImport.importCharacter(dndBeyondData, 'dndbeyond');

        expect(result.name).toBe('Gandalf the Grey');
        expect(result.raceName).toBe('High Elf');
        expect(result.className).toBe('Wizard');
        expect(result.level).toBe(17);
        expect(result.backgroundName).toBe('Sage');
        expect(result.abilityScores.strength).toBe(10);
        expect(result.abilityScores.dexterity).toBe(14);
        expect(result.abilityScores.constitution).toBe(14);
        expect(result.abilityScores.intelligence).toBe(18);
        expect(result.abilityScores.wisdom).toBe(16);
        expect(result.abilityScores.charisma).toBe(12);
      });

      it('should import character with equipment', async () => {
        const dndBeyondData = {
          data: {
            name: 'Aragorn',
            race: { fullName: 'Human' },
            classes: [{
              definition: { name: 'Ranger' },
              level: 10
            }],
            background: { definition: { name: 'Outlander' } },
            stats: [
              { id: 1, value: 16 },
              { id: 2, value: 14 },
              { id: 3, value: 14 },
              { id: 4, value: 10 },
              { id: 5, value: 14 },
              { id: 6, value: 12 }
            ],
            inventory: [
              { definition: { name: 'Longsword', type: 'Weapon' }, quantity: 1 },
              { definition: { name: 'Longbow', type: 'Weapon' }, quantity: 1 },
              { definition: { name: 'Backpack', type: 'Adventuring Gear' }, quantity: 1 }
            ],
            currencies: {
              gp: 50,
              sp: 10,
              cp: 25
            }
          }
        };

        const result = await CharacterImport.importCharacter(dndBeyondData, 'dndbeyond');

        expect(result.equipment).toBeDefined();
        expect(result.equipment?.length).toBeGreaterThan(0);
        expect(result.equipment?.some(e => e.name.includes('Longsword'))).toBe(true);
        expect(result.gold).toBeDefined();
        expect(result.gold?.gp).toBe(50);
      });

      it('should import character with spells', async () => {
        const dndBeyondData = {
          data: {
            name: 'Elric',
            race: { fullName: 'Human' },
            classes: [{
              definition: { name: 'Wizard' },
              level: 5
            }],
            background: { definition: { name: 'Sage' } },
            stats: [
              { id: 1, value: 8 },
              { id: 2, value: 14 },
              { id: 3, value: 12 },
              { id: 4, value: 16 },
              { id: 5, value: 14 },
              { id: 6, value: 10 }
            ],
            spells: [
              { definition: { name: 'Fire Bolt', level: 0 } },
              { definition: { name: 'Magic Missile', level: 1 } },
              { definition: { name: 'Shield', level: 1 } },
              { definition: { name: 'Fireball', level: 3 } }
            ]
          }
        };

        const result = await CharacterImport.importCharacter(dndBeyondData, 'dndbeyond');

        expect(result.spells).toBeDefined();
        expect(result.spells?.length).toBe(4);
        expect(result.spells?.some(s => s.name === 'Fire Bolt')).toBe(true);
        expect(result.spells?.some(s => s.name === 'Magic Missile')).toBe(true);
      });

      it('should import character with features and traits', async () => {
        const dndBeyondData = {
          data: {
            name: 'Conan',
            race: { fullName: 'Human' },
            classes: [{
              definition: { name: 'Fighter' },
              level: 5
            }],
            background: { definition: { name: 'Soldier' } },
            stats: [
              { id: 1, value: 18 },
              { id: 2, value: 14 },
              { id: 3, value: 16 },
              { id: 4, value: 10 },
              { id: 5, value: 12 },
              { id: 6, value: 8 }
            ],
            features: [
              { definition: { name: 'Fighting Style', description: 'Great Weapon Fighting' } },
              { definition: { name: 'Second Wind', description: 'Regain HP as bonus action' } }
            ],
            traits: {
              name: 'Personality Traits',
              value: 'I\'m always polite and respectful.'
            }
          }
        };

        const result = await CharacterImport.importCharacter(dndBeyondData, 'dndbeyond');

        expect(result.features).toBeDefined();
        expect(result.features?.length).toBeGreaterThan(0);
        expect(result.features?.some(f => f.name === 'Fighting Style')).toBe(true);
      });
    });

    describe('Roll20 format', () => {
      it('should import basic character from Roll20', async () => {
        const roll20Data = {
          character: {
            name: 'Thorin',
            race: 'Dwarf',
            class: 'Fighter',
            level: 8,
            background: 'Noble',
            attributes: {
              strength: { value: 16 },
              dexterity: { value: 10 },
              constitution: { value: 16 },
              intelligence: { value: 10 },
              wisdom: { value: 12 },
              charisma: { value: 10 }
            }
          }
        };

        const result = await CharacterImport.importCharacter(roll20Data, 'roll20');

        expect(result.name).toBe('Thorin');
        expect(result.raceName).toBe('Dwarf');
        expect(result.className).toBe('Fighter');
        expect(result.level).toBe(8);
        expect(result.backgroundName).toBe('Noble');
        expect(result.abilityScores.strength).toBe(16);
        expect(result.abilityScores.constitution).toBe(16);
      });

      it('should import Roll20 character with proficiencies', async () => {
        const roll20Data = {
          character: {
            name: 'Bilbo',
            race: 'Halfling',
            class: 'Rogue',
            level: 5,
            background: 'Criminal',
            attributes: {
              strength: { value: 8 },
              dexterity: { value: 16 },
              constitution: { value: 12 },
              intelligence: { value: 14 },
              wisdom: { value: 10 },
              charisma: { value: 12 }
            },
            proficiencies: ['Stealth', 'Perception', 'Investigation']
          }
        };

        const result = await CharacterImport.importCharacter(roll20Data, 'roll20');

        expect(result.proficiencies).toBeDefined();
        expect(result.proficiencies.some(p => p.name === 'Stealth')).toBe(true);
        expect(result.proficiencies.some(p => p.name === 'Perception')).toBe(true);
      });
    });

    describe('Foundry VTT format', () => {
      it('should import basic character from Foundry', async () => {
        const foundryData = {
          name: 'Drizzt',
          type: 'character',
          data: {
            details: {
              race: 'Drow Elf',
              background: 'Outlander'
            },
            classes: [{
              name: 'Ranger',
              data: { levels: 12 }
            }],
            abilities: {
              str: { value: 14 },
              dex: { value: 18 },
              con: { value: 14 },
              int: { value: 10 },
              wis: { value: 14 },
              cha: { value: 10 }
            }
          }
        };

        const result = await CharacterImport.importCharacter(foundryData, 'foundry');

        expect(result.name).toBe('Drizzt');
        expect(result.raceName).toBe('Dark Elf'); // Drow is normalized to Dark Elf
        expect(result.className).toBe('Ranger');
        expect(result.level).toBe(12);
        expect(result.backgroundName).toBe('Outlander');
        expect(result.abilityScores.dexterity).toBe(18);
      });

      it('should import Foundry character with equipment', async () => {
        const foundryData = {
          name: 'Gimli',
          type: 'character',
          data: {
            details: {
              race: 'Dwarf',
              background: 'Soldier'
            },
            classes: [{
              name: 'Fighter',
              data: { levels: 6 }
            }],
            abilities: {
              str: { value: 16 },
              dex: { value: 10 },
              con: { value: 16 },
              int: { value: 10 },
              wis: { value: 12 },
              cha: { value: 8 }
            },
            currency: {
              gp: 100,
              sp: 50,
              cp: 25
            },
            items: [
              { name: 'Battleaxe', type: 'weapon' },
              { name: 'Chain Mail', type: 'equipment' }
            ]
          }
        };

        const result = await CharacterImport.importCharacter(foundryData, 'foundry');

        expect(result.equipment).toBeDefined();
        expect(result.equipment?.length).toBeGreaterThan(0);
        expect(result.gold).toBeDefined();
      });
    });

    describe('Generic format', () => {
      it('should import from generic format', async () => {
        const genericData = {
          name: 'Meriadoc Brandybuck',
          race: 'Halfling',
          className: 'Rogue',
          level: 4,
          background: 'Folk Hero',
          abilityScores: {
            strength: 10,
            dexterity: 16,
            constitution: 12,
            intelligence: 12,
            wisdom: 10,
            charisma: 14
          },
          experience: 6500
        };

        const result = await CharacterImport.importCharacter(genericData, 'generic');

        expect(result.name).toBe('Meriadoc Brandybuck');
        expect(result.raceName).toBe('Halfling');
        expect(result.className).toBe('Rogue');
        expect(result.level).toBe(4);
        expect(result.backgroundName).toBe('Folk Hero');
        expect(result.experience).toBe(6500);
        expect(result.abilityScores.dexterity).toBe(16);
      });

      it('should import generic format with equipment', async () => {
        const genericData = {
          name: 'Peregrin Took',
          race: 'Halfling',
          className: 'Fighter',
          level: 3,
          background: 'Noble',
          abilityScores: {
            strength: 12,
            dexterity: 14,
            constitution: 12,
            intelligence: 10,
            wisdom: 8,
            charisma: 14
          },
          equipment: [
            { name: 'Shortsword', quantity: 1 },
            { name: 'Leather Armor', quantity: 1 }
          ],
          gold: { gp: 25, sp: 10 }
        };

        const result = await CharacterImport.importCharacter(genericData, 'generic');

        expect(result.equipment).toBeDefined();
        expect(result.equipment?.length).toBe(2);
        expect(result.gold?.gp).toBe(25);
      });

      it('should import generic format with spells', async () => {
        const genericData = {
          name: 'Elrond',
          race: 'High Elf',
          className: 'Wizard',
          level: 15,
          background: 'Sage',
          abilityScores: {
            strength: 8,
            dexterity: 12,
            constitution: 12,
            intelligence: 20,
            wisdom: 16,
            charisma: 14
          },
          spells: [
            { name: 'Fire Bolt', level: 0 },
            { name: 'Magic Missile', level: 1 },
            { name: 'Fireball', level: 3 }
          ]
        };

        const result = await CharacterImport.importCharacter(genericData, 'generic');

        expect(result.spells).toBeDefined();
        expect(result.spells?.length).toBe(3);
      });

      it('should import generic format with proficiencies', async () => {
        const genericData = {
          name: 'Boromir',
          race: 'Human',
          className: 'Fighter',
          level: 10,
          background: 'Soldier',
          abilityScores: {
            strength: 18,
            dexterity: 12,
            constitution: 14,
            intelligence: 10,
            wisdom: 10,
            charisma: 12
          },
          proficiencies: [
            { type: 'skill', name: 'Athletics' },
            { type: 'skill', name: 'Intimidation' },
            { type: 'savingThrow', name: 'strength' },
            { type: 'savingThrow', name: 'constitution' }
          ]
        };

        const result = await CharacterImport.importCharacter(genericData, 'generic');

        expect(result.proficiencies).toBeDefined();
        expect(result.proficiencies.length).toBe(4);
        expect(result.proficiencies.some(p => p.type === 'skill' && p.name === 'Athletics')).toBe(true);
      });
    });

    describe('Error handling', () => {
      it('should throw error for invalid JSON', async () => {
        await expect(CharacterImport.importCharacter('not an object', 'generic'))
          .rejects.toThrow('Invalid import data');
      });

      it('should throw error for unknown format', async () => {
        const unknownData = { foo: 'bar' };

        await expect(CharacterImport.importCharacter(unknownData, 'unknown'))
          .rejects.toThrow('Could not detect import format');
      });

      it('should succeed with warnings for missing optional fields', async () => {
        const minimalData = {
          name: 'Minimal Character',
          race: 'Human',
          className: 'Fighter',
          level: 1,
          background: 'Soldier',
          abilityScores: {
            strength: 16,
            dexterity: 12,
            constitution: 14,
            intelligence: 10,
            wisdom: 10,
            charisma: 8
          }
        };

        // Should not throw, but will have warnings
        const result = await CharacterImport.importCharacter(minimalData, 'generic');

        expect(result.name).toBe('Minimal Character');
        expect(result.equipment).toBeUndefined();
        expect(result.spells).toBeUndefined();
      });

      it('should handle missing ability score gracefully', async () => {
        const missingScoreData = {
          name: 'Partial Character',
          race: 'Human',
          className: 'Fighter',
          level: 1,
          background: 'Soldier',
          abilityScores: {
            strength: 16,
            dexterity: 12,
            constitution: 14
            // Missing intelligence, wisdom, charisma
          }
        };

        const result = await CharacterImport.importCharacter(missingScoreData, 'generic');

        // Default to 10 for missing scores
        expect(result.abilityScores.intelligence).toBe(10);
        expect(result.abilityScores.wisdom).toBe(10);
        expect(result.abilityScores.charisma).toBe(10);
      });
    });

    describe('Auto-detect format', () => {
      it('should auto-detect and import D&D Beyond format', async () => {
        const dndBeyondData = {
          data: {
            name: 'Auto-detected',
            race: { fullName: 'Elf' },
            classes: [{ definition: { name: 'Wizard' }, level: 5 }],
            background: { definition: { name: 'Sage' } },
            stats: [
              { id: 1, value: 10 },
              { id: 2, value: 14 },
              { id: 3, value: 12 },
              { id: 4, value: 16 },
              { id: 5, value: 14 },
              { id: 6, value: 10 }
            ]
          }
        };

        const result = await CharacterImport.importCharacter(dndBeyondData);

        expect(result.name).toBe('Auto-detected');
        expect(result.className).toBe('Wizard');
      });

      it('should auto-detect and import Roll20 format', async () => {
        const roll20Data = {
          character: {
            name: 'Auto-detected Roll20',
            race: 'Human',
            class: 'Fighter',
            level: 3,
            background: 'Soldier',
            attributes: {
              strength: { value: 16 },
              dexterity: { value: 12 },
              constitution: { value: 14 },
              intelligence: { value: 10 },
              wisdom: { value: 10 },
              charisma: { value: 8 }
            }
          }
        };

        const result = await CharacterImport.importCharacter(roll20Data);

        expect(result.name).toBe('Auto-detected Roll20');
        expect(result.className).toBe('Fighter');
      });

      it('should auto-detect and import Foundry format', async () => {
        const foundryData = {
          name: 'Auto-detected Foundry',
          type: 'character',
          data: {
            details: {
              race: 'Dwarf',
              background: 'Soldier'
            },
            classes: [{ name: 'Fighter', data: { levels: 4 } }],
            abilities: {
              str: { value: 16 },
              dex: { value: 10 },
              con: { value: 16 },
              int: { value: 10 },
              wis: { value: 12 },
              cha: { value: 8 }
            }
          }
        };

        const result = await CharacterImport.importCharacter(foundryData);

        expect(result.name).toBe('Auto-detected Foundry');
        expect(result.className).toBe('Fighter');
      });

      it('should auto-detect and import generic format', async () => {
        const genericData = {
          name: 'Auto-detected Generic',
          race: 'Human',
          className: 'Cleric',
          level: 2,
          background: 'Acolyte',
          abilityScores: {
            strength: 14,
            dexterity: 12,
            constitution: 12,
            intelligence: 10,
            wisdom: 16,
            charisma: 12
          }
        };

        const result = await CharacterImport.importCharacter(genericData);

        expect(result.name).toBe('Auto-detected Generic');
        expect(result.className).toBe('Cleric');
      });

      it('should throw error when cannot auto-detect format', async () => {
        const unknownData = { completelyUnknown: true };

        await expect(CharacterImport.importCharacter(unknownData))
          .rejects.toThrow('Could not detect import format');
      });
    });
  });

  describe('D&D 5e rules compliance', () => {
    it('should validate ability score range (1-30)', () => {
      const invalidData = {
        name: 'Invalid Scores',
        race: 'Human',
        className: 'Fighter',
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: 0, // Invalid: < 1
          dexterity: 35,  // Invalid: > 30
          constitution: 10,
          intelligence: 10,
          wisdom: 10,
          charisma: 10
        }
      };

      const result = validateImport(invalidData, 'generic');

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('strength'))).toBe(true);
      expect(result.errors.some(e => e.includes('dexterity'))).toBe(true);
    });

    it('should warn about scores outside typical PC range (3-20)', () => {
      const unusualScoresData = {
        name: 'Unusual Scores',
        race: 'Human',
        className: 'Fighter',
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: 22, // Outside typical range
          dexterity: 2,  // Outside typical range
          constitution: 10,
          intelligence: 10,
          wisdom: 10,
          charisma: 10
        }
      };

      const result = validateImport(unusualScoresData, 'generic');

      expect(result.valid).toBe(true); // Still valid
      expect(result.warnings.some(w => w.includes('strength') || w.includes('dexterity'))).toBe(true);
    });

    it('should validate level range (1-20)', () => {
      const invalidLevel = {
        name: 'Invalid Level',
        race: 'Human',
        className: 'Wizard',
        level: 25, // Over 20
        background: 'Sage',
        abilityScores: {
          strength: 10,
          dexterity: 10,
          constitution: 10,
          intelligence: 16,
          wisdom: 14,
          charisma: 10
        }
      };

      const result = validateImport(invalidLevel, 'generic');

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('level'))).toBe(true);
    });

    it('should validate valid class name', () => {
      const invalidClass = {
        name: 'Invalid Class',
        race: 'Human',
        className: 'Ninja', // Not a valid D&D class
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: 16,
          dexterity: 14,
          constitution: 14,
          intelligence: 10,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = validateImport(invalidClass, 'generic');

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('class'))).toBe(true);
    });

    it('should validate valid race name', () => {
      const invalidRace = {
        name: 'Invalid Race',
        race: 'Martian', // Not a valid D&D race
        className: 'Fighter',
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: 16,
          dexterity: 14,
          constitution: 14,
          intelligence: 10,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = validateImport(invalidRace, 'generic');

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('race'))).toBe(true);
    });

    it('should validate valid background name', () => {
      const invalidBackground = {
        name: 'Invalid Background',
        race: 'Human',
        className: 'Fighter',
        level: 1,
        background: 'Space Marine', // Not a valid D&D background
        abilityScores: {
          strength: 16,
          dexterity: 14,
          constitution: 14,
          intelligence: 10,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = validateImport(invalidBackground, 'generic');

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('background'))).toBe(true);
    });

    it('should accept all valid PHB classes', async () => {
      const validClasses = [
        'Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk',
        'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'
      ];

      for (const className of validClasses) {
        const data = {
          name: `Test ${className}`,
          race: 'Human',
          className,
          level: 1,
          background: 'Acolyte',
          abilityScores: {
            strength: 10,
            dexterity: 10,
            constitution: 10,
            intelligence: 10,
            wisdom: 10,
            charisma: 10
          }
        };

        const result = await CharacterImport.importCharacter(data, 'generic');
        expect(result.className).toBe(className);
      }
    });

    it('should accept all valid PHB races', async () => {
      const validRaces = [
        'Human', 'Elf', 'High Elf', 'Dwarf', 'Halfling',
        'Dragonborn', 'Gnome', 'Half-Elf', 'Half-Orc', 'Tiefling'
      ];

      for (const race of validRaces) {
        const data = {
          name: `Test ${race}`,
          race,
          className: 'Fighter',
          level: 1,
          background: 'Soldier',
          abilityScores: {
            strength: 10,
            dexterity: 10,
            constitution: 10,
            intelligence: 10,
            wisdom: 10,
            charisma: 10
          }
        };

        const result = await CharacterImport.importCharacter(data, 'generic');
        expect(result.raceName).toBe(race);
      }
    });

    it('should accept all valid PHB backgrounds', async () => {
      const validBackgrounds = [
        'Acolyte', 'Criminal', 'Folk Hero', 'Noble', 'Sage',
        'Soldier', 'Outlander', 'Entertainer', 'Charlatan', 'Guild Artisan'
      ];

      for (const background of validBackgrounds) {
        const data = {
          name: `Test ${background}`,
          race: 'Human',
          className: 'Fighter',
          level: 1,
          background,
          abilityScores: {
            strength: 10,
            dexterity: 10,
            constitution: 10,
            intelligence: 10,
            wisdom: 10,
            charisma: 10
          }
        };

        const result = await CharacterImport.importCharacter(data, 'generic');
        expect(result.backgroundName).toBe(background);
      }
    });
  });

  describe('Edge cases', () => {
    it('should handle null values gracefully', async () => {
      const nullData = {
        name: 'Null Test',
        race: 'Human',
        className: 'Fighter',
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: 16,
          dexterity: null,
          constitution: 14,
          intelligence: 10,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = await CharacterImport.importCharacter(nullData, 'generic');

      expect(result.abilityScores.dexterity).toBe(10); // Default
    });

    it('should handle string numbers for ability scores', async () => {
      const stringData = {
        name: 'String Scores',
        race: 'Human',
        className: 'Fighter',
        level: 1,
        background: 'Soldier',
        abilityScores: {
          strength: '16',
          dexterity: '14',
          constitution: 14,
          intelligence: 10,
          wisdom: 10,
          charisma: 8
        }
      };

      const result = await CharacterImport.importCharacter(stringData, 'generic');

      expect(result.abilityScores.strength).toBe(16);
      expect(result.abilityScores.dexterity).toBe(14);
    });

    it('should handle multiclass characters from D&D Beyond', async () => {
      const multiclassData = {
        data: {
          name: 'Multiclass Character',
          race: { fullName: 'Half-Elf' },
          classes: [
            { definition: { name: 'Fighter' }, level: 5 },
            { definition: { name: 'Wizard' }, level: 3 }
          ],
          background: { definition: { name: 'Sage' } },
          stats: [
            { id: 1, value: 14 },
            { id: 2, value: 12 },
            { id: 3, value: 14 },
            { id: 4, value: 16 },
            { id: 5, value: 10 },
            { id: 6, value: 14 }
          ]
        }
      };

      const result = await CharacterImport.importCharacter(multiclassData, 'dndbeyond');

      // Should use the first class or total level
      expect(result.level).toBe(8); // Total level
      expect(result.className).toBe('Fighter'); // Primary class
      expect(result.multiclass).toBeDefined();
      expect(result.multiclass?.length).toBe(2);
    });

    it('should handle subraces correctly', async () => {
      const subraceData = {
        data: {
          name: 'Subrace Test',
          race: {
            fullName: 'High Elf',
            baseRaceName: 'Elf'
          },
          classes: [{ definition: { name: 'Wizard' }, level: 1 }],
          background: { definition: { name: 'Sage' } },
          stats: [
            { id: 1, value: 8 },
            { id: 2, value: 14 },
            { id: 3, value: 12 },
            { id: 4, value: 16 },
            { id: 5, value: 12 },
            { id: 6, value: 10 }
          ]
        }
      };

      const result = await CharacterImport.importCharacter(subraceData, 'dndbeyond');

      expect(result.raceName).toBe('High Elf');
    });
  });
});