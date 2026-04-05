# Phase 3: AI Integration - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build AI service package with Ollama integration, content generators, DM narrator agents, and validation pipeline.

**Architecture:** TypeScript package with HTTP client for Ollama API, model selection, prompt templates, content generators, AI agents, and validation agents.

**Tech Stack:** TypeScript, Node.js, Vitest, Ollama API (HTTP)

---

## Dependency Graph

```
Foundation (sequential)
    │
    ├── Package Setup
    ├── OllamaClient
    ├── ModelSelector
    ├── PromptBuilder
    └── Prompts (templates/examples)
            │
            ├──────────────┬──────────────┐
            ▼              ▼              ▼
    ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
    │ Generators   │ │ Agents       │ │ Validators   │
    │ (parallel)   │ │ (parallel)   │ │ (parallel)   │
    ├──────────────┤ ├──────────────┤ ├──────────────┤
    │ Room         │ │ DMNarrator   │ │ Coherence    │
    │ NPC          │ │ NPCActor     │ │ Quality      │
    │ Quest        │ │ WorldBuilder │ │ Rules        │
    │ Item         │ │              │ │              │
    └──────────────┘ └──────────────┘ └──────────────┘
            │              │              │
            └──────────────┼──────────────┘
                           ▼
                   Integration
                   ├── AIService
                   ├── Tests
                   └── Exports
```

---

## Task 3.1: Package Setup

**Files:**
- Create: `packages/ai-service/package.json`
- Create: `packages/ai-service/tsconfig.json`
- Create: `packages/ai-service/src/index.ts`

- [ ] **Step 1: Create ai-service package.json**

```json
{
  "name": "@mudnd/ai-service",
  "version": "0.1.0",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsup src/index.ts --format esm,cjs --dts",
    "test": "vitest run",
    "clean": "rm -rf dist"
  },
  "dependencies": {
    "@mudnd/shared": "workspace:*"
  },
  "devDependencies": {
    "tsup": "^8.0.0",
    "typescript": "^5.3.0",
    "vitest": "^1.2.0"
  }
}
```

- [ ] **Step 2: Create ai-service tsconfig.json**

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

- [ ] **Step 3: Create empty index.ts**

```typescript
// AI Service - Ollama integration for content generation
export {};
```

- [ ] **Step 4: Commit**

```bash
git add packages/ai-service/
git commit -m "chore(ai-service): initialize package structure"
```

---

## Task 3.2: OllamaClient

**Files:**
- Create: `packages/ai-service/src/client/OllamaClient.ts`
- Create: `packages/ai-service/src/client/OllamaClient.test.ts`

**Requirements:**
- HTTP client for Ollama API (localhost:11434)
- Support generate, chat, and embedding endpoints
- Streaming support for long responses
- Error handling with retry logic
- Configurable timeout and model selection

**API:**
```typescript
interface OllamaClientOptions {
  host?: string;  // default: http://localhost:11434
  timeout?: number;  // default: 60000
  retries?: number;  // default: 2
}

interface GenerateRequest {
  model: string;
  prompt: string;
  system?: string;
  context?: number[];
  stream?: boolean;
}

interface GenerateResponse {
  model: string;
  response: string;
  done: boolean;
  context: number[];
}

interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

class OllamaClient {
  constructor(options?: OllamaClientOptions);
  generate(request: GenerateRequest): Promise<GenerateResponse>;
  chat(request: ChatRequest): Promise<ChatMessage>;
  isAvailable(): Promise<boolean>;
  listModels(): Promise<string[]>;
}
```

---

## Task 3.3: ModelSelector

**Files:**
- Create: `packages/ai-service/src/client/ModelSelector.ts`
- Create: `packages/ai-service/src/client/ModelSelector.test.ts`

**Requirements:**
- Map task types to appropriate models
- Support local (qwen) and cloud (glm) models
- Configurable model preferences
- Fallback models when preferred unavailable

**API:**
```typescript
type TaskType =
  | 'room-description'
  | 'npc-dialogue'
  | 'combat-narration'
  | 'quest-generation'
  | 'item-flavor'
  | 'validation';

interface ModelConfig {
  preferred: string;
  fallback?: string;
}

class ModelSelector {
  constructor(config?: Record<TaskType, ModelConfig>);
  selectModel(task: TaskType, availableModels?: string[]): string;
  setPreference(task: TaskType, model: string): void;
}
```

---

## Task 3.4: PromptBuilder

**Files:**
- Create: `packages/ai-service/src/client/PromptBuilder.ts`
- Create: `packages/ai-service/src/client/PromptBuilder.test.ts`

**Requirements:**
- Template-based prompt construction
- Variable interpolation
- System prompt management
- Few-shot example injection

**API:**
```typescript
interface PromptTemplate {
  id: string;
  system: string;
  template: string;
  examples?: FewShotExample[];
}

interface FewShotExample {
  input: Record<string, unknown>;
  output: string;
}

interface BuildPromptOptions {
  templateId: string;
  variables: Record<string, unknown>;
  includeExamples?: boolean;
  maxExamples?: number;
}

class PromptBuilder {
  constructor(templates: PromptTemplate[]);
  build(options: BuildPromptOptions): { system: string; prompt: string };
  addTemplate(template: PromptTemplate): void;
  getTemplate(id: string): PromptTemplate | undefined;
}
```

---

## Task 3.5: Prompt Templates

**Files:**
- Create: `packages/ai-service/src/prompts/templates/room.ts`
- Create: `packages/ai-service/src/prompts/templates/npc.ts`
- Create: `packages/ai-service/src/prompts/templates/combat.ts`
- Create: `packages/ai-service/src/prompts/templates/quest.ts`
- Create: `packages/ai-service/src/prompts/templates/item.ts`
- Create: `packages/ai-service/src/prompts/templates/validation.ts`
- Create: `packages/ai-service/src/prompts/templates/index.ts`
- Create: `packages/ai-service/src/prompts/examples/` (few-shot examples)
- Create: `packages/ai-service/src/prompts/index.ts`

**Requirements:**
- Prompt templates for each task type
- Few-shot examples for quality
- Token-efficient formatting
- D&D-appropriate tone and style

---

## Task 3.6: RoomGenerator (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/generators/RoomGenerator.ts`
- Create: `packages/ai-service/src/generators/RoomGenerator.test.ts`

**Requirements:**
- Generate room descriptions from context
- Include sensory details (sight, sound, smell)
- Maintain tone consistency
- Support light/dark variations

**API:**
```typescript
interface RoomContext {
  name: string;
  type: 'tavern' | 'dungeon' | 'forest' | 'castle' | 'cave' | 'shop' | 'temple';
  atmosphere?: 'peaceful' | 'tense' | 'dangerous' | 'mysterious';
  time?: 'day' | 'night';
  items?: string[];
  npcs?: string[];
  exits?: string[];
}

class RoomGenerator {
  constructor(client: OllamaClient, builder: PromptBuilder);
  generate(context: RoomContext): Promise<string>;
}
```

---

## Task 3.7: NPCGenerator (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/generators/NPCGenerator.ts`
- Create: `packages/ai-service/src/generators/NPCGenerator.test.ts`

**Requirements:**
- Generate NPC personalities
- Generate dialogue responses
- Support different NPC types (merchant, quest-giver, enemy)
- Maintain character consistency

**API:**
```typescript
interface NPCContext {
  name: string;
  race: string;
  role: 'merchant' | 'quest-giver' | 'enemy' | 'neutral';
  personality?: string;
  mood?: 'friendly' | 'neutral' | 'hostile';
  currentLocation?: string;
  questContext?: string;
}

interface NPCDialogueOptions {
  npc: NPCContext;
  playerInput: string;
  conversationHistory?: ChatMessage[];
}

class NPCGenerator {
  constructor(client: OllamaClient, builder: PromptBuilder);
  generatePersonality(context: NPCContext): Promise<string>;
  generateDialogue(options: NPCDialogueOptions): Promise<string>;
}
```

---

## Task 3.8: QuestGenerator (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/generators/QuestGenerator.ts`
- Create: `packages/ai-service/src/generators/QuestGenerator.test.ts`

**Requirements:**
- Generate quest hooks and objectives
- Support quest types (fetch, kill, escort, explore)
- Generate rewards appropriate to level
- Create quest narrative

**API:**
```typescript
interface QuestContext {
  type: 'fetch' | 'kill' | 'escort' | 'explore' | 'rescue' | 'defend';
  level: number;
  location?: string;
  npcs?: string[];
  items?: string[];
}

interface QuestData {
  title: string;
  description: string;
  objectives: string[];
  rewards: { xp: number; gold: number; items?: string[] };
  giver?: string;
}

class QuestGenerator {
  constructor(client: OllamaClient, builder: PromptBuilder);
  generate(context: QuestContext): Promise<QuestData>;
}
```

---

## Task 3.9: ItemGenerator (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/generators/ItemGenerator.ts`
- Create: `packages/ai-service/src/generators/ItemGenerator.test.ts`

**Requirements:**
- Generate item flavor text
- Support item types (weapon, armor, potion, scroll, misc)
- Generate magical properties
- Create item descriptions

**API:**
```typescript
interface ItemContext {
  name: string;
  type: 'weapon' | 'armor' | 'potion' | 'scroll' | 'misc';
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  magical?: boolean;
  level?: number;
}

class ItemGenerator {
  constructor(client: OllamaClient, builder: PromptBuilder);
  generateFlavor(context: ItemContext): Promise<string>;
  generateDescription(context: ItemContext): Promise<string>;
}
```

---

## Task 3.10: DMNarrator (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/agents/DMNarrator.ts`
- Create: `packages/ai-service/src/agents/DMNarrator.test.ts`

**Requirements:**
- Narrate combat actions
- Describe skill check results
- Set scene atmosphere
- Maintain dramatic tension

**API:**
```typescript
interface CombatNarration {
  action: 'attack' | 'damage' | 'miss' | 'critical' | 'death';
  attacker: string;
  target: string;
  weapon?: string;
  damage?: number;
  result?: 'hit' | 'miss' | 'critical';
}

interface SkillCheckNarration {
  skill: string;
  character: string;
  roll: number;
  dc: number;
  success: boolean;
}

class DMNarrator {
  constructor(client: OllamaClient, builder: PromptBuilder);
  narrateCombat(state: CombatNarration): Promise<string>;
  narrateSkillCheck(state: SkillCheckNarration): Promise<string>;
  narrateScene(context: RoomContext): Promise<string>;
}
```

---

## Task 3.11: NPCActor (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/agents/NPCActor.ts`
- Create: `packages/ai-service/src/agents/NPCActor.test.ts`

**Requirements:**
- Act as NPC in dialogue
- Maintain character voice
- React to player actions
- Advance plot through dialogue

**API:**
```typescript
interface NPCActorOptions {
  npc: NPCContext;
  conversationHistory: ChatMessage[];
  worldContext?: string;
}

class NPCActor {
  constructor(client: OllamaClient, builder: PromptBuilder);
  respond(playerInput: string, options: NPCActorOptions): Promise<string>;
  initializeDialogue(npc: NPCContext): Promise<string>;
}
```

---

## Task 3.12: WorldBuilder (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/agents/WorldBuilder.ts`
- Create: `packages/ai-service/src/agents/WorldBuilder.test.ts`

**Requirements:**
- Generate world content on-demand
- Create connected regions
- Maintain world consistency
- Generate random encounters

**API:**
```typescript
interface WorldContext {
  theme: 'fantasy' | 'horror' | 'sci-fi';
  regions?: string[];
  level?: number;
}

interface RegionData {
  name: string;
  description: string;
  locations: string[];
  encounters: string[];
}

class WorldBuilder {
  constructor(client: OllamaClient, builder: PromptBuilder);
  generateRegion(context: WorldContext): Promise<RegionData>;
  generateEncounter(level: number, terrain: string): Promise<string>;
  generateLocation(regionName: string): Promise<string>;
}
```

---

## Task 3.13: CoherenceAgent (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/validators/CoherenceAgent.ts`
- Create: `packages/ai-service/src/validators/CoherenceAgent.test.ts`

**Requirements:**
- Check story continuity
- Validate NPC consistency
- Detect contradictions
- Track world state changes

**API:**
```typescript
interface CoherenceCheck {
  content: string;
  worldState: Record<string, unknown>;
  recentEvents?: string[];
}

interface ValidationResult {
  approved: boolean;
  issues: ValidationIssue[];
  suggestions: string[];
}

interface ValidationIssue {
  type: 'contradiction' | 'inconsistency' | 'missing-context';
  description: string;
  severity: 'error' | 'warning' | 'info';
}

class CoherenceAgent {
  constructor(client: OllamaClient, builder: PromptBuilder);
  validate(check: CoherenceCheck): Promise<ValidationResult>;
  suggestFixes(issues: ValidationIssue[]): Promise<string[]>;
}
```

---

## Task 3.14: QualityAgent (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/validators/QualityAgent.ts`
- Create: `packages/ai-service/src/validators/QualityAgent.test.ts`

**Requirements:**
- Check output quality
- Validate appropriate content
- Check grammar and style
- Ensure D&D tone

**API:**
```typescript
interface QualityCheck {
  content: string;
  type: 'room' | 'npc' | 'quest' | 'item' | 'narration';
  minQuality?: 'low' | 'medium' | 'high';
}

class QualityAgent {
  constructor(client: OllamaClient, builder: PromptBuilder);
  validate(check: QualityCheck): Promise<ValidationResult>;
  scoreQuality(content: string): Promise<number>;
}
```

---

## Task 3.15: RulesAgent (PARALLEL)

**Files:**
- Create: `packages/ai-service/src/validators/RulesAgent.ts`
- Create: `packages/ai-service/src/validators/RulesAgent.test.ts`

**Requirements:**
- Validate D&D 5e rules compliance
- Check combat mechanics
- Validate spell usage
- Verify item properties

**API:**
```typescript
interface RulesCheck {
  content: string;
  type: 'combat' | 'spell' | 'item' | 'skill';
  context?: Record<string, unknown>;
}

class RulesAgent {
  constructor(client: OllamaClient, builder: PromptBuilder);
  validate(check: RulesCheck): Promise<ValidationResult>;
  explainRule(issue: ValidationIssue): Promise<string>;
}
```

---

## Task 3.16: AIService Integration

**Files:**
- Create: `packages/ai-service/src/AIService.ts`
- Create: `packages/ai-service/src/AIService.test.ts`
- Update: `packages/ai-service/src/index.ts`

**Requirements:**
- Combine all components into unified API
- Support dependency injection for testing
- Configuration management
- Error handling and logging

**API:**
```typescript
interface AIServiceOptions {
  ollamaHost?: string;
  modelConfig?: Record<TaskType, ModelConfig>;
  enableValidation?: boolean;
}

class AIService {
  constructor(options?: AIServiceOptions);

  // Generators
  generateRoom(context: RoomContext): Promise<string>;
  generateNPCDialogue(options: NPCDialogueOptions): Promise<string>;
  generateQuest(context: QuestContext): Promise<QuestData>;
  generateItemFlavor(context: ItemContext): Promise<string>;

  // Agents
  narrateCombat(state: CombatNarration): Promise<string>;
  narrateSkillCheck(state: SkillCheckNarration): Promise<string>;

  // Validators
  validateContent(check: CoherenceCheck | QualityCheck | RulesCheck): Promise<ValidationResult>;

  // Utility
  isAvailable(): Promise<boolean>;
}
```

---

## Task 3.17: Integration Tests

**Files:**
- Create: `tests/integration/ai/mock-ollama.test.ts`
- Create: `tests/integration/ai/generators.test.ts`
- Create: `tests/integration/ai/validators.test.ts`

**Requirements:**
- Mock Ollama responses for testing
- Test generator outputs match expected patterns
- Test validator rejection of bad content
- End-to-end AIService tests

---

## Plan Complete

**Parallelization:**
- **Foundation (Tasks 3.1-3.5)**: Sequential, ~30 min
- **Wave 2 (Tasks 3.6-3.15)**: 10 parallel tasks after foundation
- **Integration (Tasks 3.16-3.17)**: After all generators/agents/validators

**Estimated Time:**
- Foundation: 4 tasks sequential
- Generators/Agents/Validators: 10 parallel tasks
- Integration: 2 tasks sequential