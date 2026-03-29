import { describe, it, expect } from 'vitest';
import { Proficiency, ProficiencyType } from './Proficiency';

describe('Proficiency', () => {
  it('should create a proficiency with type and name', () => {
    const prof = new Proficiency('skill', 'Athletics');
    expect(prof.type).toBe('skill');
    expect(prof.name).toBe('Athletics');
  });

  it('should support expertise (double proficiency)', () => {
    const prof = new Proficiency('skill', 'Thieves Tools', { expertise: true });
    expect(prof.expertise).toBe(true);
    expect(prof.bonusMultiplier).toBe(2);
  });

  it('should calculate proficiency bonus based on level', () => {
    expect(Proficiency.proficiencyBonus(1)).toBe(2);
    expect(Proficiency.proficiencyBonus(4)).toBe(2);
    expect(Proficiency.proficiencyBonus(5)).toBe(3);
    expect(Proficiency.proficiencyBonus(9)).toBe(4);
    expect(Proficiency.proficiencyBonus(13)).toBe(5);
    expect(Proficiency.proficiencyBonus(17)).toBe(6);
  });
});

describe('ProficiencyList', () => {
  it('should manage proficiencies', () => {
    const list = new Proficiency.List();
    list.add('skill', 'Athletics');
    list.add('skill', 'Stealth');

    expect(list.has('skill', 'Athletics')).toBe(true);
    expect(list.has('skill', 'Stealth')).toBe(true);
    expect(list.has('skill', 'Perception')).toBe(false);
  });

  it('should support expertise', () => {
    const list = new Proficiency.List();
    list.add('skill', 'Thieves Tools', { expertise: true });

    const prof = list.get('skill', 'Thieves Tools');
    expect(prof?.expertise).toBe(true);
  });

  it('should remove proficiencies', () => {
    const list = new Proficiency.List();
    list.add('skill', 'Athletics');
    list.remove('skill', 'Athletics');

    expect(list.has('skill', 'Athletics')).toBe(false);
  });

  it('should get all proficiencies of a type', () => {
    const list = new Proficiency.List();
    list.add('skill', 'Athletics');
    list.add('skill', 'Stealth');
    list.add('weapon', 'Longsword');

    const skills = list.getByType('skill');
    expect(skills).toHaveLength(2);
    expect(skills.map(s => s.name)).toContain('Athletics');
  });
});