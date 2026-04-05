/**
 * GameOrchestrator - Main game coordinator
 *
 * Wires together all game systems:
 * - CoreEngine for game state and commands
 * - AIService for narration and content generation
 * - CampaignLoader for campaign data
 * - CharacterStorage for persistence
 */

import { Game, World, Room, Player } from '@mudnd/core-engine';
import { AIService } from '@mudnd/ai-service';
import { Character } from '@mudnd/dnd-engine';
import type { Campaign, CampaignLocation } from '@mudnd/campaigns';
import {
  createCampaignState,
  TheForgottenRealm
} from '@mudnd/campaigns';
import type { CommandResult, Item, NPC, Direction } from '@mudnd/shared';
import { GameStateStorage, SavedGame } from './storage/GameStateStorage';
import { CharacterCreator, CharacterCreationState } from './character/CharacterCreator';
import * as readline from 'readline';

export type GamePhase =
  | 'welcome'
  | 'character-creation'
  | 'character-load'
  | 'campaign-select'
  | 'playing'
  | 'paused'
  | 'quit';

export interface GameOptions {
  aiService?: AIService;
  campaign?: Campaign;
  headless?: boolean;
  saveDir?: string;
}

export interface GameSession {
  game: Game;
  player: Player;
  character: Character;
  campaign: Campaign;
  campaignState: ReturnType<typeof createCampaignState>;
}

/**
 * GameOrchestrator - Main entry point for the MUD game
 *
 * Manages the complete game flow from character creation to gameplay.
 */
export class GameOrchestrator {
  private phase: GamePhase = 'welcome';
  private session: GameSession | null = null;
  private aiService: AIService | null;
  private campaign: Campaign;
  private storage: GameStateStorage;
  private characterCreator: CharacterCreator;
  private rl: readline.Interface | null = null;
  private headless: boolean;
  private saveCallback: ((message: string) => void) | null = null;

  constructor(options: GameOptions = {}) {
    this.aiService = options.aiService ?? null;
    this.campaign = options.campaign ?? TheForgottenRealm;
    this.storage = new GameStateStorage(options.saveDir);
    this.characterCreator = new CharacterCreator();
    this.headless = options.headless ?? false;
  }

  /**
   * Start the game
   */
  async start(): Promise<void> {
    if (this.headless) {
      // Headless mode - must call initializeWithCharacter first
      return;
    }

    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    await this.runWelcome();
  }

  /**
   * Initialize the game with an existing character (for headless mode)
   */
  async initializeWithCharacter(
    playerName: string,
    character: Character,
    campaignId?: string
  ): Promise<GameSession> {
    const campaign = campaignId ? TheForgottenRealm : this.campaign;
    const startingLocation = campaign.startingLocation ?? 'westhaven-town-square';

    // Create player
    const player = new Player({
      id: `player-${Date.now()}`,
      name: playerName,
      currentRoomId: startingLocation,
      inventoryCapacity: 100
    });

    // Create world from campaign
    const world = this.createWorldFromCampaign(campaign);

    // Create game
    const game = new Game(world, player);

    // Create campaign state
    const campaignState = createCampaignState(campaign.id);

    // Create session
    this.session = {
      game,
      player,
      character,
      campaign,
      campaignState
    };

    this.phase = 'playing';

    return this.session;
  }

  /**
   * Process a command in the current game
   */
  async processCommand(input: string): Promise<CommandResult> {
    if (!this.session) {
      return {
        success: false,
        message: 'No active game session. Use start() first.',
        stateChanges: []
      };
    }

    const result = this.session.game.processCommand(input);

    // Auto-save after successful commands
    if (result.success && this.session) {
      await this.saveGame();
    }

    return result;
  }

  /**
   * Get AI-narrated room description
   */
  async getNarration(context: {
    type: 'room' | 'action' | 'combat' | 'dialogue';
    target?: string;
    action?: string;
  }): Promise<string> {
    if (!this.aiService || !this.session) {
      return '';
    }

    const { player, campaign } = this.session;
    const room = this.session.game.world.getRoom(player.currentRoomId ?? '');

    if (!room) {
      return '';
    }

    try {
      if (context.type === 'room') {
        return await this.aiService.generateRoom({
          name: room.name,
          type: room.indoors ? 'house' : 'forest',
          atmosphere: 'mysterious',
          features: room.items.map(i => i.name),
          npcs: room.npcs.map(n => n.name)
        });
      }

      if (context.type === 'action' && context.action) {
        // Use DMNarrator for action narration
        return await this.aiService.narrateSkillCheck({
          skill: 'ability',
          ability: 'strength',
          character: this.session.character.name,
          roll: 15,
          dc: 10,
          success: true,
          context: context.action
        });
      }
    } catch (error) {
      // AI unavailable, return empty
      // eslint-disable-next-line no-console
      console.error('AI narration failed:', error);
    }

    return '';
  }

  /**
   * Get current game phase
   */
  getPhase(): GamePhase {
    return this.phase;
  }

  /**
   * Get current session
   */
  getSession(): GameSession | null {
    return this.session;
  }

  /**
   * Check if AI is available
   */
  async isAIAvailable(): Promise<boolean> {
    if (!this.aiService) {
      return false;
    }
    try {
      return await this.aiService.isAvailable();
    } catch {
      return false;
    }
  }

  /**
   * Set callback for save notifications
   */
  onSave(callback: (message: string) => void): void {
    this.saveCallback = callback;
  }

  // ========================================
  // Private Methods - Game Flow
  // ========================================

  private async runWelcome(): Promise<void> {
    console.log('');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║          M U D N D  -  AI-Powered D&D MUD                  ║');
    console.log('║                                                            ║');
    console.log('║              An ancient evil stirs...                      ║');
    console.log('║          The Forgotten Realm awaits heroes.               ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log('');

    // Note: AI availability is checked in main.ts and passed via options
    if (this.aiService) {
      console.log('✓ AI Narration: Available');
    } else {
      console.log('○ AI Narration: Unavailable (game will use static descriptions)');
    }
    console.log('');

    // Check for saved games
    let savedGames: Array<{ id: string; characterName: string; campaignName: string; lastPlayed: string; level: number }> = [];
    try {
      savedGames = await this.storage.listSavedGames();
    } catch {
      // Ignore storage errors
    }

    if (savedGames.length > 0) {
      console.log('Saved games found:');
      savedGames.forEach((save, i) => {
        console.log(`  ${i + 1}. ${save.characterName} (Lvl ${save.level}) - ${save.campaignName} (${save.lastPlayed})`);
      });
      console.log('  N. New Game');
      console.log('  D. Delete a saved game');
      console.log('');

      const choice = await this.prompt('Load saved game (1-' + savedGames.length + '), N for new, D to delete: ');

      if (choice.toLowerCase() === 'd') {
        await this.deleteSavedGame(savedGames);
        // Restart welcome screen
        await this.runWelcome();
        return;
      }

      if (choice.toLowerCase() !== 'n') {
        const index = parseInt(choice) - 1;
        if (index >= 0 && index < savedGames.length) {
          await this.loadGame(savedGames[index].id);
          return;
        }
      }
    }

    // Start new game
    await this.runCharacterCreation();
  }

  private async deleteSavedGame(savedGames: Array<{ id: string; characterName: string; campaignName: string; lastPlayed: string; level: number }>): Promise<void> {
    console.log('');
    console.log('Which saved game would you like to delete?');
    savedGames.forEach((save, i) => {
      console.log(`  ${i + 1}. ${save.characterName} (Lvl ${save.level}) - ${save.campaignName}`);
    });
    console.log('  C. Cancel');
    console.log('');

    const choice = await this.prompt('Delete which saved game? (1-' + savedGames.length + ' or C): ');

    if (choice.toLowerCase() === 'c') {
      return;
    }

    const index = parseInt(choice) - 1;
    if (index >= 0 && index < savedGames.length) {
      const save = savedGames[index];
      console.log('');
      console.log(`Are you sure you want to delete "${save.characterName}"?`);
      const confirm = await this.prompt('This cannot be undone. (y/N): ');

      if (confirm.toLowerCase() === 'y') {
        await this.storage.delete(save.id);
        console.log(`Deleted ${save.characterName}.`);
      }
    }
  }

  private async runCharacterCreation(): Promise<void> {
    this.phase = 'character-creation';
    console.log('');
    console.log('════════════════════════════════════════════════════════════');
    console.log('                    CHARACTER CREATION                       ');
    console.log('════════════════════════════════════════════════════════════');
    console.log('');

    // Get character name
    console.log('Enter your character\'s name, or press Enter for a random name:');
    let name = await this.prompt('Name: ');
    if (!name.trim()) {
      // Generate random name after race selection
      this.characterCreator.setName(''); // Placeholder
    } else {
      this.characterCreator.setName(name.trim());
    }

    // Get race
    console.log('');
    console.log('Choose your race:');
    const races = CharacterCreator.getAvailableRaces();
    races.forEach((race, i) => {
      console.log(`  ${i + 1}. ${race}`);
    });
    const raceChoice = await this.prompt('Select race (1-' + races.length + '): ');
    const raceIndex = parseInt(raceChoice) - 1;
    if (raceIndex >= 0 && raceIndex < races.length) {
      this.characterCreator.setRace(races[raceIndex]);
    } else {
      console.log('Invalid choice. Using Human.');
      this.characterCreator.setRace('Human');
    }

    // Generate random name if not provided
    if (!this.characterCreator.getState().name) {
      const randomName = this.characterCreator.generateName();
      console.log(`Your name is: ${randomName}`);
    }

    // Get class
    console.log('');
    console.log('Choose your class:');
    const classes = CharacterCreator.getAvailableClasses();
    classes.forEach((cls, i) => {
      console.log(`  ${i + 1}. ${cls}`);
    });
    const classChoice = await this.prompt('Select class (1-' + classes.length + '): ');
    const classIndex = parseInt(classChoice) - 1;
    if (classIndex >= 0 && classIndex < classes.length) {
      this.characterCreator.setClass(classes[classIndex]);
    } else {
      console.log('Invalid choice. Using Fighter.');
      this.characterCreator.setClass('Fighter');
    }

    // Get background
    console.log('');
    console.log('Choose your background:');
    const backgrounds = CharacterCreator.getAvailableBackgrounds();
    backgrounds.forEach((bg, i) => {
      console.log(`  ${i + 1}. ${bg}`);
    });
    const bgChoice = await this.prompt('Select background (1-' + backgrounds.length + '): ');
    const bgIndex = parseInt(bgChoice) - 1;
    if (bgIndex >= 0 && bgIndex < backgrounds.length) {
      this.characterCreator.setBackground(backgrounds[bgIndex]);
    } else {
      console.log('Invalid choice. Using Soldier.');
      this.characterCreator.setBackground('Soldier');
    }

    // Roll/assign ability scores with re-roll option
    console.log('');
    console.log('Ability Scores:');
    console.log('  1. Standard Array (15, 14, 13, 12, 10, 8)');
    console.log('  2. Roll for scores');

    let abilityChoice = await this.prompt('Choose ability score method (1-2): ');

    if (abilityChoice === '2') {
      let satisfied = false;
      while (!satisfied) {
        console.log('');
        console.log('Rolling for ability scores...');
        const rolled = this.characterCreator.rollAbilityScores();
        console.log(`  Rolled: ${rolled.join(', ')}`);
        this.characterCreator.setAbilityScores(rolled);

        const reroll = await this.prompt('Re-roll? (y/N): ');
        if (reroll.toLowerCase() !== 'y') {
          satisfied = true;
        }
      }
    } else {
      console.log('Using standard array.');
      this.characterCreator.setAbilityScores(CharacterCreator.getStandardArray());
    }

    // Finalize character
    const character = this.characterCreator.build();

    if (!character) {
      console.log('Error creating character. Using defaults.');
      this.characterCreator.setName('Adventurer');
      this.characterCreator.setRace('Human');
      this.characterCreator.setClass('Fighter');
      this.characterCreator.setBackground('Soldier');
      this.characterCreator.setAbilityScores([15, 14, 13, 12, 10, 8]);
    }

    console.log('');
    console.log('════════════════════════════════════════════════════════════');
    console.log('                   CHARACTER SUMMARY                         ');
    console.log('════════════════════════════════════════════════════════════');
    this.displayCharacterSummary();

    const confirm = await this.prompt('Create this character? (Y/n): ');
    if (confirm.toLowerCase() === 'n') {
      // Restart character creation
      this.characterCreator.reset();
      await this.runCharacterCreation();
      return;
    }

    // Create session with character
    await this.startGameSession(this.characterCreator.build()!);
  }

  private displayCharacterSummary(): void {
    const state = this.characterCreator.getState();
    if (!state.name || !state.race || !state.characterClass || !state.background) {
      return;
    }

    console.log(`  Name: ${state.name}`);
    console.log(`  Race: ${state.race}`);
    console.log(`  Class: ${state.characterClass}`);
    console.log(`  Background: ${state.background}`);
    if (state.abilityScores) {
      const abilities = ['Str', 'Dex', 'Con', 'Int', 'Wis', 'Cha'];
      console.log('  Ability Scores:');
      state.abilityScores.forEach((score, i) => {
        const mod = Math.floor((score - 10) / 2);
        const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
        console.log(`    ${abilities[i]}: ${score} (${modStr})`);
      });
    }
  }

  private async startGameSession(character: Character): Promise<void> {
    const startingLocation = this.campaign.startingLocation ?? 'westhaven-town-square';

    // Create player
    const player = new Player({
      id: `player-${Date.now()}`,
      name: character.name,
      currentRoomId: startingLocation,
      inventoryCapacity: 100
    });

    // Create world from campaign
    const world = this.createWorldFromCampaign(this.campaign);

    // Create game
    const game = new Game(world, player);

    // Create campaign state
    const campaignState = createCampaignState(this.campaign.id);

    // Create session
    this.session = {
      game,
      player,
      character,
      campaign: this.campaign,
      campaignState
    };

    this.phase = 'playing';

    // Save initial game state
    await this.saveGame();

    // Start game loop
    await this.runGameLoop();
  }

  private createWorldFromCampaign(campaign: Campaign): World {
    const world = new World(campaign.id, campaign.name);

    // Add rooms from campaign locations
    const locations = Array.from(campaign.locations.values()) as CampaignLocation[];

    for (const location of locations) {
      for (const roomId of location.rooms) {
        const room = this.createRoomFromLocation(roomId, location);
        if (room) {
          world.addRoom(room);
        }
      }
    }

    // Connect rooms based on world template
    if (campaign.worldTemplate) {
      for (const region of campaign.worldTemplate.regions) {
        // Connect locations within regions
        this.connectRegionRooms(world, region.locations);
      }
    }

    return world;
  }

  private createRoomFromLocation(roomId: string, location: CampaignLocation): Room | null {
    // Map room IDs to descriptions based on location
    const roomDescriptions: Record<string, { name: string; description: string }> = {
      // Westhaven Town
      'westhaven-town-square': {
        name: 'Westhaven Town Square',
        description: 'The heart of Westhaven village. A weathered well stands in the center, surrounded by cobblestones worn smooth by generations of feet. Modest buildings line the square - a tavern, a smithy, and a few shops. The villagers go about their business, but worry lines crease their faces.'
      },
      'westhaven-inn': {
        name: 'The Rusty Tankard Inn',
        description: 'A warm tavern filled with the smell of roasting meat and ale. A crackling fire provides warmth against the evening chill. Locals gather at tables, speaking in hushed tones about recent disappearances.'
      },
      'westhaven-smithy': {
        name: 'Ironforge Smithy',
        description: 'The ring of hammer on anvil echoes through the workshop. Thorin Ironforge, a dwarf of few words, works at his forge. Weapons and armor line the walls, testament to generations of dwarven craftsmanship.'
      },
      'westhaven-shops': {
        name: 'Westhaven Market',
        description: 'A small collection of shops offering basic supplies. Mira\'s Herb Shop stands at the corner, its shelves lined with drying herbs and poultices.'
      },
      // Shadow Forest
      'forest-edge': {
        name: 'Edge of Shadow Forest',
        description: 'Where the peaceful valley meets the dark forest. The trees here grow unnaturally close, their branches intertwining to block out the sun. Shadows seem to move between the trunks.'
      },
      'forest-path': {
        name: 'Forest Path',
        description: 'A narrow trail winds through the twisted trees. The air grows cold, and strange sounds echo in the darkness. Something is wrong with this forest.'
      },
      'forest-deep': {
        name: 'Deep Forest',
        description: 'The forest presses in on all sides. Ancient trees tower overhead, their branches blocking nearly all light. Movement flickers at the edge of your vision.'
      },
      'forest-clearing': {
        name: 'Forest Clearing',
        description: 'A small break in the forest canopy reveals a clearing. Old stones form a circle here, their surfaces covered with faded symbols.'
      },
      'forest-shrine': {
        name: 'Ancient Shrine',
        description: 'A weathered stone shrine stands in a hidden grove. Strange carvings cover its surface, some worn by time, others suspiciously fresh.'
      },
      // Crystal Caves
      'cave-entrance': {
        name: 'Crystal Cave Entrance',
        description: 'The entrance to the Crystal Caves yawns before you, veins of pale crystal catching the light. The air inside is cold and smells of ancient stone.'
      },
      'crystal-chamber': {
        name: 'Crystal Chamber',
        description: 'A vast cavern filled with crystalline formations. Light refracts through crystals in impossible patterns, creating rainbows in the darkness.'
      },
      'reflecting-pool': {
        name: 'Reflecting Pool',
        description: 'An underground lake, its surface perfectly still. Crystals grow from its depths, their light reflecting off the water in mesmerizing patterns.'
      },
      // Shadow Temple
      'temple-entrance': {
        name: 'Temple Entrance',
        description: 'Ancient stone doors stand open, revealing darkness within. The temple was clearly built to hold something... or someone.'
      },
      'temple-hall': {
        name: 'Temple Hall',
        description: 'A long hall stretches before you, lined with statues of robed figures. Their faces have been deliberately destroyed.'
      },
      'shadow-corridor': {
        name: 'Shadow Corridor',
        description: 'The walls seem to absorb light here. Shadows move independently of any light source, and whispers echo from unseen sources.'
      },
      'sanctum-entrance': {
        name: 'Sanctum Entrance',
        description: 'A massive door blocks your path. Ancient runes pulse with power, some flickering as if drained.'
      },
      'inner-sanctum': {
        name: 'Inner Sanctum',
        description: 'The heart of the Shadow Temple. An ancient seal occupies the floor, its magic visibly failing. Something stirs in the darkness beyond.'
      },
      // Dragon's Lair
      'peak-entrance': {
        name: 'Peak Entrance',
        description: 'The path up Dragon\'s Peak ends at a cave mouth carved like a dragon\'s maw. Ancient statues flank the entrance, their eyes seeming to follow your movements.'
      },
      'ancient-hall': {
        name: 'Ancient Hall',
        description: 'A vast hall carved from the mountain itself. Pillars of obsidian rise to support the ceiling, and the air thrums with ancient power.'
      },
      'treasure-antechamber': {
        name: 'Treasure Antechamber',
        description: 'Gold and jewels glitter in scattered piles, but this is merely an antechamber. The true treasure - and guardian - lies beyond.'
      },
      'dragons-chamber': {
        name: 'Dragon\'s Chamber',
        description: 'A vast cavern where an ancient dragon rests upon a hoard of unimaginable wealth. Valdrelth\'s scales are like tempered steel, his eyes like molten gold.'
      },
      // Old Mill
      'mill-entrance': {
        name: 'Mill Entrance',
        description: 'The abandoned mill looms before you, its wooden walls weathered and cracked. Strange scratch marks cover the door frame, and an unnatural chill seeps from within.'
      },
      'mill-interior': {
        name: 'Mill Interior',
        description: 'Dust motes float in shafts of pale light. Old milling equipment lies scattered and broken. In the center of the floor, dark stains spread outward in a pattern that suggests violence.'
      },
      'mill-basement': {
        name: 'Mill Basement',
        description: 'The cellar stairs creak beneath your weight. In the darkness below, you sense movement. Something has been living here, and it hasn\'t been alone.'
      },
      // Shadow Marsh Edge
      'marsh-edge': {
        name: 'Edge of Shadow Marsh',
        description: 'The ground grows soft and treacherous beneath your feet. Twisted trees rise from murky water, and the air thickens with the smell of decay. The Shadow Temple lies somewhere ahead, its dark spire barely visible through the mist.'
      },
      // Mountain Pass
      'mountain-pass-entrance': {
        name: 'Mountain Pass Entrance',
        description: 'A narrow trail winds into the Crystal Mountains. Crystalline veins in the rock face catch the light, creating dancing patterns of color. The path ahead looks treacherous.'
      },
      'mountain-pass-summit': {
        name: 'Mountain Pass Summit',
        description: 'You\'ve climbed high into the mountains. The air is thin and cold. Ahead, the path splits - one way leading toward Dragon\'s Peak, another descending toward the Shadow Marsh.'
      },
      // Peak Summit
      'peak-summit-entrance': {
        name: 'Peak Summit Trail',
        description: 'The final ascent to Dragon\'s Peak summit. Ancient stone steps have been carved into the mountainside, worn smooth by millennia of use. The wind howls around you.'
      },
      'peak-summit-overlook': {
        name: 'Summit Overlook',
        description: 'From this height, you can see the entire Forgotten Realm spread below. The Westhaven Valley looks peaceful from here, but dark clouds gather over the Shadow Marsh. A hidden path leads down toward the Dragon\'s Lair entrance.'
      },
      // Crystal Caves additional rooms
      'prison-antechamber': {
        name: 'Prison Antechamber',
        description: 'An ancient chamber with stone doors leading deeper into the mountain. Faded murals on the walls depict a great battle against shadows, and beings sealing something away.'
      },
      'seal-chamber': {
        name: 'Seal Chamber',
        description: 'The heart of the Crystal Caves. A massive seal occupies the floor, its magical light flickering weakly. You feel an immense weight of ancient magic, and something pushing against it from below.'
      }
    };

    const roomData = roomDescriptions[roomId];
    if (!roomData) {
      // Generate a generic room based on location type
      return new Room({
        id: roomId,
        name: location.name,
        description: location.description
      });
    }

    const room = new Room({
      id: roomId,
      name: roomData.name,
      description: roomData.description,
      indoors: roomId.includes('cave') || roomId.includes('temple') || roomId.includes('inn')
    });

    // Add NPCs to room
    for (const npcId of location.npcs) {
      const npc = this.createNPC(npcId);
      if (npc) {
        room.addNPC(npc);
      }
    }

    // Add items to room
    for (const itemId of location.items) {
      const item = this.createItem(itemId);
      if (item) {
        room.addItem(item);
      }
    }

    return room;
  }

  private createNPC(npcId: string): NPC | null {
    const npcData = TheForgottenRealm.npcs.get(npcId);
    if (!npcData) return null;

    return {
      id: npcId,
      name: npcData.name,
      description: npcData.dialogue.greeting,
      dialogue: npcData.dialogue.nodes.map((n: { text: string }) => n.text)
    };
  }

  private createItem(itemId: string): Item | null {
    // Create items for the game
    const items: Record<string, Item> = {
      'moonpetal-flower': {
        id: 'moonpetal-flower',
        name: 'Moonpetal Flower',
        description: 'A delicate flower that blooms only at night, its petals glowing with soft luminescence.',
        takeable: true,
        weight: 0
      },
      'shadowmoss': {
        id: 'shadowmoss',
        name: 'Shadowmoss',
        description: 'Dark moss that grows where light fears to tread. It has medicinal properties when prepared correctly.',
        takeable: true,
        weight: 0
      },
      'crystal-fragment': {
        id: 'crystal-fragment',
        name: 'Crystal Fragment',
        description: 'A piece of the magical crystals that vein these mountains. It pulses with faint energy.',
        takeable: true,
        weight: 1
      },
      'pool-artifact': {
        id: 'pool-artifact',
        name: 'Reflecting Pool Artifact',
        description: 'A strange artifact found at the bottom of the reflecting pool. It seems to absorb and refract light in unusual ways.',
        takeable: true,
        weight: 2
      },
      'ancient-text': {
        id: 'ancient-text',
        name: 'Ancient Text',
        description: 'A preserved scroll containing warnings about the ancient evil imprisoned here. The text speaks of Malachar and the seals that bind him.',
        takeable: true,
        weight: 0
      },
      'seal-fragment': {
        id: 'seal-fragment',
        name: 'Seal Fragment',
        description: 'A piece of the magical seal that binds Malachar. It glows with fading power.',
        takeable: true,
        weight: 1
      },
      'sanctum-key': {
        id: 'sanctum-key',
        name: 'Sanctum Key',
        description: 'A crystalline key that pulses with inner light. It appears designed for the temple\'s inner sanctum.',
        takeable: true,
        weight: 0
      },
      'ancient-gold': {
        id: 'ancient-gold',
        name: 'Ancient Gold Coins',
        description: 'Gold coins from a kingdom long forgotten. They bear strange symbols that predate the empire.',
        takeable: true,
        weight: 5
      },
      'gem-collection': {
        id: 'gem-collection',
        name: 'Gem Collection',
        description: 'A handful of precious gems - rubies, sapphires, and emeralds that sparkle with inner fire.',
        takeable: true,
        weight: 1
      },
      'mill-cellar-key': {
        id: 'mill-cellar-key',
        name: 'Mill Cellar Key',
        description: 'A rusted iron key found near the old mill. It looks like it would open a cellar door.',
        takeable: true,
        weight: 0
      }
    };

    return items[itemId] ?? null;
  }

  private connectRegionRooms(world: World, locationIds: string[]): void {
    // Define room connections for the world
    const connections: Array<{ from: string; direction: string; to: string }> = [
      // Westhaven connections
      { from: 'westhaven-town-square', direction: 'north', to: 'westhaven-inn' },
      { from: 'westhaven-town-square', direction: 'east', to: 'westhaven-shops' },
      { from: 'westhaven-town-square', direction: 'west', to: 'westhaven-smithy' },
      { from: 'westhaven-town-square', direction: 'south', to: 'forest-edge' },

      // Old Mill connections
      { from: 'forest-edge', direction: 'west', to: 'mill-entrance' },
      { from: 'mill-entrance', direction: 'down', to: 'mill-interior' },
      { from: 'mill-interior', direction: 'down', to: 'mill-basement' },

      // Forest connections
      { from: 'forest-edge', direction: 'south', to: 'forest-path' },
      { from: 'forest-path', direction: 'east', to: 'forest-clearing' },
      { from: 'forest-path', direction: 'south', to: 'forest-deep' },
      { from: 'forest-deep', direction: 'west', to: 'forest-shrine' },

      // Shadow Marsh Edge connections
      { from: 'forest-deep', direction: 'east', to: 'marsh-edge' },
      { from: 'marsh-edge', direction: 'north', to: 'temple-entrance' },

      // Mountain Pass connections
      { from: 'forest-edge', direction: 'northeast', to: 'mountain-pass-entrance' },
      { from: 'mountain-pass-entrance', direction: 'up', to: 'mountain-pass-summit' },
      { from: 'mountain-pass-summit', direction: 'east', to: 'cave-entrance' },

      // Crystal Cave connections
      { from: 'cave-entrance', direction: 'down', to: 'crystal-chamber' },
      { from: 'crystal-chamber', direction: 'north', to: 'reflecting-pool' },
      { from: 'crystal-chamber', direction: 'east', to: 'prison-antechamber' },
      { from: 'prison-antechamber', direction: 'down', to: 'seal-chamber' },

      // Temple connections
      { from: 'temple-entrance', direction: 'north', to: 'temple-hall' },
      { from: 'temple-hall', direction: 'north', to: 'shadow-corridor' },
      { from: 'shadow-corridor', direction: 'up', to: 'sanctum-entrance' },
      { from: 'sanctum-entrance', direction: 'up', to: 'inner-sanctum' },

      // Dragon connections
      { from: 'mountain-pass-summit', direction: 'south', to: 'peak-summit-entrance' },
      { from: 'peak-summit-entrance', direction: 'up', to: 'peak-summit-overlook' },
      { from: 'peak-summit-overlook', direction: 'down', to: 'peak-entrance' },
      { from: 'peak-entrance', direction: 'north', to: 'ancient-hall' },
      { from: 'ancient-hall', direction: 'west', to: 'treasure-antechamber' },
      { from: 'treasure-antechamber', direction: 'north', to: 'dragons-chamber' }
    ];

    for (const conn of connections) {
      try {
        world.connectRooms(conn.from, conn.direction as Direction, conn.to, false);
      } catch {
        // Room doesn't exist yet, skip
      }
    }
  }

  private async runGameLoop(): Promise<void> {
    console.log('');
    console.log('════════════════════════════════════════════════════════════');
    console.log('               THE FORGOTTEN REALM                           ');
    console.log('════════════════════════════════════════════════════════════');
    console.log('');
    console.log(this.campaign.description);
    console.log('');

    // Show initial room
    await this.processAndDisplay('look');

    // Game loop
    while (this.phase === 'playing' && this.rl) {
      const input = await this.prompt('\n> ');
      await this.handleInput(input);
    }
  }

  private async handleInput(input: string): Promise<void> {
    if (!this.session) return;

    const trimmed = input.trim().toLowerCase();

    // Handle special commands
    if (trimmed === 'quit' || trimmed === 'exit') {
      await this.quitGame();
      return;
    }

    if (trimmed === 'save') {
      await this.saveGame();
      console.log('Game saved.');
      return;
    }

    if (trimmed === 'character' || trimmed === 'char') {
      this.showCharacter();
      return;
    }

    if (trimmed === 'help') {
      this.showHelp();
      return;
    }

    // Talk to NPCs - uses AI for dynamic dialogue
    if (trimmed.startsWith('talk ')) {
      await this.talkToNPC(trimmed.substring(5));
      return;
    }

    // Ask NPC about topic - uses AI for dynamic dialogue
    if (trimmed.startsWith('ask ')) {
      await this.askNPC(trimmed.substring(4));
      return;
    }

    if (trimmed === 'look' || trimmed.startsWith('look ')) {
      const result = await this.processAndDisplay(trimmed);
      return;
    }

    // Process command through game engine
    const result = await this.processAndDisplay(trimmed);
  }

  private async processAndDisplay(input: string): Promise<CommandResult> {
    if (!this.session) {
      return { success: false, message: 'No active session', stateChanges: [] };
    }

    const result = this.session.game.processCommand(input);

    // Display the result
    console.log('');
    if (result.success) {
      console.log(result.message);
    } else {
      console.log('\x1b[31m%s\x1b[0m', result.message);
    }

    return result;
  }

  private showCharacter(): void {
    if (!this.session) return;

    const { character } = this.session;
    console.log('');
    console.log('════════════════════════════════════════════════════════════');
    console.log(`  ${character.name}`);
    console.log(`  ${character.race.name} ${character.class.name}`);
    console.log(`  Background: ${character.background.name}`);
    console.log(`  Level: ${character.level.level}`);
    console.log('════════════════════════════════════════════════════════════');
    console.log('');
    console.log('  Ability Scores:');
    const abilities: Array<{ name: string; abbr: string; ability: 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma' }> = [
      { name: 'Strength', abbr: 'Str', ability: 'strength' },
      { name: 'Dexterity', abbr: 'Dex', ability: 'dexterity' },
      { name: 'Constitution', abbr: 'Con', ability: 'constitution' },
      { name: 'Intelligence', abbr: 'Int', ability: 'intelligence' },
      { name: 'Wisdom', abbr: 'Wis', ability: 'wisdom' },
      { name: 'Charisma', abbr: 'Cha', ability: 'charisma' }
    ];

    for (const ab of abilities) {
      const score = character.getTotalAbilityScore(ab.ability);
      const mod = character.getAbilityModifier(ab.ability);
      const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
      console.log(`    ${ab.name}: ${score} (${modStr})`);
    }

    console.log('');
    console.log(`  HP: ${character.currentHitPoints}/${character.maxHitPoints}`);
    console.log(`  Proficiency Bonus: +${character.proficiencyBonus}`);
  }

  private showHelp(): void {
    console.log('');
    console.log('════════════════════════════════════════════════════════════');
    console.log('                      COMMANDS                               ');
    console.log('════════════════════════════════════════════════════════════');
    console.log('');
    console.log('  Movement:  north, south, east, west, up, down (or n, s, e, w, u, d)');
    console.log('  Look:      look - examine your surroundings');
    console.log('  Talk:      talk <npc> - speak with an NPC (AI-powered dialogue)');
    console.log('  Ask:       ask <npc> <topic> - ask an NPC about something specific');
    console.log('  Inventory: inventory (or i) - view your items');
    console.log('  Character: character (or char) - view your character sheet');
    console.log('  Take:      take <item> - pick up an item');
    console.log('  Drop:      drop <item> - drop an item');
    console.log('  Save:      save - save your game');
    console.log('  Quit:      quit - exit the game');
    console.log('');
  }

  /**
   * Talk to an NPC using AI-powered dialogue
   */
  private async talkToNPC(npcName: string): Promise<void> {
    if (!this.session) {
      console.log('No active session.');
      return;
    }

    // Find NPC in current room
    const room = this.session.game.world.getRoom(this.session.player.currentRoomId ?? '');
    if (!room) {
      console.log('You are nowhere...');
      return;
    }

    const npc = room.npcs.find(n =>
      n.name.toLowerCase().includes(npcName.toLowerCase()) ||
      n.id.toLowerCase().includes(npcName.toLowerCase())
    );

    if (!npc) {
      console.log(`You don't see anyone called "${npcName}" here.`);
      if (room.npcs.length > 0) {
        console.log(`NPCs present: ${room.npcs.map(n => n.name).join(', ')}`);
      }
      return;
    }

    // Display NPC's greeting
    console.log('');
    console.log(`\x1b[33m${npc.name}:\x1b[0m "${npc.description}"`);

    // If we have dialogue nodes, show available topics
    if (npc.dialogue && npc.dialogue.length > 0) {
      console.log('\x1b[90mTopics: Use "ask" command to inquire about specific topics.\x1b[0m');
    }
  }

  /**
   * Ask an NPC about a specific topic using AI
   */
  private async askNPC(input: string): Promise<void> {
    if (!this.session) {
      console.log('No active session.');
      return;
    }

    // Parse input: "ask <npc> <topic>"
    const parts = input.trim().split(/\s+/);
    if (parts.length < 2) {
      console.log('Usage: ask <npc> <topic>');
      console.log('Example: ask elder disappearances');
      return;
    }

    // Find the NPC name and topic
    // This is a simple parser - first word is NPC, rest is topic
    const npcName = parts[0];
    const topic = parts.slice(1).join(' ');

    // Find NPC in current room
    const room = this.session.game.world.getRoom(this.session.player.currentRoomId ?? '');
    if (!room) {
      console.log('You are nowhere...');
      return;
    }

    const npc = room.npcs.find(n =>
      n.name.toLowerCase().includes(npcName.toLowerCase()) ||
      n.id.toLowerCase().includes(npcName.toLowerCase())
    );

    if (!npc) {
      console.log(`You don't see anyone called "${npcName}" here.`);
      if (room.npcs.length > 0) {
        console.log(`NPCs present: ${room.npcs.map(n => n.name).join(', ')}`);
      }
      return;
    }

    // Use AI for dynamic response
    if (this.aiService) {
      console.log('');
      console.log(`\x1b[90mAsking ${npc.name} about ${topic}...\x1b[0m`);
      try {
        // Get NPC info from campaign
        const npcData = this.session.campaign.npcs.get(npc.id);
        const npcRole = npcData?.role ?? 'neutral';

        // Generate dynamic response
        const response = await this.aiService.generateNPCDialogue({
          npc: {
            name: npc.name,
            race: 'Human',
            role: npcRole as 'merchant' | 'quest-giver' | 'enemy' | 'neutral' | 'ally',
            currentLocation: room.name
          },
          playerInput: `Tell me about ${topic}`,
          conversationHistory: []
        });
        console.log(`\x1b[33m${npc.name}:\x1b[0m "${response}"`);
      } catch (error) {
        console.log(`\x1b[33m${npc.name}:\x1b[0m "I don't have much to say about that right now."`);
      }
    } else {
      console.log('');
      console.log(`\x1b[33m${npc.name}:\x1b[0m "I don't have much to say about that."`);
      console.log('\x1b[90m(AI not available for dynamic dialogue)\x1b[0m');
    }
  }

  private async saveGame(): Promise<void> {
    if (!this.session) return;

    const savedGame: SavedGame = {
      id: `save-${Date.now()}`,
      characterName: this.session.character.name,
      characterData: {
        name: this.session.character.name,
        className: this.session.character.class.name,
        raceName: this.session.character.race.name,
        backgroundName: this.session.character.background.name,
        abilityScores: { ...this.session.character.abilityScores.toData() },
        level: this.session.character.level.level,
        experience: this.session.character.level.experience,
        proficiencies: []
      },
      playerData: this.session.player.toData(),
      campaignId: this.session.campaign.id,
      campaignName: this.session.campaign.name,
      currentLocation: this.session.player.currentRoomId ?? '',
      savedAt: new Date(),
      lastPlayed: new Date().toLocaleDateString()
    };

    await this.storage.save(savedGame);

    if (this.saveCallback) {
      this.saveCallback('Game saved successfully.');
    }
  }

  private async loadGame(saveId: string): Promise<void> {
    const savedGame = await this.storage.load(saveId);
    if (!savedGame) {
      console.log('Failed to load saved game.');
      await this.runCharacterCreation();
      return;
    }

    // Recreate character from saved data
    this.characterCreator.setName(savedGame.characterData.name);
    this.characterCreator.setRace(savedGame.characterData.raceName);
    this.characterCreator.setClass(savedGame.characterData.className);
    this.characterCreator.setBackground(savedGame.characterData.backgroundName);
    this.characterCreator.setAbilityScores(
      Object.values(savedGame.characterData.abilityScores)
        .sort((a, b) => b - a)
        .slice(0, 6)
    );

    const character = this.characterCreator.build();
    if (!character) {
      console.log('Failed to recreate character.');
      await this.runCharacterCreation();
      return;
    }

    // Initialize session
    await this.initializeWithCharacter(savedGame.characterName, character, savedGame.campaignId);

    // Restore player position
    if (this.session) {
      this.session.player.setCurrentRoom(savedGame.currentLocation);
    }

    console.log(`Welcome back, ${savedGame.characterName}!`);
    await this.runGameLoop();
  }

  private async quitGame(): Promise<void> {
    console.log('');
    console.log('Saving game before exit...');
    await this.saveGame();
    console.log('Goodbye, adventurer!');

    if (this.rl) {
      this.rl.close();
    }

    this.phase = 'quit';
  }

  private getAtmosphere(room: Room): string {
    if (room.dark) return 'dark';
    if (room.indoors) return 'enclosed';
    return 'open';
  }

  private async prompt(message: string): Promise<string> {
    return new Promise((resolve) => {
      if (this.rl) {
        this.rl.question(message, (answer) => {
          resolve(answer);
        });
      } else {
        resolve('');
      }
    });
  }
}

export default GameOrchestrator;