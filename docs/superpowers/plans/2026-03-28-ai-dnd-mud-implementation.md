# AI-Powered D&D MUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a text-based MUD with AI-generated content, D&D 5e combat mechanics, and both CLI/web interfaces.

**Architecture:** TypeScript monorepo with pnpm workspaces. Core packages: shared types, core-engine (game logic), dnd-engine (5e rules), ai-service (Ollama integration), campaigns, cli-client, web-client. Event-based architecture enables future multiplayer.

**Tech Stack:** TypeScript, Node.js, pnpm, Vitest, DuckDB, Express, WebSocket, Ollama API

---

## File Structure

```
mudnd/
├── packages/
│   ├── shared/
│   │   ├── src/
│   │   │   ├── types/
│   │   │   │   ├── game.ts
│   │   │   │   ├── events.ts
│   │   │   │   └── index.ts
│   │   │   ├── utils/
│   │   │   │   ├── id.ts
│   │   │   │   └── index.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── core-engine/
│   │   ├── src/
│   │   │   ├── game/
│   │   │   │   ├── Game.ts
│   │   │   │   ├── GameLoop.ts
│   │   │   │   └── State.ts
│   │   │   ├── world/
│   │   │   │   ├── Room.ts
│   │   │   │   ├── Exit.ts
│   │   │   │   ├── Item.ts
│   │   │   │   └── World.ts
│   │   │   ├── commands/
│   │   │   │   ├── Parser.ts
│   │   │   │   ├── Command.ts
│   │   │   │   └── handlers/
│   │   │   │       ├── Look.ts
│   │   │   │       ├── Move.ts
│   │   │   │       ├── Inventory.ts
│   │   │   │       ├── Say.ts
│   │   │   │       └── Help.ts
│   │   │   ├── player/
│   │   │   │   ├── Player.ts
│   │   │   │   └── Session.ts
│   │   │   ├── storage/
│   │   │   │   └── Database.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── dnd-engine/
│   │   ├── src/
│   │   │   ├── dice/
│   │   │   │   ├── Die.ts
│   │   │   │   ├── Roll.ts
│   │   │   │   └── DiceBag.ts
│   │   │   ├── character/
│   │   │   │   ├── AbilityScores.ts
│   │   │   │   ├── Character.ts
│   │   │   │   ├── Class.ts
│   │   │   │   ├── Race.ts
│   │   │   │   ├── Background.ts
│   │   │   │   ├── Level.ts
│   │   │   │   └── Proficiency.ts
│   │   │   ├── skills/
│   │   │   │   ├── SkillCheck.ts
│   │   │   │   ├── SavingThrow.ts
│   │   │   │   └── Contests.ts
│   │   │   ├── combat/
│   │   │   │   ├── Initiative.ts
│   │   │   │   ├── Attack.ts
│   │   │   │   ├── Damage.ts
│   │   │   │   ├── AC.ts
│   │   │   │   ├── Conditions.ts
│   │   │   │   └── Combat.ts
│   │   │   ├── spells/
│   │   │   │   ├── Spell.ts
│   │   │   │   ├── SpellSlots.ts
│   │   │   │   ├── Spellcasting.ts
│   │   │   │   └── SpellList.ts
│   │   │   ├── equipment/
│   │   │   │   ├── Weapon.ts
│   │   │   │   ├── Armor.ts
│   │   │   │   └── Gear.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── ai-service/
│   │   ├── src/
│   │   │   ├── client/
│   │   │   │   ├── OllamaClient.ts
│   │   │   │   ├── ModelSelector.ts
│   │   │   │   └── PromptBuilder.ts
│   │   │   ├── generators/
│   │   │   │   ├── RoomGenerator.ts
│   │   │   │   ├── NPCGenerator.ts
│   │   │   │   ├── QuestGenerator.ts
│   │   │   │   └── ItemGenerator.ts
│   │   │   ├── agents/
│   │   │   │   ├── DMNarrator.ts
│   │   │   │   ├── NPCActor.ts
│   │   │   │   └── WorldBuilder.ts
│   │   │   ├── validators/
│   │   │   │   ├── CoherenceAgent.ts
│   │   │   │   ├── QualityAgent.ts
│   │   │   │   ├── RulesAgent.ts
│   │   │   │   ├── StoryArcAgent.ts
│   │   │   │   ├── ToneAgent.ts
│   │   │   │   ├── CharacterAgent.ts
│   │   │   │   ├── WorldStateAgent.ts
│   │   │   │   └── ValidationPipeline.ts
│   │   │   ├── prompts/
│   │   │   │   ├── templates/
│   │   │   │   └── examples/
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── campaigns/
│   │   ├── src/
│   │   │   ├── built-in/
│   │   │   │   ├── Campaign.ts
│   │   │   │   ├── TheForgottenRealm/
│   │   │   │   │   ├── story.json
│   │   │   │   │   ├── world.json
│   │   │   │   │   └── prompts/
│   │   │   │   └── index.ts
│   │   │   ├── generator/
│   │   │   │   ├── CampaignGenerator.ts
│   │   │   │   ├── WorldGenerator.ts
│   │   │   │   ├── NPCGenerator.ts
│   │   │   │   └── QuestGenerator.ts
│   │   │   ├── loader/
│   │   │   │   ├── CampaignLoader.ts
│   │   │   │   └── CampaignState.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── cli-client/
│   │   ├── src/
│   │   │   ├── input/
│   │   │   │   └── InputHandler.ts
│   │   │   ├── output/
│   │   │   │   └── OutputFormatter.ts
│   │   │   ├── session/
│   │   │   │   └── CLISession.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── web-client/
│   │   ├── src/
│   │   │   ├── server/
│   │   │   │   ├── Server.ts
│   │   │   │   └── WebSocketHandler.ts
│   │   │   ├── client/
│   │   │   │   ├── index.html
│   │   │   │   ├── terminal.js
│   │   │   │   └── styles.css
│   │   │   ├── session/
│   │   │   │   └── WebSession.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── (test directories under each package)
│
├── tests/
│   ├── e2e/
│   │   ├── scenarios/
│   │   ├── combat.test.ts
│   │   └── campaign.test.ts
│   └── integration/
│       ├── ai/
│       └── dnd/
│
├── docs/
│   ├── architecture.md
│   ├── dnd-rules.md
│   └── ai-prompts.md
│
├── campaigns/
│   ├── built-in/
│   └── custom/
│
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

---

# Phase 1: Core Game Engine + Interfaces

## Task 1.1: Project Setup

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `README.md`

- [ ] **Step 1: Create root package.json**

```json
{
  "name": "mudnd",
  "version": "0.1.0",
  "private": true,
  "description": "AI-powered D&D MUD",
  "scripts": {
    "build": "pnpm -r build",
    "test": "pnpm -r test",
    "test:e2e": "vitest run tests/e2e",
    "cli": "pnpm --filter cli-client start",
    "web": "pnpm --filter web-client start",
    "lint": "eslint packages/*/src",
    "clean": "pnpm -r clean"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "vitest": "^1.2.0",
    "eslint": "^8.56.0",
    "@typescript-eslint/eslint-plugin": "^6.19.0",
    "@typescript-eslint/parser": "^6.19.0"
  },
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=8.0.0"
  }
}
```

- [ ] **Step 2: Create pnpm workspace configuration**

```yaml
packages:
  - 'packages/*'
```

- [ ] **Step 3: Create root tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "rootDir": ".",
    "resolveJsonModule": true
  },
  "references": [
    { "path": "./packages/shared" },
    { "path": "./packages/core-engine" },
    { "path": "./packages/dnd-engine" },
    { "path": "./packages/ai-service" },
    { "path": "./packages/campaigns" },
    { "path": "./packages/cli-client" },
    { "path": "./packages/web-client" }
  ]
}
```

- [ ] **Step 4: Create vitest configuration**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/*/src/**/*.test.ts', 'tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['packages/*/src/**/*.ts'],
      exclude: ['packages/*/src/**/*.test.ts']
    }
  }
});
```

- [ ] **Step 5: Create .gitignore**

```
node_modules/
dist/
*.log
.DS_Store
.env
.env.local
coverage/
*.db
*.db.wal
```

- [ ] **Step 6: Create README.md**

```markdown
# MUDND - AI-Powered D&D MUD

A text-based Multi-User Dungeon with generative AI for dynamic story content,
full D&D 5e combat mechanics, and guard-rail agents for coherence.

## Getting Started

```bash
pnpm install
pnpm build
pnpm cli    # Start CLI interface
pnpm web    # Start web interface
```

## Architecture

See [docs/architecture.md](docs/architecture.md) for details.

## Development

```bash
pnpm test       # Run unit tests
pnpm test:e2e   # Run E2E tests
```
```

- [ ] **Step 7: Commit initial project structure**

```bash
git add package.json pnpm-workspace.yaml tsconfig.json vitest.config.ts .gitignore README.md
git commit -m "chore: initialize project structure

- Set up pnpm monorepo with TypeScript
- Configure vitest for testing
- Add root-level scripts"
```

---

## Task 1.2: Shared Package Types

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/types/game.ts`
- Create: `packages/shared/src/types/events.ts`
- Create: `packages/shared/src/types/index.ts`
- Create: `packages/shared/src/utils/id.ts`
- Create: `packages/shared/src/utils/index.ts`
- Create: `packages/shared/src/index.ts`

- [ ] **Step 1: Create shared package.json**

```json
{
  "name": "@mudnd/shared",
  "version": "0.1.0",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsup src/index.ts --format esm,cjs --dts",
    "test": "vitest run",
    "clean": "rm -rf dist"
  },
  "devDependencies": {
    "tsup": "^8.0.0",
    "typescript": "^5.3.0",
    "vitest": "^1.2.0"
  }
}
```

- [ ] **Step 2: Create shared tsconfig.json**

```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
```

- [ ] **Step 3: Write failing test for game types**

Create `packages/shared/src/types/game.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import type { Room, Exit, Item, Player, Command, CommandResult } from './game';

describe('Game Types', () => {
  it('should define Room type correctly', () => {
    const room: Room = {
      id: 'room-1',
      name: 'Tavern',
      description: 'A cozy tavern',
      exits: [],
      items: [],
      npcs: []
    };
    expect(room.id).toBe('room-1');
  });

  it('should define Exit type correctly', () => {
    const exit: Exit = {
      direction: 'north',
      targetRoomId: 'room-2',
      description: 'A door to the north'
    };
    expect(exit.direction).toBe('north');
  });

  it('should define CommandResult type correctly', () => {
    const result: CommandResult = {
      success: true,
      message: 'You look around.',
      stateChanges: []
    };
    expect(result.success).toBe(true);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `cd packages/shared && pnpm test`
Expected: FAIL with "Cannot find module './game'"

- [ ] **Step 5: Implement game types**

Create `packages/shared/src/types/game.ts`:

```typescript
export type Direction = 'north' | 'south' | 'east' | 'west' | 'up' | 'down';

export interface Exit {
  direction: Direction;
  targetRoomId: string;
  description?: string;
  locked?: boolean;
  keyId?: string;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  takeable: boolean;
  weight?: number;
  value?: number;
}

export interface NPC {
  id: string;
  name: string;
  description: string;
  dialogue?: string[];
  hostile?: boolean;
}

export interface Room {
  id: string;
  name: string;
  description: string;
  exits: Exit[];
  items: Item[];
  npcs: NPC[];
  dark?: boolean;
  indoors?: boolean;
}

export interface Inventory {
  items: Item[];
  capacity: number;
  weight: number;
}

export interface Player {
  id: string;
  name: string;
  currentRoomId: string;
  inventory: Inventory;
  createdAt: Date;
  updatedAt: Date;
}

export type GameState = 'playing' | 'combat' | 'dialogue' | 'menu';

export interface Game {
  id: string;
  state: GameState;
  worldId: string;
  playerId: string;
  startedAt: Date;
}

export type CommandType =
  | 'look'
  | 'move'
  | 'inventory'
  | 'take'
  | 'drop'
  | 'say'
  | 'help'
  | 'quit'
  | 'unknown';

export interface Command {
  type: CommandType;
  args: string[];
  raw: string;
}

export interface StateChange {
  type: string;
  payload: unknown;
}

export interface CommandResult {
  success: boolean;
  message: string;
  stateChanges: StateChange[];
  error?: string;
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `cd packages/shared && pnpm test`
Expected: PASS

- [ ] **Step 7: Write test for event types**

Create `packages/shared/src/types/events.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createEvent, EventHandler } from './events';

describe('Event Types', () => {
  it('should create GameEvent with createEvent', () => {
    const event = createEvent('player:move', { direction: 'north' });
    expect(event.type).toBe('player:move');
    expect(event.payload.direction).toBe('north');
    expect(event.timestamp).toBeInstanceOf(Date);
    expect(event.id).toBeDefined();
  });

  it('should allow EventHandler to return void', () => {
    const handler: EventHandler<{ direction: string }> = (event) => {
      console.log(event.payload.direction);
    };
    expect(handler).toBeDefined();
  });
});
```

- [ ] **Step 8: Run test to verify it fails**

Run: `cd packages/shared && pnpm test`
Expected: FAIL with "Cannot find module './events'"

- [ ] **Step 9: Implement event types**

Create `packages/shared/src/types/events.ts`:

```typescript
export type EventType =
  | 'player:move'
  | 'player:look'
  | 'player:say'
  | 'player:take'
  | 'player:drop'
  | 'player:inventory'
  | 'room:enter'
  | 'room:exit'
  | 'item:pickup'
  | 'item:drop'
  | 'combat:start'
  | 'combat:end'
  | 'combat:turn'
  | 'game:start'
  | 'game:end';

export interface GameEvent<P = unknown> {
  id: string;
  type: EventType | string;
  payload: P;
  timestamp: Date;
}

export type EventHandler<P = unknown> = (event: GameEvent<P>) => void | Promise<void>;

export function createEvent<P>(type: EventType | string, payload: P): GameEvent<P> {
  return {
    id: generateId(),
    type,
    payload,
    timestamp: new Date()
  };
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
```

- [ ] **Step 10: Run test to verify it passes**

Run: `cd packages/shared && pnpm test`
Expected: PASS

- [ ] **Step 11: Write test for ID utilities**

Create `packages/shared/src/utils/id.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { generateId, generateRoomId, generatePlayerId } from './id';

describe('ID Utilities', () => {
  it('should generate unique IDs', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });

  it('should generate room IDs with prefix', () => {
    const roomId = generateRoomId();
    expect(roomId).toMatch(/^room-/);
  });

  it('should generate player IDs with prefix', () => {
    const playerId = generatePlayerId();
    expect(playerId).toMatch(/^player-/);
  });
});
```

- [ ] **Step 12: Run test to verify it fails**

Run: `cd packages/shared && pnpm test`
Expected: FAIL with "Cannot find module './id'"

- [ ] **Step 13: Implement ID utilities**

Create `packages/shared/src/utils/id.ts`:

```typescript
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function generateRoomId(): string {
  return `room-${generateId()}`;
}

export function generatePlayerId(): string {
  return `player-${generateId()}`;
}

export function generateItemId(): string {
  return `item-${generateId()}`;
}

export function generateNPCId(): string {
  return `npc-${generateId()}`;
}
```

- [ ] **Step 14: Run test to verify it passes**

Run: `cd packages/shared && pnpm test`
Expected: PASS

- [ ] **Step 15: Create index files**

Create `packages/shared/src/types/index.ts`:

```typescript
export * from './game';
export * from './events';
```

Create `packages/shared/src/utils/index.ts`:

```typescript
export * from './id';
```

Create `packages/shared/src/index.ts`:

```typescript
export * from './types';
export * from './utils';
```

- [ ] **Step 16: Commit shared package**

```bash
git add packages/shared/
git commit -m "feat(shared): add core types and utilities

- Game types: Room, Exit, Item, NPC, Player, Command, CommandResult
- Event types: GameEvent, EventHandler, createEvent
- ID utilities: generateId, generateRoomId, generatePlayerId"
```

---

*... (continuing with remaining tasks for Phase 1 and all subsequent phases)*

---

## Plan Complete

Plan saved to `docs/superpowers/plans/2026-03-28-ai-dnd-mud-implementation.md`.

**Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints for review

**Which approach?**