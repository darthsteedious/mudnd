# AI-Powered D&D MUD Architecture

This document describes the system architecture for the AI-Powered D&D MUD project, including package structure, data flow, event system, AI integration, state management, persistence, and multiplayer architecture.

## Package Structure

The project is organized as a TypeScript monorepo using pnpm workspaces. Each package has a specific responsibility and can be developed and tested independently.

### Package Overview

```
mudnd/
├── packages/
│   ├── shared/           # Core types, events, utilities
│   ├── core-engine/      # Game state, world model, commands
│   ├── dnd-engine/       # D&D 5e mechanics (pure logic)
│   ├── ai-service/       # Ollama integration, generators, validators
│   ├── campaigns/        # Campaign definitions and management
│   ├── cli-client/       # Terminal interface
│   ├── web-client/       # WebSocket server + web terminal
│   └── multiplayer/      # Multiplayer networking (future phase)
```

### shared

**Responsibility:** Core types, event definitions, and utility functions shared across all packages.

**Key Exports:**
- `Direction` - Direction type for navigation (north, south, east, west, up, down)
- `Room`, `Exit`, `Item`, `NPC` - World entity types
- `Player`, `Inventory` - Player state types
- `Game`, `GameState` - Game session types
- `Command`, `CommandResult` - Command processing types
- `GameEvent`, `EventHandler` - Event system types
- `generateId()`, `generateRoomId()`, `generatePlayerId()` - ID generators

### core-engine

**Responsibility:** Game state management, world model, command processing, and player management. This package is interface-agnostic and works with both CLI and web clients.

**Key Classes:**

- `Game` - Main game class holding world state, player reference, and command processing
- `World` - World graph managing rooms and connections
- `Room` - Room definition with exits, items, and NPCs
- `Player` - Player state including inventory and current location
- `Parser` - Command parsing from text input
- Command Handlers (`LookHandler`, `MoveHandler`, `InventoryHandler`, `SayHandler`, `HelpHandler`)

**Data Flow:**
```
Player Input → Parser.parse() → Command
Command → Game.processCommand() → CommandHandler.execute()
CommandHandler → CommandResult { success, message, stateChanges }
```

### dnd-engine

**Responsibility:** Complete D&D 5e game mechanics implementation. This is a standalone package with no dependencies on AI or I/O. Pure game logic that can be tested in isolation.

**Key Modules:**

- **dice/** - `Die`, `Roll`, `DiceBag` - Dice rolling engine with support for advantage/disadvantage
- **character/** - `AbilityScores`, `Character`, `Class`, `Race`, `Background`, `Level`, `Proficiency`
- **skills/** - `SkillCheck`, `SavingThrow`, `Contests` - Skill and save resolution
- **combat/** - `Initiative`, `Attack`, `Damage`, `AC`, `Conditions`, `Combat` - Combat encounter management
- **spells/** - `Spell`, `SpellSlots`, `Spellcasting` - Spell casting and slot tracking
- **equipment/** - `Weapon`, `Armor`, `Gear` - Equipment stats and properties

**Design Principles:**
- All classes are pure TypeScript with no external dependencies
- Character creation supports point-buy and standard array
- Combat uses standard D&D 5e rules for initiative, attack rolls, and damage
- Spell slots follow full caster/half caster/Pact Magic progressions

### ai-service

**Responsibility:** Ollama API integration, content generation, DM narration, NPC behavior, and validation pipeline.

**Key Components:**

- **client/** - `OllamaClient` (HTTP API), `ModelSelector` (task-to-model routing), `PromptBuilder` (template processing)
- **generators/** - `RoomGenerator`, `NPCGenerator`, `QuestGenerator`, `ItemGenerator` - Content generation
- **agents/** - `DMNarrator`, `NPCActor`, `WorldBuilder` - AI-driven behaviors
- **validators/** - `CoherenceAgent`, `QualityAgent`, `RulesAgent`, `ValidationPipeline` - Guard-rail agents
- **prompts/** - Prompt templates and examples for each generation task

**Model Selection:**

| Task | Default Model | Reason |
|------|---------------|--------|
| Room descriptions | qwen3.5:9b | Fast, sufficient for descriptions |
| NPC dialogue | qwen3.5:27b | Better context understanding |
| Combat narration | glm-5:cloud | Best narrative quality |
| Quest generation | qwen3.5:9b | Quick generation |
| Validation | qwen3.5:9b | Quick rule checks |

### campaigns

**Responsibility:** Campaign definitions, loading, and state management.

**Key Interfaces:**

- `Campaign` - Full campaign definition with quests, NPCs, locations
- `WorldTemplate` - World structure with regions and connections
- `QuestLine`, `QuestChapter`, `QuestObjective` - Quest hierarchy
- `CampaignNPC`, `CampaignItem`, `CampaignLocation` - Content types
- `CampaignPrompts` - Campaign-specific AI prompt templates

**State Management:**
- `CampaignStateManager` - Tracks player progress, quest completion, NPC relationships
- Game time tracking (day/hour/minute)
- Choice/consequence tracking for story continuity
- Serialization/deserialization for persistence

### cli-client

**Responsibility:** Terminal interface using readline for input and chalk for output formatting.

**Key Components:**
- `InputHandler` - stdin processing
- `OutputFormatter` - Text formatting with colors
- `CLISession` - Game session management

### web-client

**Responsibility:** WebSocket server and web terminal interface.

**Key Components:**
- `Server` - Express + WebSocket server
- `WebSocketHandler` - Message routing and session management
- `WebSession` - Game session for web clients

### multiplayer

**Responsibility:** Multiplayer networking for future phases. Currently implements room-based player tracking and message broadcasting.

**Key Classes:**
- `GameServer` - WebSocket server managing client connections
- `RoomManager` - Tracks which players are in which rooms, handles broadcasting
- `Sync` - State synchronization utilities
- `CombatSync`, `TradeSync`, `WorldSync` - Specialized sync handlers

## Data Flow

### Command Processing Flow

```
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐
│   Client    │────▶│   Parser    │────▶│   Game.process   │
│ (CLI/Web)   │     │             │     │    Command()     │
└─────────────┘     └─────────────┘     └────────┬─────────┘
                                                 │
                                                 ▼
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐
│   Client    │◀────│  Command    │◀────│  CommandHandler  │
│  Display    │     │   Result    │     │   (Look/Move)    │
└─────────────┘     └─────────────┘     └──────────────────┘
```

### AI Content Generation Flow

```
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐
│   Context   │────▶│   Prompt    │────▶│   OllamaClient   │
│  (Room/NPC) │     │   Builder   │     │   (API Call)     │
└─────────────┘     └─────────────┘     └────────┬─────────┘
                                                 │
                                                 ▼
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐
│   Content   │◀────│ Validation  │◀────│   Raw AI Output  │
│   (Final)   │     │   Pipeline   │     │                  │
└─────────────┘     └─────────────┘     └──────────────────┘
```

## Event System

The event system enables loose coupling between components and is designed for future multiplayer synchronization.

### Event Types

```typescript
type EventType =
  | 'player:move'      // Player moved to new room
  | 'player:look'      // Player looked around
  | 'player:say'       // Player said something
  | 'player:take'      // Player took an item
  | 'player:drop'      // Player dropped an item
  | 'player:inventory' // Player checked inventory
  | 'room:enter'       // Player entered a room
  | 'room:exit'        // Player exited a room
  | 'item:pickup'      // Item picked up
  | 'item:drop'        // Item dropped
  | 'combat:start'     // Combat began
  | 'combat:end'       // Combat ended
  | 'combat:turn'      // Turn changed in combat
  | 'game:start'       // Game session started
  | 'game:end';        // Game session ended
```

### Event Structure

```typescript
interface GameEvent<P = unknown> {
  id: string;           // Unique event ID
  type: EventType;      // Event type
  payload: P;           // Event-specific data
  timestamp: Date;      // When event occurred
}
```

### Event Creation

```typescript
import { createEvent } from '@mudnd/shared';

const moveEvent = createEvent('player:move', {
  playerId: 'player-1',
  fromRoomId: 'room-1',
  toRoomId: 'room-2',
  direction: 'north'
});
```

## AI Integration

### Ollama Client Architecture

The `OllamaClient` provides a clean HTTP API interface to Ollama:

```typescript
const client = new OllamaClient({
  host: 'http://localhost:11434',
  timeout: 60000,
  retries: 2
});

// Generate text
const response = await client.generate({
  model: 'qwen3.5:9b',
  prompt: 'Describe a tavern...',
  system: 'You are a D&D dungeon master...'
});

// Chat completion
const chatResponse = await client.chat({
  model: 'qwen3.5:27b',
  messages: [
    { role: 'system', content: 'You are an NPC...' },
    { role: 'user', content: 'Hello!' }
  ]
});
```

### AIService Unified API

The `AIService` class provides a single entry point for all AI operations:

```typescript
const ai = new AIService({
  ollamaHost: 'http://localhost:11434',
  enableValidation: true
});

// Generate room description
const description = await ai.generateRoom({
  name: 'The Rusty Tankard',
  type: 'tavern',
  atmosphere: 'warm and lively'
});

// Generate NPC dialogue
const dialogue = await ai.generateNPCDialogue({
  npcName: 'Grimjaw',
  npcRole: 'blacksmith',
  playerMessage: 'Do you have any weapons for sale?'
});

// Narrate combat
const narration = await ai.narrateCombat({
  attacker: 'Grimjaw',
  target: 'Orc Raider',
  attackRoll: 18,
  damage: 12
});
```

### Prompt Templates

Templates use Handlebars-style syntax with examples for few-shot learning:

```typescript
const ROOM_DESCRIPTION_TEMPLATE = {
  id: 'room-description',
  system: 'You are a D&D dungeon master creating immersive room descriptions...',
  template: 'Create a description for a {{type}} room called "{{name}}"...',
  examples: [
    {
      input: { type: 'tavern', name: 'The Rusty Tankard', ... },
      output: 'The Rusty Tankard welcomes you with...'
    }
  ]
};
```

## State Management

### Game State

```typescript
type GameState = 'playing' | 'combat' | 'dialogue' | 'menu';

interface Game {
  id: string;
  state: GameState;
  worldId: string;
  playerId: string;
  startedAt: Date;
}
```

### Player State

```typescript
interface Player {
  id: string;
  name: string;
  currentRoomId: string;
  inventory: {
    items: Item[];
    capacity: number;
    weight: number;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### World State

The `World` class manages the game world:

```typescript
class World {
  readonly id: string;
  readonly name: string;

  addRoom(room: Room): void;
  getRoom(roomId: string): Room | undefined;
  connectRooms(fromId: string, direction: string, toId: string, bidirectional?: boolean): void;
}
```

### Campaign State

Campaign state tracks player progress through a campaign:

```typescript
interface CampaignState {
  campaignId: string;
  currentChapter: string;
  currentLocation: string;
  completedObjectives: string[];
  completedQuests: string[];
  visitedLocations: Set<string>;
  npcRelationships: Map<string, NPCRelationshipState>;
  gameTime: GameTime;
  choices: Map<string, string>;
  consequences: Set<string>;
}
```

## Persistence

### DuckDB (Planned)

DuckDB will be used for persistent storage of:
- World state (rooms, items, NPCs)
- Player data (characters, inventory, progress)
- Campaign state (completed quests, relationships)

### JSON Files

Static game data is stored in JSON files with Zod validation:
- Room definitions
- Item templates
- NPC templates
- Campaign configurations

### Serialization

All state objects support serialization via `toData()` and `fromData()` methods:

```typescript
// Character serialization
const charData = character.toData();
const restored = Character.fromData(charData);

// Campaign state serialization
const stateData = manager.serialize(state);
const restored = manager.deserialize(stateData);
```

## Multiplayer Architecture

### WebSocket Server

The `GameServer` class manages WebSocket connections:

```typescript
const server = new GameServer({
  port: 8080,
  onConnect: (clientId, info) => { /* handle connection */ },
  onDisconnect: (clientId, info) => { /* handle disconnection */ },
  onMessage: (clientId, message) => { /* handle message */ }
});

await server.start();

// Broadcast to all clients
server.broadcast({ type: 'announcement', payload: { message: 'Server restart' } });

// Send to specific client
server.sendToClient(clientId, { type: 'private', payload: { message: 'You found gold!' } });
```

### Room Broadcasting

The `RoomManager` handles room-based message routing:

```typescript
const roomManager = new RoomManager();
roomManager.setSendFunction((clientId, message) => {
  server.sendToClient(clientId, message);
});

// Player joins a room
roomManager.joinRoom(clientId, 'room-1', 'PlayerName', true); // true = notify others

// Broadcast to room (exclude sender)
roomManager.broadcastToRoom('room-1', {
  type: 'room-message',
  payload: { message: 'Player entered the room' }
}, senderClientId);

// Player moves between rooms
roomManager.moveRoom(clientId, 'room-2', 'PlayerName');
```

### Sync Strategy

For multiplayer, the architecture uses event-based state synchronization:

1. All state changes go through events
2. Events are broadcast to all players in the relevant room
3. Each client maintains a local copy of relevant state
4. Combat uses a shared initiative order
5. World state changes are synchronized via server authority

### Connection Management

- Heartbeat/ping-pong for connection health
- Automatic reconnection handling
- Graceful shutdown with client notification

```typescript
// Heartbeat configuration
const server = new GameServer({
  heartbeatInterval: 30000 // 30 seconds
});

// Connection state tracking
interface ClientInfo {
  clientId: string;
  playerId?: string;
  playerName?: string;
  connectedAt: Date;
  lastActivityAt: Date;
}
```