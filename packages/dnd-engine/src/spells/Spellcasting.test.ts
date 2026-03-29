import { describe, it, expect } from 'vitest';
import { Spellcasting, SpellcastingData, SpellcastingOptions } from './Spellcasting';

describe('Spellcasting', () => {
  describe('Spellcasting Creation', () => {
    it('should create spellcasting for an Intelligence-based caster', () => {
      const spellcasting = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 2,
        abilityModifier: 3
      });

      expect(spellcasting.ability).toBe('intelligence');
      expect(spellcasting.proficiencyBonus).toBe(2);
      expect(spellcasting.abilityModifier).toBe(3);
    });

    it('should create spellcasting for a Wisdom-based caster', () => {
      const spellcasting = new Spellcasting({
        ability: 'wisdom',
        proficiencyBonus: 3,
        abilityModifier: 4
      });

      expect(spellcasting.ability).toBe('wisdom');
    });

    it('should create spellcasting for a Charisma-based caster', () => {
      const spellcasting = new Spellcasting({
        ability: 'charisma',
        proficiencyBonus: 4,
        abilityModifier: 5
      });

      expect(spellcasting.ability).toBe('charisma');
    });
  });

  describe('Spell Attack Modifier', () => {
    it('should calculate spell attack modifier correctly', () => {
      const spellcasting = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 2,
        abilityModifier: 3
      });

      // Spell attack = proficiency bonus + ability modifier = 2 + 3 = 5
      expect(spellcasting.spellAttackModifier).toBe(5);
    });

    it('should update spell attack when proficiency changes', () => {
      const spellcasting = new Spellcasting({
        ability: 'charisma',
        proficiencyBonus: 2,
        abilityModifier: 4
      });

      expect(spellcasting.spellAttackModifier).toBe(6);

      spellcasting.updateProficiency(3);
      expect(spellcasting.spellAttackModifier).toBe(7);
    });

    it('should update spell attack when ability modifier changes', () => {
      const spellcasting = new Spellcasting({
        ability: 'wisdom',
        proficiencyBonus: 3,
        abilityModifier: 2
      });

      expect(spellcasting.spellAttackModifier).toBe(5);

      spellcasting.updateAbilityModifier(4);
      expect(spellcasting.spellAttackModifier).toBe(7);
    });
  });

  describe('Spell Save DC', () => {
    it('should calculate spell save DC correctly', () => {
      const spellcasting = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 2,
        abilityModifier: 3
      });

      // Spell save DC = 8 + proficiency bonus + ability modifier = 8 + 2 + 3 = 13
      expect(spellcasting.spellSaveDC).toBe(13);
    });

    it('should update spell save DC when proficiency changes', () => {
      const spellcasting = new Spellcasting({
        ability: 'charisma',
        proficiencyBonus: 2,
        abilityModifier: 5
      });

      expect(spellcasting.spellSaveDC).toBe(15);

      spellcasting.updateProficiency(4);
      expect(spellcasting.spellSaveDC).toBe(17);
    });

    it('should update spell save DC when ability modifier changes', () => {
      const spellcasting = new Spellcasting({
        ability: 'wisdom',
        proficiencyBonus: 3,
        abilityModifier: 3
      });

      expect(spellcasting.spellSaveDC).toBe(14);

      spellcasting.updateAbilityModifier(5);
      expect(spellcasting.spellSaveDC).toBe(16);
    });
  });

  describe('Class-Specific Spellcasting', () => {
    it('should have correct spellcasting ability for Wizard', () => {
      const wizardSpellcasting = Spellcasting.forClass('wizard', 2, 4);
      expect(wizardSpellcasting.ability).toBe('intelligence');
    });

    it('should have correct spellcasting ability for Cleric', () => {
      const clericSpellcasting = Spellcasting.forClass('cleric', 2, 3);
      expect(clericSpellcasting.ability).toBe('wisdom');
    });

    it('should have correct spellcasting ability for Sorcerer', () => {
      const sorcererSpellcasting = Spellcasting.forClass('sorcerer', 2, 4);
      expect(sorcererSpellcasting.ability).toBe('charisma');
    });

    it('should have correct spellcasting ability for Bard', () => {
      const bardSpellcasting = Spellcasting.forClass('bard', 2, 3);
      expect(bardSpellcasting.ability).toBe('charisma');
    });

    it('should have correct spellcasting ability for Warlock', () => {
      const warlockSpellcasting = Spellcasting.forClass('warlock', 2, 3);
      expect(warlockSpellcasting.ability).toBe('charisma');
    });

    it('should have correct spellcasting ability for Druid', () => {
      const druidSpellcasting = Spellcasting.forClass('druid', 2, 3);
      expect(druidSpellcasting.ability).toBe('wisdom');
    });

    it('should have correct spellcasting ability for Paladin', () => {
      const paladinSpellcasting = Spellcasting.forClass('paladin', 2, 2);
      expect(paladinSpellcasting.ability).toBe('charisma');
    });

    it('should have correct spellcasting ability for Ranger', () => {
      const rangerSpellcasting = Spellcasting.forClass('ranger', 2, 3);
      expect(rangerSpellcasting.ability).toBe('wisdom');
    });

    it('should have correct spellcasting ability for Artificer', () => {
      const artificerSpellcasting = Spellcasting.forClass('artificer', 2, 3);
      expect(artificerSpellcasting.ability).toBe('intelligence');
    });
  });

  describe('Serialization', () => {
    it('should serialize and deserialize spellcasting', () => {
      const original = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 3,
        abilityModifier: 4
      });

      const data = original.toData();
      const restored = Spellcasting.fromData(data);

      expect(restored.ability).toBe('intelligence');
      expect(restored.proficiencyBonus).toBe(3);
      expect(restored.abilityModifier).toBe(4);
      expect(restored.spellAttackModifier).toBe(7);
      expect(restored.spellSaveDC).toBe(15);
    });
  });

  describe('Edge Cases', () => {
    it('should handle minimum proficiency bonus', () => {
      const spellcasting = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 2, // Minimum at level 1
        abilityModifier: -1
      });

      expect(spellcasting.spellAttackModifier).toBe(1);
      expect(spellcasting.spellSaveDC).toBe(9);
    });

    it('should handle maximum proficiency bonus at level 17+', () => {
      const spellcasting = new Spellcasting({
        ability: 'charisma',
        proficiencyBonus: 6, // Maximum at level 17+
        abilityModifier: 5
      });

      expect(spellcasting.spellAttackModifier).toBe(11);
      expect(spellcasting.spellSaveDC).toBe(19);
    });

    it('should handle negative ability modifier', () => {
      const spellcasting = new Spellcasting({
        ability: 'wisdom',
        proficiencyBonus: 2,
        abilityModifier: -2
      });

      expect(spellcasting.spellAttackModifier).toBe(0);
      expect(spellcasting.spellSaveDC).toBe(8);
    });

    it('should handle very high ability modifier', () => {
      const spellcasting = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 6,
        abilityModifier: 7 // Very high INT (24)
      });

      expect(spellcasting.spellAttackModifier).toBe(13);
      expect(spellcasting.spellSaveDC).toBe(21);
    });
  });

  describe('Update Methods', () => {
    it('should create a new Spellcasting with updated proficiency', () => {
      const spellcasting = new Spellcasting({
        ability: 'intelligence',
        proficiencyBonus: 2,
        abilityModifier: 3
      });

      const updated = spellcasting.withProficiency(4);

      expect(updated.proficiencyBonus).toBe(4);
      expect(updated.abilityModifier).toBe(3);
      expect(updated.ability).toBe('intelligence');

      // Original unchanged
      expect(spellcasting.proficiencyBonus).toBe(2);
    });

    it('should create a new Spellcasting with updated ability modifier', () => {
      const spellcasting = new Spellcasting({
        ability: 'wisdom',
        proficiencyBonus: 3,
        abilityModifier: 2
      });

      const updated = spellcasting.withAbilityModifier(5);

      expect(updated.abilityModifier).toBe(5);
      expect(updated.proficiencyBonus).toBe(3);
      expect(updated.ability).toBe('wisdom');

      // Original unchanged
      expect(spellcasting.abilityModifier).toBe(2);
    });
  });

  describe('Static Helper Methods', () => {
    it('should get spellcasting ability for a class', () => {
      expect(Spellcasting.getSpellcastingAbility('wizard')).toBe('intelligence');
      expect(Spellcasting.getSpellcastingAbility('cleric')).toBe('wisdom');
      expect(Spellcasting.getSpellcastingAbility('sorcerer')).toBe('charisma');
      expect(Spellcasting.getSpellcastingAbility('bard')).toBe('charisma');
      expect(Spellcasting.getSpellcastingAbility('warlock')).toBe('charisma');
      expect(Spellcasting.getSpellcastingAbility('druid')).toBe('wisdom');
      expect(Spellcasting.getSpellcastingAbility('paladin')).toBe('charisma');
      expect(Spellcasting.getSpellcastingAbility('ranger')).toBe('wisdom');
      expect(Spellcasting.getSpellcastingAbility('artificer')).toBe('intelligence');
    });

    it('should return undefined for non-caster classes', () => {
      expect(Spellcasting.getSpellcastingAbility('fighter')).toBeUndefined();
      expect(Spellcasting.getSpellcastingAbility('barbarian')).toBeUndefined();
      expect(Spellcasting.getSpellcastingAbility('monk')).toBeUndefined();
      expect(Spellcasting.getSpellcastingAbility('rogue')).toBeUndefined();
    });

    it('should check if a class is a spellcaster', () => {
      expect(Spellcasting.isSpellcaster('wizard')).toBe(true);
      expect(Spellcasting.isSpellcaster('cleric')).toBe(true);
      expect(Spellcasting.isSpellcaster('fighter')).toBe(false);
      expect(Spellcasting.isSpellcaster('barbarian')).toBe(false);
    });
  });
});