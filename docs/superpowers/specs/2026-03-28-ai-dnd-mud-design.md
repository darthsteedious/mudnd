# Design: AI-Powered D&D MUD

## Overview

A text-based MUD with generative AI for dynamic story content, full D&D 5e combat mechanics, and guard-rail agents for coherence. Built in TypeScript with modular packages, starting single-player with both CLI and web terminal interfaces, multiplayer support planned for future phases.

---

## Phase Structure

| Phase | Focus | Key Deliverables | Testing |
|-------|-------|------------------|---------|
| **1** | Core MUD loop | CLI + web interfaces, room navigation, player commands, game state | Unit + E2E navigation tests |
| **2** | D&D 5e Engine | Character sheets, dice rolls, combat mechanics, skills/spells | Unit + combat simulation tests |
| **3** | AI Integration | Ollama client, story generation, NPC dialogue, DM narration | Integration + coherence tests |
| **4** | Guard-rail Agents | Advanced validation, story arc tracking, world state coherence | Agent-specific test suites |
| **5** | Campaign System | Pre-built campaigns, prompt-driven custom campaigns | Campaign playthrough tests |
| **6** | Character System | External character sheet import, minimal built-in creation | Import validation tests |
| **7** | Multiplayer (future) | Networking, sync, conflict resolution | Multi-player E2E tests |

---

## Architecture

### Package Structure

```
mudnd/
├── packages/
│   ├── core-engine/           # Game state, world model, command processing
│   │   ├── src/
│   │   │   ├── game/          # Game loop, state machine
│   │   │   ├── world/         # Rooms, exits, items, NPCs
│   │   │   ├── commands/      # Command parser and handlers
│   │   │   └── player/        # Player state, inventory, character
│   │   └── index.ts
│   │
│   ├── dnd-engine/            # D&D 5e mechanics
│   │   ├── src/
│   │   │   ├── character/     # Character sheets, classes, races
│   │   │   ├── combat/        # Initiative, attack rolls, damage
│   │   │   ├── skills/        # Skill checks, saving throws
│   │   │   ├── spells/        # Spell casting, effects
│   │   │   └── dice/          # Dice rolling engine
│   │   └── index.ts
│   │
│   ├── ai-service/            # Ollama integration
│   │   ├── src/
│   │   │   ├── client/        # Ollama API client
│   │   │   ├── generators/     # Story, dialogue, description generators
│   │   │   ├── agents/        # DM narrator, NPC behavior
│   │   │   └── validators/     # Guard-rail agents
│   │   └── index.ts
│   │
│   ├── campaigns/             # Campaign definitions
│   │   ├── src/
│   │   │   ├── built-in/      # Pre-built campaigns
│   │   │   ├── generator/     # Prompt-driven campaign creation
│   │   │   └── loader/        # Campaign loading/switching
│   │   └── index.ts
│   │
│   ├── cli-client/            # Terminal interface
│   │   ├── src/
│   │   │   ├── input/         # stdin handling, readline
│   │   │   ├── output/        # Text formatting, colors
│   │   │   └── session/       # CLI game session
│   │   └── index.ts
│   │
│   ├── web-client/            # Web terminal interface
│   │   ├── src/
│   │   │   ├── server/        # WebSocket server
│   │   │   ├── client/        # HTML/JS terminal emulator
│   │   │   └── session/       # Web game session
│   │   └── index.ts
│   │
│   └── shared/                # Shared types, utilities
│       ├── src/
│       │   ├── types/         # TypeScript interfaces
│       │   ├── events/        # Event definitions
│       │   └── utils/         # Shared utilities
│       └── index.ts
│
├── tests/                     # E2E tests
├── docs/                      # Documentation
└── campaigns/                 # Campaign data files
```

### Key Design Decisions

- **Monorepo with pnpm workspaces** - packages can depend on each other, single lockfile
- **core-engine is interface-agnostic** - both CLI and web clients call the same API
- **ai-service is separate** - can be mocked in tests, swapped for different AI providers
- **dnd-engine is standalone** - pure game logic, no dependencies on AI or I/O
- **Event-based architecture** - enables future multiplayer sync

---

## Phase 1: Core Game Engine + Interfaces

### Deliverables

- `shared/` - TypeScript types, event definitions, utilities
- `core-engine/` - Game loop, world model, command processing
- `cli-client/` - Terminal interface with readline
- `web-client/` - WebSocket server + simple HTML terminal

### Core Engine Components

```
core-engine/src/
├── game/
│   ├── Game.ts           # Main game class, holds world state
│   ├── GameLoop.ts       # Tick-based loop for game updates
│   └── State.ts          # Game state machine (playing, combat, dialogue)
├── world/
│   ├── Room.ts           # Room definition with exits, contents
│   ├── Exit.ts           # Connections between rooms
│   ├── Item.ts           # Items in the world
│   └── World.ts          # World graph, room lookup
├── commands/
│   ├── Parser.ts         # Parse player input into commands
│   ├── Command.ts        # Command interface
│   └── handlers/          # Individual command handlers
│       ├── Look.ts       # look, examine
│       ├── Move.ts        # go north/south/east/west
│       ├── Inventory.ts   # inventory, take, drop
│       ├── Say.ts         # say, whisper
│       └── Help.ts       # help, commands
└── player/
    ├── Player.ts         # Player state, current room, inventory
    └── Session.ts        # Per-session player data
```

### Command Flow

1. Player types input in CLI/web
2. Interface calls `game.processCommand(input)`
3. Parser converts input to `Command` object
4. Command handler executes against game state
5. Game returns `Result` with output text + state changes
6. Interface displays output to player

### Persistence

- DuckDB for world state, player data, room contents
- JSON files for static game data (room definitions, items)

### Testing

- Unit tests for parser, command handlers
- E2E test: start game, send commands, verify responses

---

## Phase 2: D&D 5e Engine

### Deliverables

- `dnd-engine/` - Complete D&D 5e mechanics

### Components

```
dnd-engine/src/
├── dice/
│   ├── Die.ts             # Single die (d4, d6, d8, d10, d12, d20, d100)
│   ├── Roll.ts            # Roll result with modifiers
│   └── DiceBag.ts         # Dice pool handling
├── character/
│   ├── AbilityScores.ts   # STR, DEX, CON, INT, WIS, CHA
│   ├── Character.ts       # Full character sheet
│   ├── Class.ts           # D&D classes with features
│   ├── Race.ts            # D&D races with traits
│   ├── Background.ts      # Character backgrounds
│   ├── Level.ts           # Level progression, hit dice
│   └── Proficiency.ts     # Skill/weapon/save proficiencies
├── skills/
│   ├── SkillCheck.ts      # Skill check resolution
│   ├── SavingThrow.ts     # Save vs DC
│   └── Contests.ts        # Opposed checks
├── combat/
│   ├── Initiative.ts      # Initiative order
│   ├── Attack.ts          # Attack roll, hit/miss
│   ├── Damage.ts          # Damage calculation, resistance
│   ├── AC.ts              # Armor class calculation
│   ├── Conditions.ts      # Blinded, prone, etc.
│   └── Combat.ts          # Combat encounter management
├── spells/
│   ├── Spell.ts           # Spell definition
│   ├── SpellSlots.ts      # Slot tracking per level
│   ├── Spellcasting.ts    # Cast spell, concentration
│   └── SpellList.ts       # Spells by class
└── equipment/
    ├── Weapon.ts          # Weapon stats, properties
    ├── Armor.ts           # Armor stats, stealth disadvantage
    └── Gear.ts            # Adventuring gear
```

### Simplifications (per requirements)

- **Currency:** GP only, no SP/CP/EP/PP tracking
- **Attack rolls:** Use primary ability (STR for fighter weapons, DEX for ranger bows)
- **Advantage/disadvantage:** Keep standard 5e rules
- **Spells:** Concentration tracking, simplified spell book

### Integration with core-engine

- `core-engine` imports `dnd-engine` for combat state
- Combat mode changes game loop behavior
- Dice rolls logged for debugging/testing

### Testing

- Unit tests for dice, abilities, combat calculations
- Simulation tests: run 1000 combats, verify outcomes
- Edge case tests: critical hits, natural 1s, cover

---

## Phase 3: AI Integration (Ollama)

### Deliverables

- `ai-service/` - Ollama client, story/NPC generators, DM narrator

### Components

```
ai-service/src/
├── client/
│   ├── OllamaClient.ts      # HTTP client for Ollama API
│   ├── ModelSelector.ts     # Choose model based on task
│   └── PromptBuilder.ts     # Template-based prompt construction
├── generators/
│   ├── RoomGenerator.ts     # Generate room descriptions
│   ├── NPCGenerator.ts      # Generate NPC personalities, dialogue
│   ├── QuestGenerator.ts    # Generate quest hooks, objectives
│   └── ItemGenerator.ts     # Generate item flavor text
├── agents/
│   ├── DMNarrator.ts        # Narrate combat, skill checks, story beats
│   ├── NPCActor.ts          # Act as NPC in dialogue
│   └── WorldBuilder.ts      # Generate world content on-demand
├── validators/
│   ├── CoherenceAgent.ts   # Check story continuity
│   ├── QualityAgent.ts     # Check output quality, safety
│   └── RulesAgent.ts       # Validate D&D rules compliance
└── prompts/
    ├── templates/          # Prompt templates by category
    └── examples/           # Few-shot examples for each task
```

### Model Assignment

| Task | Model | Why |
|------|-------|-----|
| Room descriptions | qwen3.5:9b (local) | Fast, sufficient for descriptions |
| NPC dialogue | qwen3.5:27b (local) | Better context understanding |
| DM narration | glm-5:cloud | Best narrative quality |
| Validation agents | qwen3.5:9b (local) | Quick rule checks |

### API Design

```typescript
interface AIService {
  generateRoom(context: RoomContext): Promise<string>;
  generateNPCDialogue(npc: NPC, playerInput: string): Promise<string>;
  narrateCombat(combatState: CombatState): Promise<string>;
  validateStory(story: string): Promise<ValidationResult>;
}
```

### Guard-rail Flow

1. Generator produces content
2. CoherenceAgent checks against world state
3. RulesAgent validates D&D rules (if applicable)
4. Content approved or flagged for regeneration

### Testing

- Integration tests with mock Ollama responses
- Prompt quality tests: verify outputs match expected patterns
- Guard-rail tests: feed bad content, verify rejection

---

## Phase 4: Advanced Guard-rail Agents

### Deliverables

- Extended validation capabilities
- Story arc tracking
- Performance optimization

### Components

```
ai-service/src/validators/ (extended)
├── StoryArcAgent.ts      # Track story continuity across sessions
├── ToneAgent.ts         # Maintain campaign tone consistency
├── CharacterAgent.ts    # Validate character behavior consistency
├── WorldStateAgent.ts   # Track world changes, prevent contradictions
└── ValidationPipeline.ts # Run all validators in sequence
```

### Story Arc Tracking

- NPCs remember past interactions with player
- Quest state persists across sessions
- World changes are tracked (town destroyed, NPC died)
- Contradiction detection: "You can't go there, it was burned down"

### Validation Pipeline

```typescript
interface ValidationResult {
  approved: boolean;
  issues: ValidationIssue[];
  suggestions: string[];
}

interface ValidationPipeline {
  validate(content: string, context: GameContext): Promise<ValidationResult>;
  // Runs: Coherence → Tone → Character → WorldState → Rules
}
```

### Fallback Behavior

- If cloud models unavailable, fall back to local models
- If all validation fails, allow with warning
- Log all rejections for tuning

### Testing

- Contradiction tests: feed conflicting story elements
- Memory tests: verify NPC remembers previous conversations
- Edge cases: player kills important NPC, burns town

---

## Phase 5: Campaign System

### Deliverables

- `campaigns/` - Pre-built campaigns, prompt-driven custom campaigns

### Components

```
campaigns/src/
├── built-in/
│   ├── Campaign.ts         # Campaign definition interface
│   ├── TheForgottenRealm/  # Example pre-built campaign
│   │   ├── story.json      # Story beats, NPCs, locations
│   │   ├── world.json      # World map, room templates
│   │   └── prompts/        # Campaign-specific prompts
│   └── index.ts            # Campaign registry
├── generator/
│   ├── CampaignGenerator.ts # Generate campaign from prompt
│   ├── WorldGenerator.ts    # Generate world structure
│   ├── NPCGenerator.ts      # Generate NPCs with backstories
│   └── QuestGenerator.ts    # Generate quest lines
├── loader/
│   ├── CampaignLoader.ts    # Load/switch campaigns
│   └── CampaignState.ts     # Track progress in campaign
└── index.ts
```

### Pre-built Campaign Structure

```typescript
interface Campaign {
  id: string;
  name: string;
  description: string;
  tone: 'serious' | 'lighthearted' | 'dark' | 'heroic';

  // World structure
  startingLocation: Room;
  worldTemplate: WorldTemplate;

  // Story elements
  mainQuest: QuestLine;
  sideQuests: QuestLine[];
  keyNPCs: NPC[];

  // AI prompts
  systemPrompt: string;
  styleGuides: StyleGuide[];
}
```

### Prompt-Driven Campaign Creation

User prompt: *"A cyberpunk heist in a neon city run by corrupt megacorps"*

Generator produces:
1. World theme and tone
2. Key locations (corporate towers, underground markets)
3. Main quest (the heist)
4. Factions (megacorps, rebels, fixers)
5. NPCs (hackers, corporate execs, street docs)

### Campaign Switching

- Player can have multiple campaigns saved
- Switch campaigns (new character in new world)
- Import campaign from JSON

### Testing

- Campaign loading tests
- Generator tests: verify prompt → campaign structure
- Playthrough tests: verify pre-built campaigns are completable

---

## Phase 6: Character System

### Deliverables

- Character import from external sources
- Minimal built-in character creation
- Character persistence

### Components

```
core-engine/src/player/ (extended)
├── CharacterSheet.ts      # Full D&D 5e character sheet
├── CharacterImport.ts     # Parse external character files
├── CharacterCreator.ts    # Minimal built-in creation
└── CharacterStorage.ts    # Save/load characters
```

### Import Sources

| Source | Format | Notes |
|--------|--------|-------|
| D&D Beyond | JSON export | Official, most complete |
| Roll20 | JSON | Popular virtual table |
| Foundry VTT | JSON | Another VTT option |
| Generic | JSON | Custom format we define |

### Import Process

1. Player provides character file path or pastes JSON
2. `CharacterImport` detects format
3. Parser extracts: name, class, level, abilities, skills, equipment, spells
4. Validation: check D&D 5e rules compliance
5. Store in DuckDB

### Built-in Character Creation (Minimal)

```
CharacterCreator flow:
1. Choose race (from D&D 5e races)
2. Choose class (from D&D 5e classes)
3. Ability scores: point-buy or standard array
4. Choose background
5. Starting equipment (class default)
6. Name your character
```

### Character Sheet Data

```typescript
interface CharacterSheet {
  // Identity
  name: string;
  race: Race;
  class: Class;
  level: number;
  background: Background;

  // Stats
  abilityScores: AbilityScores;
  hp: { current: number; max: number };
  armorClass: number;
  speed: number;

  // Proficiencies
  skills: SkillProficiency[];
  savingThrows: SaveProficiency[];

  // Equipment
  equipment: Equipment[];
  copper: number; // Simplified to GP only

  // Features
  features: Feature[];
  spells?: Spell[];
}
```

### Testing

- Import tests for each source format
- Creation flow tests
- Validation tests: invalid characters are rejected

---

## Phase 7: Multiplayer (Future)

**Note: This is a future phase, not implemented immediately. Design for extensibility.**

### Deliverables (Future)

- Networking layer for multiple players
- Session management
- Sync and conflict resolution

### Components (Future)

```
multiplayer/ (future package)
├── server/
│   ├── GameServer.ts      # WebSocket server
│   ├── RoomManager.ts     # Broadcast to players in same room
│   └── Sync.ts            # State synchronization
├── client/
│   ├── NetworkClient.ts   # WebSocket client
│   └── LocalSync.ts       # Sync local state with server
└── conflict/
    ├── CombatSync.ts      # Sync combat turns
    ├── TradeSync.ts      # Sync item trades
    └── WorldSync.ts       # Sync world changes
```

### Key Design Considerations

- `core-engine` should be stateless where possible
- All state changes go through events (easy to sync)
- Combat needs turn queue (initiative order shared across players)
- World state changes broadcast to all players

### Extensibility in Phase 1-6

- Use event-based architecture in core-engine
- Design for single-player first, but keep multiplayer in mind
- Avoid global mutable state

---

## Tech Stack

### Core

- **Language:** TypeScript
- **Runtime:** Node.js (LTS)
- **Package Manager:** pnpm (workspaces for monorepo)
- **Build:** tsup (for packages) + esbuild

### Data

- **Database:** DuckDB (embedded, fast, SQL)
- **Config/Static Data:** JSON files with Zod validation

### AI

- **Ollama Client:** HTTP client to local Ollama API
- **Models:**
  - Local: qwen3.5:9b, qwen3.5:27b, qwen3.5:35b
  - Cloud: glm-5:cloud, kimi-k2.5:cloud, minimax-m2.7:cloud, nemotron-3-super:cloud

### Web Interface

- **Server:** Express + WebSocket (ws)
- **Client:** Vanilla JS + HTML (terminal emulator in browser)
- **No heavy framework needed** - simple terminal output

### Testing

- **Unit/Integration:** Vitest (fast, TypeScript native)
- **E2E:** Custom test harness that plays through scenarios
- **Mocking:** vitest mock functions for AI

### CLI

- **Input:** readline (Node built-in)
- **Output:** chalk for colors

---

## Project Structure

```
mudnd/
├── packages/
│   ├── core-engine/
│   ├── dnd-engine/
│   ├── ai-service/
│   ├── campaigns/
│   ├── cli-client/
│   ├── web-client/
│   └── shared/
├── tests/
│   ├── e2e/
│   │   ├── scenarios/        # Playthrough scenarios
│   │   ├── combat.test.ts   # Combat E2E tests
│   │   └── campaign.test.ts # Campaign E2E tests
│   └── integration/
│       ├── ai/               # AI integration tests
│       └── dnd/              # D&D mechanics tests
├── docs/
│   ├── architecture.md
│   ├── dnd-rules.md         # D&D 5e simplifications
│   └── ai-prompts.md        # Prompt engineering guide
├── campaigns/                # Campaign data files
│   ├── built-in/
│   └── custom/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.json
└── README.md
```

---

## Verification Plan

### Phase 1 Verification

1. Start game via CLI: `npm run cli`
2. Execute commands: `look`, `go north`, `inventory`, `help`
3. Verify responses appear correctly
4. Start game via web: `npm run web`, open browser
5. Execute same commands, verify identical behavior
6. Run unit tests: `npm test`
7. Run E2E test: `npm run test:e2e`

### Phase 2 Verification

1. Create test character via built-in creator
2. Roll dice: verify results within expected ranges
3. Run combat simulation: verify initiative, attack rolls, damage
4. Edge cases: critical hits, natural 1s, cover modifiers
5. Run combat tests: `npm run test:combat`

### Phase 3 Verification

1. Start Ollama with qwen3.5:9b
2. Generate room description, verify output
3. Generate NPC dialogue, verify coherence
4. Narrate combat, verify DM voice
5. Run AI integration tests: `npm run test:ai`

### Phase 4 Verification

1. Test story arc tracking across sessions
2. Test contradiction detection
3. Test NPC memory of past interactions
4. Run validator tests: `npm run test:validators`

### Phase 5 Verification

1. Load pre-built campaign, verify playable
2. Generate campaign from prompt, verify structure
3. Switch campaigns, verify state reset
4. Run campaign tests: `npm run test:campaigns`

### Phase 6 Verification

1. Import character from D&D Beyond JSON
2. Import character from Roll20 JSON
3. Create character via built-in creator
4. Verify all character data persisted
5. Run character tests: `npm run test:characters`

---

## Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| Ollama latency affects gameplay | Cache generated content, use local models for fast responses |
| AI generates inconsistent content | Multi-layer validation pipeline, regeneration fallback |
| D&D 5e rules complexity | Start with core rules, expand gradually |
| Multiplayer sync complexity | Design for events from Phase 1, defer implementation |
| Character import format variations | Support multiple formats, validate strictly |