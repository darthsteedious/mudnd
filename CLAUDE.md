# MUDND - AI-Powered D&D MUD

A TypeScript monorepo for a text-based Multi-User Dungeon with generative AI (Ollama), D&D 5e combat mechanics, and guard-rail agents for narrative coherence.

## Project Overview

MUDND is a text-based MUD game engine that combines:
- **Core MUD mechanics** - Room navigation, inventory, commands
- **D&D 5e rules** - Full combat, skills, spells, conditions
- **AI integration** - Ollama for dynamic content generation
- **Guard-rail agents** - Validation pipeline for content coherence
- **Campaign system** - Pre-built and AI-generated campaigns

### Architecture

```
User Interface (CLI/Web)
        |
        v
  core-engine <-----> dnd-engine
        |                  |
        v                  v
  ai-service <------ campaigns
        |
        v
   Ollama API
```

**Data flow:**
1. User input → CLI/Web client → core-engine
2. core-engine processes command, may call dnd-engine for combat/skills
3. ai-service generates dynamic content via Ollama
4. Results flow back through the stack to user

## Development Setup

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 8.0.0
- Ollama (for AI features) - see AI Configuration section

### Installation

```bash
pnpm install
pnpm build
```

### Key Commands

```bash
pnpm build          # Build all packages
pnpm test           # Run unit tests
pnpm test:e2e       # Run E2E tests
pnpm cli            # Start CLI interface
pnpm web            # Start web interface
pnpm lint           # Run ESLint
pnpm clean          # Clean dist directories
```

### Running the Game

```bash
# Build first
pnpm build

# CLI interface
pnpm cli

# Web interface (WebSocket server + browser terminal)
pnpm web
# Opens at http://localhost:3000

# Game package (direct)
node packages/game/dist/main.js
```

## Package Structure

### @mudnd/shared

Core types and utilities used across all packages.

**Key files:**
- `src/types/game.ts` - Room, Item, NPC, Player, Command types
- `src/types/events.ts` - Event types for game state changes
- `src/utils/id.ts` - ID generation utilities

### @mudnd/core-engine

Game state management, world model, and command processing. Interface-agnostic core that works with both CLI and web clients.

**Key exports:**
- `Game` - Main game class holding world and player state
- `World`, `Room` - World graph and room definitions
- `Player`, `Session` - Player state and session management
- `Parser` - Command parsing from user input
- Command handlers: `LookHandler`, `MoveHandler`, `InventoryHandler`, `SayHandler`, `HelpHandler`

**Important:** `Room` from `@mudnd/core-engine` is a class with methods (`addNPC`, `removeItem`, etc.). `Room` from `@mudnd/shared` is just an interface. Import from `core-engine` when you need to call methods.

**Key patterns:**
- Commands return `CommandResult` with `{ success, message, stateChanges }`
- State changes tracked as events for future multiplayer sync
- Game state machine: `'playing' | 'combat' | 'dialogue' | 'menu'`

### @mudnd/dnd-engine

Complete D&D 5e mechanics implementation. Standalone package with no external dependencies.

**Key modules:**
- `dice/` - Die, Roll, DiceBag for all dice operations
- `character/` - Character sheets, ability scores, classes, races, backgrounds
- `skills/` - Skill checks, saving throws, contested checks
- `combat/` - Initiative, attack rolls, damage, AC, conditions, Combat class
- `spells/` - Spell definitions, spell slots, spellcasting
- `equipment/` - Weapons, armor, gear

**Usage pattern:**
```typescript
// Create character
const character = new Character({
  name: 'Thorin',
  class: CharacterClass.FIGHTER,
  race: Race.DWARF,
  level: 5,
  abilityScores: new AbilityScores({ strength: 18 })
});

// Combat
const combat = new Combat();
combat.addCombatant(character, initiativeRoll);
combat.nextTurn();
const attack = new Attack({ attacker, target });
const result = attack.makeAttack();
```

### @mudnd/ai-service

Ollama integration for AI-powered content generation and validation.

**Key components:**
- `OllamaClient` - HTTP client for Ollama API (localhost:11434)
- `ModelSelector` - Chooses appropriate model for task type
- `PromptBuilder` - Template-based prompt construction
- Generators: `RoomGenerator`, `NPCGenerator`, `QuestGenerator`, `ItemGenerator`
- Agents: `DMNarrator`, `NPCActor`, `WorldBuilder`
- Validators: `CoherenceAgent`, `QualityAgent`, `RulesAgent`, `StoryArcAgent`, `ToneAgent`, `CharacterAgent`, `WorldStateAgent`

**ValidationPipeline:**
Runs content through multiple validators in sequence:
1. Coherence - story continuity
2. Quality - grammar, tone
3. Rules - D&D rules compliance
4. StoryArc - narrative consistency
5. Tone - campaign tone matching
6. Character - character behavior consistency
7. WorldState - world state coherence

**Usage:**
```typescript
const ai = new AIService({ ollamaHost: 'http://localhost:11434' });

// Generate content
const description = await ai.generateRoom({
  name: 'The Rusty Tankard',
  type: 'tavern'
});

// Narrate combat
const narration = await ai.narrateCombat({
  attacker: 'Thorin',
  target: 'Goblin',
  action: 'attacks with longsword',
  roll: 18,
  damage: 10
});

// Validate content
const validation = await ai.validateCoherence({
  content: 'The dragon breathes fire...',
  worldState: { location: 'Mountain cave' }
});
```

### @mudnd/campaigns

Pre-built campaigns and AI-driven campaign generation.

**Key exports:**
- `Campaign` interface - Campaign definition structure
- `CampaignStateManager` - Track progress in campaign
- `CampaignGenerator`, `WorldGenerator`, `NPCGenerator`, `QuestGenerator` - AI-powered generation
- `TheForgottenRealm` - Example pre-built campaign

**Valid CampaignTone values:** `'serious' | 'lighthearted' | 'dark' | 'heroic' | 'horror' | 'whimsical'`

**Map types:** `Campaign.locations` and `Campaign.npcs` are `Map<string, T>`, use `.values()` or `.get(id)` instead of array access.

**Campaign structure:**
- World template with regions and locations
- Main quest and side quests
- Key NPCs with dialogue trees
- Custom prompts for AI generation

### @mudnd/cli-client

Terminal interface using Node.js readline and chalk for colors.

**Key files:**
- `src/cli.ts` - Entry point
- `src/input/InputHandler.ts` - stdin handling
- `src/output/OutputFormatter.ts` - Text formatting with colors
- `src/session/CLISession.ts` - Session management

### @mudnd/web-client

WebSocket server and browser-based terminal.

**Key files:**
- `src/server.ts` - Entry point
- `src/server/Server.ts` - Express + WebSocket server
- `src/server/WebSocketHandler.ts` - WebSocket message handling
- `src/client/` - HTML/JS browser terminal

### @mudnd/multiplayer

Networking layer for multiplayer support (currently basic sync primitives).

**Key exports:**
- `NetworkClient` - WebSocket client
- `RoomManager` - Room-based broadcasting
- `SyncManager`, `WorldSync`, `CombatSync`, `TradeSync` - State synchronization
- Network types for client-server protocol

### @mudnd/game

Main game orchestrator that wires together all packages for a playable game.

**Key exports:**
- `GameOrchestrator` - Main entry point managing game flow, character creation, campaigns
- `GameSession` - Active game session with player, character, and world state
- `GameStateStorage` - Save/load game state to disk
- `CharacterCreator` - D&D character creation wizard

**Running:**
```bash
node packages/game/dist/main.js
# Or with AI: node packages/game/dist/main.js --headless
```

## Key Patterns

### Command Processing Flow

```typescript
// 1. User types in CLI/Web
const input = 'go north';

// 2. Interface calls core-engine
const result = game.processCommand(input);

// 3. Parser converts to Command
const command = parser.parse(input); // { type: 'move', args: ['north'] }

// 4. Command handler executes
const handler = new MoveHandler(world, player);
const result = handler.execute('north');

// 5. Result flows back
// { success: true, message: 'You go north...', stateChanges: [...] }
```

### Event System

All state changes emit events for future multiplayer sync:

```typescript
// Event types in shared/types/events.ts
type EventType =
  | 'player:move'
  | 'player:look'
  | 'room:enter'
  | 'combat:start'
  // ...

// StateChange tracks what changed
interface StateChange {
  type: string;
  payload: unknown;
}
```

### Dependency Injection

AI service supports dependency injection for testing:

```typescript
// Production
const ai = new AIService();

// Testing with mock
const mockClient = new MockOllamaClient();
const ai = new AIService({ client: mockClient });
```

### Test Patterns

Tests use Vitest with test helpers:

```typescript
// E2E test pattern (see tests/e2e/)
import { createTestGame, createComplexTestWorld } from './scenarios/navigation';

it('should process look command', () => {
  const { game } = createTestGame();
  const result = game.processCommand('look');
  expect(result.success).toBe(true);
});

// Unit test pattern (see packages/*/src/**/*.test.ts)
describe('Combat', () => {
  it('should roll initiative', () => {
    const combat = new Combat();
    combat.addCombatant(fighter, 15);
    expect(combat.getOrder()[0].combatant.name).toBe('Fighter');
  });
});
```

## Testing

### Unit Tests

Each package has its own test files:

```bash
pnpm test                    # Run all unit tests
pnpm --filter dnd-engine test # Test specific package
```

Tests are located alongside source: `src/**/*.test.ts`

### E2E Tests

Located in `tests/e2e/`:

```bash
pnpm test:e2e
```

**E2E scenarios:**
- `navigation.test.ts` - Movement, look, inventory
- `combat-simulation.test.ts` - Full combat encounters

### Integration Tests

Located in `tests/integration/`:

- `ai/` - AI service integration (requires Ollama)
- `dnd/` - D&D mechanics integration

### Test Utilities

`tests/e2e/scenarios/navigation.ts` provides helpers:
- `createTestGame()` - Create game with test world
- `createComplexTestWorld()` - Multi-room world
- `createTestPlayer()` - Test player
- `executeCommandSequence()` - Run multiple commands

## AI Configuration

### Ollama Setup

1. Install Ollama: https://ollama.ai
2. Pull required models:
   ```bash
   ollama pull glm-5:cloud    # Default model (cloud)
   ollama pull qwen3.5:9b    # Fast fallback (local)
   ollama pull qwen3.5:27b   # Better context fallback (local)
   ```

3. Start Ollama server:
   ```bash
   ollama serve
   ```

### Model Assignment

| Task | Model | Reason |
|------|-------|--------|
| Room descriptions | glm-5:cloud | Best narrative quality |
| NPC dialogue | glm-5:cloud | Better context understanding |
| DM narration | glm-5:cloud | Best narrative quality |
| Validation | glm-5:cloud | Consistent quality |

**Note:** `glm-5:cloud` is a cloud model. Ensure your Ollama setup supports cloud models or configure a fallback.

### Custom Model Configuration

```typescript
const ai = new AIService({
  ollamaHost: 'http://localhost:11434',
  modelConfig: {
    'room-description': { preferred: 'glm-5:cloud', fallback: 'qwen3.5:9b' },
    'npc-dialogue': { preferred: 'glm-5:cloud', fallback: 'qwen3.5:27b' },
    'combat-narration': { preferred: 'glm-5:cloud' }
  },
  enableValidation: true
});
```

### Testing Without Ollama

Use mock client for tests:

```typescript
class MockOllamaClient extends OllamaClient {
  async generate(request: GenerateRequest): Promise<GenerateResponse> {
    return {
      model: request.model,
      response: 'Mocked response',
      // ... other fields
    };
  }
}
```

## Common Tasks

### Adding a New Command

1. Create handler in `core-engine/src/commands/handlers/`:
   ```typescript
   export class TakeHandler {
     constructor(private world: World, private player: Player) {}
     execute(itemName: string): CommandResult {
       // Implementation
     }
   }
   ```

2. Add to command parser in `core-engine/src/commands/Parser.ts`

3. Export from `core-engine/src/commands/index.ts`

4. Wire into `Game.processCommand()`

### Adding a New D&D Mechanic

1. Create module in `dnd-engine/src/<category>/`

2. Export from index:
   ```typescript
   // dnd-engine/src/index.ts
   export * from './newCategory';
   ```

3. Add tests: `newModule.test.ts`

4. Use in `core-engine` as needed

### Adding AI Content Generation

1. Create generator in `ai-service/src/generators/`

2. Use OllamaClient and PromptBuilder:
   ```typescript
   class NewGenerator {
     constructor(
       private client: OllamaClient,
       private promptBuilder: PromptBuilder,
       private model: string
     ) {}

     async generate(context: NewContext): Promise<string> {
       const prompt = this.promptBuilder.build('new-template', context);
       const response = await this.client.generate({
         model: this.model,
         prompt
       });
       return response.response;
     }
   }
   ```

3. Add prompt template to `ai-service/src/prompts/templates/`

4. Add validation through ValidationPipeline

### Creating a Campaign

1. Create campaign directory: `campaigns/src/built-in/MyCampaign/`

2. Define campaign structure:
   ```typescript
   // story.json - Quest lines, NPCs, dialogue
   // world.json - Locations, rooms, items
   // prompts/ - Campaign-specific AI prompts
   ```

3. Create index.ts exporting campaign

4. Add to `campaigns/src/built-in/index.ts`

## Architecture Decisions

### Why Monorepo with pnpm workspaces?

- Packages can depend on each other with `workspace:*`
- Single lockfile for consistent versions
- TypeScript project references for incremental builds
- Each package is independently buildable/testable

### Why core-engine is interface-agnostic?

- Same API works for CLI and web clients
- Future multiplayer can share same core
- Testing is easier with clear interface boundary

### Why ai-service is separate?

- Can mock AI in tests for deterministic testing
- Can swap AI providers (Ollama, OpenAI, etc.)
- Validation logic isolated from generation

### Why dnd-engine has no dependencies?

- Pure game logic, no I/O or AI
- Can be used in other projects
- Easier to test in isolation

### Why event-based architecture?

- Enables future multiplayer sync
- State changes are tracked and replayable
- Clear separation between action and reaction

### Why DuckDB for persistence?

- Embedded, no separate server needed
- SQL interface for complex queries
- Fast analytical queries for game state
- Better than SQLite for analytical workloads

## File Organization

```
packages/<package>/
├── src/
│   ├── <module>/
│   │   ├── Module.ts        # Main implementation
│   │   ├── Module.test.ts   # Tests
│   │   └── index.ts          # Module exports
│   └── index.ts              # Package exports
├── package.json
├── tsconfig.json
└── vitest.config.ts

tests/
├── e2e/
│   ├── scenarios/
│   └── *.test.ts
└── integration/
    ├── ai/
    └── dnd/
```

## Debugging Tips

### Enable verbose logging

```typescript
// In ai-service
const ai = new AIService({ enableValidation: true });
```

### Check Ollama connectivity

```typescript
const ai = new AIService();
const available = await ai.isAvailable();
const models = await ai.listModels();
```

### Inspect game state

```typescript
// Game state
console.log(game.state);
console.log(game.player.currentRoomId);

// World state
console.log(world.getAllRooms());

// Command history
console.log(game.commandHistory);
```

### Combat debugging

```typescript
// Initiative order
const order = combat.getOrder();

// Current combatant
const current = combat.getCurrentCombatant();

// Combat state
const state = combat.getState();
```

## Known Limitations

1. **No persistence yet** - World state lost on restart
2. **Single-player only** - Multiplayer is future phase
3. **No take/drop commands** - Inventory incomplete
4. **No dialogue system** - NPCs are display-only
5. **Currency simplified** - GP only, no SP/CP/EP/PP
6. **Attack rolls simplified** - Uses primary ability

## Future Development

See `docs/superpowers/specs/2026-03-28-ai-dnd-mud-design.md` for full roadmap:

- Phase 7: Multiplayer networking
- DuckDB persistence layer
- Character import from D&D Beyond, Roll20
- Extended command set
- Web terminal improvements