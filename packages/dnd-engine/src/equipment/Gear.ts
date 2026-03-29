/**
 * Gear category types in D&D 5e
 */
export type GearCategory = 'adventuring' | 'tools' | 'mounts' | 'exotic';

/**
 * Cost in gold pieces
 */
export interface GearCost {
  gold: number;
}

/**
 * Options for creating Gear
 */
export interface GearOptions {
  id: string;
  name: string;
  category: GearCategory;
  weight?: number;
  cost?: GearCost;
  description?: string;
  uses?: number;
}

/**
 * Serialized gear data for persistence
 */
export interface GearData {
  id: string;
  name: string;
  category: GearCategory;
  weight?: number;
  cost?: GearCost;
  description?: string;
  uses?: number;
}

/**
 * Represents D&D 5e equipment/gear with all its properties.
 */
export class Gear {
  readonly id: string;
  readonly name: string;
  readonly category: GearCategory;
  readonly weight?: number;
  readonly cost?: GearCost;
  readonly description?: string;
  readonly uses?: number;

  constructor(options: GearOptions) {
    this.id = options.id;
    this.name = options.name;
    this.category = options.category;
    this.weight = options.weight;
    this.cost = options.cost;
    this.description = options.description;
    this.uses = options.uses;
  }

  /**
   * Returns true if this gear is consumable (has limited uses)
   */
  isConsumable(): boolean {
    return this.uses !== undefined && this.uses > 0;
  }

  /**
   * Returns true if this is a tool
   */
  isTool(): boolean {
    return this.category === 'tools';
  }

  /**
   * Returns true if this is adventuring gear
   */
  isAdventuringGear(): boolean {
    return this.category === 'adventuring';
  }

  /**
   * Returns true if this is a mount
   */
  isMount(): boolean {
    return this.category === 'mounts';
  }

  /**
   * Returns true if this is exotic/magical equipment
   */
  isExotic(): boolean {
    return this.category === 'exotic';
  }

  /**
   * Serialize the gear to a data object
   */
  toData(): GearData {
    const data: GearData = {
      id: this.id,
      name: this.name,
      category: this.category
    };

    if (this.weight !== undefined) {
      data.weight = this.weight;
    }
    if (this.cost !== undefined) {
      data.cost = this.cost;
    }
    if (this.description !== undefined) {
      data.description = this.description;
    }
    if (this.uses !== undefined) {
      data.uses = this.uses;
    }

    return data;
  }

  /**
   * Create Gear from serialized data
   */
  static fromData(data: GearData): Gear {
    return new Gear({
      id: data.id,
      name: data.name,
      category: data.category,
      weight: data.weight,
      cost: data.cost,
      description: data.description,
      uses: data.uses
    });
  }

  // ============================================
  // Static Gear Instances (Common D&D 5e Gear)
  // ============================================

  // Adventuring Gear
  static readonly BACKPACK = new Gear({
    id: 'backpack',
    name: 'Backpack',
    category: 'adventuring',
    weight: 5,
    cost: { gold: 2 }
  });

  static readonly BEDROLL = new Gear({
    id: 'bedroll',
    name: 'Bedroll',
    category: 'adventuring',
    weight: 7,
    cost: { gold: 1 }
  });

  static readonly RATIONS = new Gear({
    id: 'rations',
    name: 'Rations (1 day)',
    category: 'adventuring',
    weight: 2,
    cost: { gold: 0.5 }
  });

  static readonly TORCH = new Gear({
    id: 'torch',
    name: 'Torch',
    category: 'adventuring',
    weight: 1,
    cost: { gold: 0.01 }
  });

  static readonly ROPE = new Gear({
    id: 'rope',
    name: 'Rope (50 feet)',
    category: 'adventuring',
    weight: 10,
    cost: { gold: 1 }
  });

  static readonly WATERSKIN = new Gear({
    id: 'waterskin',
    name: 'Waterskin',
    category: 'adventuring',
    weight: 5,
    cost: { gold: 0.2 }
  });

  static readonly CROWBAR = new Gear({
    id: 'crowbar',
    name: 'Crowbar',
    category: 'adventuring',
    weight: 5,
    cost: { gold: 2 },
    description: 'Grants advantage on Strength checks to pry things open'
  });

  static readonly HAMMER = new Gear({
    id: 'hammer',
    name: 'Hammer',
    category: 'adventuring',
    weight: 3,
    cost: { gold: 2 }
  });

  static readonly PITON = new Gear({
    id: 'piton',
    name: 'Piton',
    category: 'adventuring',
    weight: 0.25,
    cost: { gold: 0.05 }
  });

  static readonly TENT = new Gear({
    id: 'tent',
    name: 'Tent (two-person)',
    category: 'adventuring',
    weight: 20,
    cost: { gold: 2 }
  });

  static readonly TINDERBOX = new Gear({
    id: 'tinderbox',
    name: 'Tinderbox',
    category: 'adventuring',
    weight: 1,
    cost: { gold: 0.5 }
  });

  static readonly HEALERS_KIT = new Gear({
    id: 'healers-kit',
    name: "Healer's Kit",
    category: 'adventuring',
    weight: 3,
    cost: { gold: 5 },
    uses: 10,
    description: 'This kit is a leather pouch containing bandages, salves, and other healing supplies. As an action, you can expend one use to stabilize a creature with 0 hit points.'
  });

  static readonly HOLY_SYMBOL = new Gear({
    id: 'holy-symbol',
    name: 'Holy Symbol',
    category: 'adventuring',
    weight: 1,
    cost: { gold: 5 },
    description: 'A holy symbol is a representation of a god or pantheon. A cleric or paladin can use a holy symbol as a spellcasting focus.'
  });

  static readonly SPELLBOOK = new Gear({
    id: 'spellbook',
    name: 'Spellbook',
    category: 'adventuring',
    weight: 3,
    cost: { gold: 50 },
    description: 'A wizard\'s spellbook contains spells they have learned. It has 100 pages and can hold 100 spell levels (each spell takes up pages equal to its level).'
  });

  static readonly COMPONENT_POUCH = new Gear({
    id: 'component-pouch',
    name: 'Component Pouch',
    category: 'adventuring',
    weight: 2,
    cost: { gold: 25 },
    description: 'A small pouch that can hold material components for spells.'
  });

  static readonly ARCANE_FOCUS = new Gear({
    id: 'arcane-focus',
    name: 'Arcane Focus',
    category: 'adventuring',
    weight: 1,
    cost: { gold: 10 },
    description: 'An arcane focus is a special item designed to channel arcane magic. Sorcerers, warlocks, and wizards can use an arcane focus as a spellcasting focus.'
  });

  static readonly DRUIDIC_FOCUS = new Gear({
    id: 'druidic-focus',
    name: 'Druidic Focus',
    category: 'adventuring',
    weight: 1,
    cost: { gold: 10 },
    description: 'A druidic focus might be a sprig of mistletoe, a totem, or a special wooden staff. Druids can use a druidic focus as a spellcasting focus.'
  });

  static readonly AMULET = new Gear({
    id: 'amulet',
    name: 'Amulet',
    category: 'adventuring',
    weight: 0.1,
    cost: { gold: 5 },
    description: 'A holy symbol worn as an amulet.'
  });

  // Tools
  static readonly THIEVES_TOOLS = new Gear({
    id: 'thieves-tools',
    name: "Thieves' Tools",
    category: 'tools',
    weight: 1,
    cost: { gold: 25 },
    description: 'This set of tools includes a small file, a set of lock picks, a small mirror, a set of narrow-bladed scissors, and a pair of pliers.'
  });

  static readonly DISGUISE_KIT = new Gear({
    id: 'disguise-kit',
    name: 'Disguise Kit',
    category: 'tools',
    weight: 3,
    cost: { gold: 25 },
    description: 'This pouch of cosmetics, hair dye, and small props lets you create disguises.'
  });

  static readonly FORGERY_KIT = new Gear({
    id: 'forgery-kit',
    name: 'Forgery Kit',
    category: 'tools',
    weight: 5,
    cost: { gold: 15 },
    description: 'This small box contains a variety of papers and inks needed to create forgeries.'
  });

  static readonly HERBALISM_KIT = new Gear({
    id: 'herbalism-kit',
    name: 'Herbalism Kit',
    category: 'tools',
    weight: 3,
    cost: { gold: 5 },
    description: 'This kit contains a variety of instruments such as clippers, mortar and pestle, and pouches and vials used by herbalists.'
  });

  static readonly NAVIGATORS_TOOLS = new Gear({
    id: 'navigators-tools',
    name: "Navigator's Tools",
    category: 'tools',
    weight: 2,
    cost: { gold: 25 },
    description: 'This set of instruments is used for navigation at sea.'
  });

  static readonly POISONERS_KIT = new Gear({
    id: 'poisoners-kit',
    name: "Poisoner's Kit",
    category: 'tools',
    weight: 2,
    cost: { gold: 100 },
    description: 'A character can use a poisoner\'s kit to craft poisons.'
  });

  static readonly ALCHEMISTS_SUPPLIES = new Gear({
    id: 'alchemists-supplies',
    name: "Alchemist's Supplies",
    category: 'tools',
    weight: 8,
    cost: { gold: 50 },
    description: 'These special tools include the items needed to pursue a craft or trade.'
  });

  static readonly BREWERS_SUPPLIES = new Gear({
    id: 'brewers-supplies',
    name: "Brewer's Supplies",
    category: 'tools',
    weight: 9,
    cost: { gold: 20 },
    description: 'These special tools include the items needed to pursue brewing.'
  });

  static readonly CALLIGRAPHERS_SUPPLIES = new Gear({
    id: 'calligraphers-supplies',
    name: "Calligrapher's Supplies",
    category: 'tools',
    weight: 5,
    cost: { gold: 10 },
    description: 'These special tools include the items needed to pursue calligraphy.'
  });

  static readonly CARPENTERS_TOOLS = new Gear({
    id: 'carpenters-tools',
    name: "Carpenter's Tools",
    category: 'tools',
    weight: 6,
    cost: { gold: 8 },
    description: 'These special tools include the items needed to pursue carpentry.'
  });

  static readonly COOKS_UTENSILS = new Gear({
    id: 'cooks-utensils',
    name: "Cook's Utensils",
    category: 'tools',
    weight: 8,
    cost: { gold: 1 },
    description: 'These special tools include the items needed to pursue cooking.'
  });

  // Mounts
  static readonly RIDING_HORSE = new Gear({
    id: 'riding-horse',
    name: 'Riding Horse',
    category: 'mounts',
    cost: { gold: 75 },
    description: 'A riding horse trained for travel. Speed: 60 ft.'
  });

  static readonly WARHORSE = new Gear({
    id: 'warhorse',
    name: 'Warhorse',
    category: 'mounts',
    cost: { gold: 400 },
    description: 'A horse trained for combat. Speed: 60 ft., Armor Class 11, Hit Points 19.'
  });

  static readonly PONY = new Gear({
    id: 'pony',
    name: 'Pony',
    category: 'mounts',
    cost: { gold: 30 },
    description: 'A small riding animal. Speed: 40 ft.'
  });

  static readonly CAMEL = new Gear({
    id: 'camel',
    name: 'Camel',
    category: 'mounts',
    cost: { gold: 50 },
    description: 'A desert mount. Speed: 50 ft.'
  });

  static readonly MULE = new Gear({
    id: 'mule',
    name: 'Mule',
    category: 'mounts',
    cost: { gold: 8 },
    description: 'A sturdy pack animal. Speed: 40 ft.'
  });

  static readonly DRAFT_HORSE = new Gear({
    id: 'draft-horse',
    name: 'Draft Horse',
    category: 'mounts',
    cost: { gold: 50 },
    description: 'A horse bred for labor. Speed: 40 ft.'
  });

  // Exotic/Magical Equipment
  static readonly BAG_OF_HOLDING = new Gear({
    id: 'bag-of-holding',
    name: 'Bag of Holding',
    category: 'exotic',
    weight: 15,
    cost: { gold: 4000 },
    description: 'This bag has an interior space considerably larger than its outside dimensions. The bag can hold up to 500 pounds, not exceeding a volume of 64 cubic feet.'
  });

  static readonly IMMOVABLE_ROD = new Gear({
    id: 'immovable-rod',
    name: 'Immovable Rod',
    category: 'exotic',
    weight: 1,
    cost: { gold: 5000 },
    description: 'This flat iron rod has a button on one end. When the button is pushed, the rod does not move, even if pushed or pulled. The rod can support up to 8,000 pounds.'
  });

  static readonly EVERBRIGHT_LANTERN = new Gear({
    id: 'everbright-lantern',
    name: 'Everbright Lantern',
    category: 'exotic',
    weight: 2,
    cost: { gold: 5000 },
    description: 'This lantern never runs out of oil and sheds bright light in a 60-foot radius and dim light for an additional 60 feet.'
  });

  static readonly RING_OF_WARMTH = new Gear({
    id: 'ring-of-warmth',
    name: 'Ring of Warmth',
    category: 'exotic',
    weight: 0.1,
    cost: { gold: 2000 },
    description: 'While wearing this ring, you have resistance to cold damage. You are also comfortable in temperatures as low as -50 degrees Fahrenheit.'
  });

  static readonly HOVERFEATHER = new Gear({
    id: 'hoverfeather',
    name: 'Hoverfeather',
    category: 'exotic',
    weight: 0.5,
    cost: { gold: 100 },
    description: 'When this feather is held, the creature can hover in place.'
  });
}