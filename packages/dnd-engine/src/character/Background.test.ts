import { describe, it, expect } from 'vitest';
import { Background } from './Background';

describe('Background', () => {
  it('should create a background with skill proficiencies', () => {
    const soldier = new Background({
      name: 'Soldier',
      skillProficiencies: ['Athletics', 'Intimidation'],
      feature: 'Military Rank'
    });
    expect(soldier.name).toBe('Soldier');
    expect(soldier.skillProficiencies).toContain('Athletics');
    expect(soldier.skillProficiencies).toContain('Intimidation');
  });

  it('should include feature and equipment', () => {
    const criminal = new Background({
      name: 'Criminal',
      skillProficiencies: ['Deception', 'Stealth'],
      feature: 'Criminal Contact',
      equipment: ['Crowbar', 'Dark clothes'],
      suggestedCharacteristics: ['I have a trusted contact']
    });
    expect(criminal.feature).toBe('Criminal Contact');
    expect(criminal.equipment).toContain('Crowbar');
  });

  it('should provide standard backgrounds', () => {
    expect(Background.ACOLYTE.skillProficiencies).toContain('Insight');
    expect(Background.CRIMINAL.skillProficiencies).toContain('Stealth');
    expect(Background.SAGE.skillProficiencies).toContain('Arcana');
  });
});