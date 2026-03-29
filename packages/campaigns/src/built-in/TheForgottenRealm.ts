/**
 * TheForgottenRealm - A built-in campaign for D&D
 *
 * A classic fantasy adventure set in a mysterious realm
 * filled with ancient ruins, magical creatures, and hidden dangers.
 */

import type { Campaign, CampaignNPC, CampaignLocation, QuestLine, Faction, WorldTemplate } from './Campaign';

/**
 * The Forgotten Realm world template
 */
export const forgottenRealmWorld: WorldTemplate = {
  id: 'world_forgotten_realm',
  name: 'The Forgotten Realm',
  description: 'An ancient land shrouded in mystery, where forgotten civilizations left behind powerful artifacts and dangerous secrets.',
  theme: 'fantasy',
  tone: 'mysterious',
  regions: [
    {
      id: 'region_elderwood',
      name: 'Elderwood Forest',
      type: 'wilderness',
      description: 'A vast ancient forest filled with mystical creatures and hidden groves.',
      dangerLevel: 5,
    },
    {
      id: 'region_shadowmere',
      name: 'Shadowmere Marsh',
      type: 'wilderness',
      description: 'A treacherous swamp where the boundaries between worlds grow thin.',
      dangerLevel: 8,
    },
    {
      id: 'region_crystalmount',
      name: 'Crystal Mountains',
      type: 'wilderness',
      description: 'Towering peaks where dwarven kingdoms once flourished.',
      dangerLevel: 10,
    },
  ],
  keyLocations: [
    {
      id: 'loc_shadowfen',
      name: 'Shadowfen Village',
      type: 'town',
      description: 'A small frontier town on the edge of the Shadowmere Marsh.',
      dangerLevel: 2,
      npcs: ['npc_mayor_thorne', 'npc_elder_mira'],
      quests: ['quest_shadowfen_trouble'],
    },
    {
      id: 'loc_ruined_temple',
      name: 'Ruined Temple of the Forgotten',
      type: 'dungeon',
      description: 'An ancient temple that holds secrets to the realm\'s past.',
      dangerLevel: 6,
      npcs: ['npc_temple_guardian'],
      quests: ['quest_temple_secrets'],
    },
    {
      id: 'loc_crystal_keep',
      name: 'Crystal Keep',
      type: 'dungeon',
      description: 'A legendary dwarven fortress now occupied by dark forces.',
      dangerLevel: 12,
      quests: ['quest_reclaim_keep'],
    },
  ],
  lore: 'The Forgotten Realm was once a prosperous kingdom until a great cataclysm shattered its civilization. Now, centuries later, brave adventurers explore the ruins seeking answers and treasure.',
  factions: [
    {
      id: 'faction_ancient_order',
      name: 'Ancient Order of Keepers',
      description: 'Secretive guardians who preserve knowledge of the old kingdom.',
      goals: ['Protect ancient artifacts', 'Maintain balance between realms'],
      keyNPCs: ['npc_elder_mira'],
    },
    {
      id: 'faction_shadow_cabal',
      name: 'Shadow Cabal',
      description: 'A dark organization seeking to harness the realm\'s hidden powers.',
      goals: ['Acquire forbidden artifacts', 'Open gates to other realms'],
    },
  ],
  customRules: [
    'Characters start at level 3',
    'Homebrew backgrounds are allowed',
    'Milestone leveling is used',
  ],
};

/**
 * Main quest for The Forgotten Realm
 */
export const forgottenRealmMainQuest: QuestLine = {
  id: 'quest_main_forgotten',
  name: 'Echoes of the Forgotten',
  type: 'main',
  status: 'available',
  description: 'Uncover the truth behind the cataclysm that destroyed the ancient kingdom and prevent it from happening again.',
  objectives: [
    {
      id: 'obj_discover_truth',
      description: 'Discover what caused the great cataclysm',
      completed: false,
    },
    {
      id: 'obj_find_artifacts',
      description: 'Find the three artifacts of power',
      completed: false,
    },
    {
      id: 'obj_defeat_darkness',
      description: 'Defeat the rising darkness at Crystal Keep',
      completed: false,
    },
  ],
  rewards: {
    xp: 50000,
    gold: 10000,
    items: ['Crown of the Forgotten King', 'Amulet of Realm Walking'],
  },
  difficulty: 'deadly',
  requiredLevel: 15,
  estimatedTime: 40,
};

/**
 * Side quests for The Forgotten Realm
 */
export const forgottenRealmSideQuests: QuestLine[] = [
  {
    id: 'quest_shadowfen_trouble',
    name: 'Trouble in Shadowfen',
    type: 'side',
    status: 'available',
    description: 'The village of Shadowfen is plagued by strange occurrences. Investigate and help the villagers.',
    objectives: [
      {
        id: 'obj_investigate_disappearances',
        description: 'Investigate the missing villagers',
        completed: false,
      },
      {
        id: 'obj_clear_marsh_path',
        description: 'Clear the path through the marsh',
        completed: false,
      },
      {
        id: 'obj_report_mayor',
        description: 'Report your findings to Mayor Thorne',
        completed: false,
    }],
    rewards: {
      xp: 500,
      gold: 100,
      reputation: { faction: 'faction_ancient_order', change: 5 },
    },
    difficulty: 'easy',
    requiredLevel: 3,
    location: 'loc_shadowfen',
    questGiver: 'npc_mayor_thorne',
    estimatedTime: 3,
  },
  {
    id: 'quest_temple_secrets',
    name: 'Secrets of the Ruined Temple',
    type: 'side',
    status: 'available',
    description: 'Explore the ancient temple and uncover its forgotten secrets.',
    objectives: [
      {
        id: 'obj_enter_temple',
        description: 'Find the entrance to the temple',
        completed: false,
      },
      {
        id: 'obj_solve_puzzles',
        description: 'Solve the temple puzzles',
        completed: false,
        hints: ['Look for patterns in the constellations', 'The elements hold the key'],
      },
      {
        id: 'obj_defeat_guardian',
        description: 'Defeat the temple guardian',
        completed: false,
      },
    ],
    rewards: {
      xp: 1500,
      gold: 500,
      items: ['Temple Key', 'Ancient Scroll of Knowledge'],
    },
    difficulty: 'medium',
    requiredLevel: 5,
    location: 'loc_ruined_temple',
    estimatedTime: 6,
  },
  {
    id: 'quest_reclaim_keep',
    name: 'Reclaim Crystal Keep',
    type: 'side',
    status: 'available',
    description: 'The dwarven fortress has fallen to dark forces. Liberate it to gain powerful allies.',
    objectives: [
      {
        id: 'obj_gather_intel',
        description: 'Gather intelligence on the enemy forces',
        completed: false,
      },
      {
        id: 'obj_find_entrance',
        description: 'Find a secret entrance to the keep',
        completed: false,
      },
      {
        id: 'obj_defeat_commander',
        description: 'Defeat the enemy commander',
        completed: false,
        optional: true,
      },
      {
        id: 'obj_secure_throne',
        description: 'Secure the throne room',
        completed: false,
      },
    ],
    rewards: {
      xp: 5000,
      gold: 2000,
      items: ['Dwarven King\'s Hammer', 'Crystal Shield'],
      reputation: { faction: 'faction_ancient_order', change: 20 },
    },
    difficulty: 'hard',
    requiredLevel: 10,
    location: 'loc_crystal_keep',
    estimatedTime: 12,
  },
];

/**
 * NPCs for The Forgotten Realm
 */
export const forgottenRealmNPCs: CampaignNPC[] = [
  {
    id: 'npc_mayor_thorne',
    name: 'Mayor Marcus Thorne',
    race: 'Human',
    role: 'Mayor',
    importance: 'supporting',
    description: 'A weathered middle-aged man with kind eyes and a worried expression. He carries the weight of his village\'s safety on his shoulders.',
    personality: 'Cautious but determined. He genuinely cares for his people but struggles with the responsibility.',
    motivations: ['Protect Shadowfen', 'Find missing villagers', 'Maintain order'],
    location: 'loc_shadowfen',
    quests: ['quest_shadowfen_trouble'],
    backstory: 'Former adventurer who settled down after losing his party. Now leads Shadowfen with hard-won wisdom.',
  },
  {
    id: 'npc_elder_mira',
    name: 'Elder Mira',
    race: 'Elf',
    role: 'Sage',
    importance: 'major',
    description: 'An ancient elven woman with silver hair and eyes that seem to see more than they should. She is the last of the Ancient Order in the region.',
    personality: 'Wise and enigmatic. She speaks in riddles but always guides toward truth.',
    motivations: ['Preserve ancient knowledge', 'Guide worthy adventurers', 'Prevent the return of darkness'],
    location: 'loc_shadowfen',
    faction: 'faction_ancient_order',
    backstory: 'Over 500 years old, Mira remembers fragments of the old kingdom. She guards its secrets while searching for those who can restore balance.',
  },
  {
    id: 'npc_temple_guardian',
    name: 'Temple Guardian',
    race: 'Construct',
    role: 'Guardian',
    importance: 'minor',
    description: 'A massive stone construct animated by ancient magic. It speaks in forgotten tongues.',
    personality: 'Unwavering and duty-bound. Follows ancient protocols without question.',
    motivations: ['Protect the temple', 'Test worthy seekers'],
    location: 'loc_ruined_temple',
    backstory: 'Created by the ancient civilization to guard their most sacred secrets.',
  },
  {
    id: 'npc_dark_commander',
    name: 'Commander Vexis',
    race: 'Half-elf',
    role: 'Warlord',
    importance: 'supporting',
    description: 'A tall figure in dark armor, face hidden behind an obsidian mask. Commands the forces occupying Crystal Keep.',
    personality: 'Ruthless and calculating. Shows no mercy to enemies.',
    motivations: ['Conquer the realm', 'Find ancient weapons', 'Serve the Shadow Cabal'],
    location: 'loc_crystal_keep',
    faction: 'faction_shadow_cabal',
    backstory: 'Once a noble knight, corrupted by dark promises of power.',
  },
];

/**
 * Locations for The Forgotten Realm
 */
export const forgottenRealmLocations: CampaignLocation[] = [
  {
    id: 'loc_shadowfen',
    name: 'Shadowfen Village',
    type: 'town',
    description: 'A humble frontier settlement of wooden buildings on stilts, surrounded by misty marshland. Population: ~200.',
    region: 'region_shadowmere',
    pointsOfInterest: ['The Rusty Sword Inn', 'Thorne\'s House', 'Village Shrine', 'Elder Mira\'s Tower'],
    npcs: ['npc_mayor_thorne', 'npc_elder_mira'],
    quests: ['quest_shadowfen_trouble'],
    connections: ['loc_ruined_temple'],
    dangerLevel: 2,
  },
  {
    id: 'loc_ruined_temple',
    name: 'Ruined Temple of the Forgotten',
    type: 'dungeon',
    description: 'Crumbling stone walls covered in strange symbols. The temple extends deep underground, with chambers that defy its apparent size.',
    region: 'region_elderwood',
    pointsOfInterest: ['Entry Hall', 'Chamber of Trials', 'Sanctuary of Light', 'Vault of Secrets'],
    npcs: ['npc_temple_guardian'],
    quests: ['quest_temple_secrets'],
    connections: ['loc_shadowfen'],
    dangerLevel: 6,
  },
  {
    id: 'loc_crystal_keep',
    name: 'Crystal Keep',
    type: 'dungeon',
    description: 'A magnificent fortress carved into the mountain, its walls still gleaming with embedded crystals. Now dark forces lurk within.',
    region: 'region_crystalmount',
    pointsOfInterest: ['Gate House', 'Great Hall', 'Dwarven Forge', 'Throne Room', 'Crystal Vaults'],
    npcs: ['npc_dark_commander'],
    quests: ['quest_reclaim_keep'],
    connections: [],
    dangerLevel: 12,
  },
  {
    id: 'loc_elderwood_grove',
    name: 'Elderwood Grove',
    type: 'landmark',
    description: 'A sacred clearing in the Elderwood where ancient magic still lingers. Druids once communed with nature spirits here.',
    region: 'region_elderwood',
    pointsOfInterest: ['Heart Tree', 'Circle of Stones', 'Spirit Pool'],
    quests: [],
    connections: ['loc_ruined_temple'],
    dangerLevel: 4,
  },
];

/**
 * Complete TheForgottenRealm campaign
 */
export const TheForgottenRealm: Campaign = {
  id: 'the_forgotten_realm',
  name: 'The Forgotten Realm',
  description: 'Explore a mysterious realm where an ancient civilization left behind powerful artifacts and dangerous secrets. Uncover the truth behind the great cataclysm and prevent history from repeating itself.',
  tone: 'mysterious',
  theme: 'fantasy',
  status: 'active',
  world: forgottenRealmWorld,
  mainQuest: forgottenRealmMainQuest,
  sideQuests: forgottenRealmSideQuests,
  npcs: forgottenRealmNPCs,
  locations: forgottenRealmLocations,
  startingLocation: 'loc_shadowfen',
  minLevel: 3,
  maxLevel: 20,
  estimatedPlayTime: 60,
  metadata: {
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    author: 'MUDnD Team',
    version: '1.0.0',
    tags: ['fantasy', 'adventure', 'mystery', 'dungeons'],
  },
};

export default TheForgottenRealm;