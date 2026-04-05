# AI Prompts Engineering Guide

This document describes the prompt engineering approach for the AI-Powered D&D MUD, including model selection, template structure, and validation strategies.

## Model Selection

### Task-Based Model Assignment

Different AI tasks require different capabilities. We optimize for both quality and speed:

| Task | Model | Reason |
|------|-------|--------|
| Room descriptions | qwen3.5:9b (local) | Fast, sufficient for descriptions |
| NPC dialogue | qwen3.5:27b (local) | Better context understanding |
| DM narration | glm-5:cloud | Best narrative quality |
| Quest generation | qwen3.5:9b (local) | Quick generation |
| Validation | qwen3.5:9b (local) | Quick rule checks |
| Combat narration | glm-5:cloud | Dramatic storytelling |

### Local vs Cloud Models

- **Local models (Ollama)**: Used for high-frequency, low-stakes generation
- **Cloud models**: Used for critical narrative moments

## Prompt Templates

### Room Description Template

```typescript
export const ROOM_DESCRIPTION_TEMPLATE = \`
You are describing a room in a fantasy world. Be evocative but concise.

Room Name: {{name}}
Type: {{type}} (indoor/outdoor)
Atmosphere: {{atmosphere}}
Features: {{features}}
NPCs Present: {{npcs}}

Describe this room in 2-3 sentences. Keep it under 100 words.
\`;
```

### NPC Dialogue Template

```typescript
export const NPC_DIALOGUE_TEMPLATE = \`
You are roleplaying as {{npcName}}, a {{npcRole}}.

Personality: {{personality}}
Current Mood: {{mood}}
Knowledge: {{knowledge}}

Player says: "{{playerInput}}"

Respond as {{npcName}} would. Stay in character. Keep responses under 50 words.
\`;
```

### Combat Narration Template

```typescript
export const COMBAT_NARRATION_TEMPLATE = \`
You are a Dungeon Master narrating combat.

Attacker: {{attacker}}
Target: {{target}}
Action: {{action}}
Roll Result: {{roll}} (DC: {{dc}})
Outcome: {{outcome}}

Narrate this combat action in 1-2 sentences.
\`;
```

## Guard-rail Agents

### Validation Pipeline

Content flows through multiple validation agents:

1. **CoherenceAgent** - Story continuity and logical consistency
2. **QualityAgent** - Grammar, tone, and clarity
3. **RulesAgent** - D&D 5e rules compliance
4. **StoryArcAgent** - Narrative arc consistency
5. **ToneAgent** - Campaign tone matching
6. **CharacterAgent** - Character behavior consistency
7. **WorldStateAgent** - World state coherence

## Fallback Strategies

### When AI is Unavailable

```typescript
export const FALLBACK_DESCRIPTIONS = {
  room: {
    indoor: "A dimly lit room with stone walls.",
    outdoor: "An open area under the sky.",
    cave: "A dark cavern with cold, damp air.",
    tavern: "A warm gathering place.",
  },
  combat: {
    hit: "{{attacker}} strikes {{target}}! ({{damage}} damage)",
    miss: "{{attacker}}'s attack misses {{target}}!",
    critical: "Critical hit! {{attacker}} lands a devastating blow!",
  },
  npc: {
    greeting: "Hello there, traveler.",
    farewell: "Safe travels.",
    unknown: "I don't know anything about that.",
  }
};
```

## Prompt Engineering Best Practices

1. **Be Specific About Output Format** - Define exact format requirements
2. **Provide Context** - Include relevant background information
3. **Use Examples (Few-Shot)** - Show example inputs/outputs
4. **Constrain Output Size** - Limit word counts explicitly
5. **Temperature Settings** - Lower for factual, higher for creative

## See Also

- [Architecture Documentation](./architecture.md)
- [D&D Rules Reference](./dnd-rules.md)
- [CLAUDE.md](../CLAUDE.md)
