import { describe, it, expect } from 'vitest';
import { Race, RaceTrait } from './Race';

describe('Race', () => {
  it('should create a race with ability bonuses', () => {
    const elf = new Race({
      name: 'Elf',
      abilityBonuses: { dexterity: 2 },
      size: 'medium',
      speed: 30,
      traits: []
    });
    expect(elf.name).toBe('Elf');
    expect(elf.abilityBonuses.dexterity).toBe(2);
    expect(elf.speed).toBe(30);
  });

  it('should include racial traits', () => {
    const dwarf = new Race({
      name: 'Dwarf',
      abilityBonuses: { constitution: 2 },
      size: 'medium',
      speed: 25,
      traits: [
        { name: 'Darkvision', description: 'See in dim light' },
        { name: 'Dwarven Resilience', description: 'Advantage on poison saves' }
      ]
    });

    expect(dwarf.traits).toHaveLength(2);
    expect(dwarf.traits[0].name).toBe('Darkvision');
  });

  it('should provide skill proficiencies', () => {
    const elf = new Race({
      name: 'Elf',
      abilityBonuses: { dexterity: 2 },
      size: 'medium',
      speed: 30,
      traits: [{ name: 'Keen Senses', description: 'Proficiency in Perception' }],
      skillProficiencies: ['Perception']
    });

    expect(elf.skillProficiencies).toContain('Perception');
  });

  it('should provide weapon proficiencies', () => {
    const elf = new Race({
      name: 'Elf',
      abilityBonuses: { dexterity: 2 },
      size: 'medium',
      speed: 30,
      traits: [],
      weaponProficiencies: ['Longsword', 'Shortsword', 'Shortbow', 'Longbow']
    });

    expect(elf.weaponProficiencies).toContain('Longsword');
  });

  it('should support subraces', () => {
    const highElf = new Race({
      name: 'High Elf',
      parentRace: 'Elf',
      abilityBonuses: { dexterity: 2, intelligence: 1 },
      size: 'medium',
      speed: 30,
      traits: [{ name: 'Elf Weapon Training', description: '' }]
    });

    expect(highElf.parentRace).toBe('Elf');
    expect(highElf.abilityBonuses.intelligence).toBe(1);
  });
});