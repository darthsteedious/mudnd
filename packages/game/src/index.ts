/**
 * @mudnd/game - Main Game Package
 *
 * Wires together all game systems for a playable MUD experience.
 */

export { GameOrchestrator, type GameOptions, type GameSession, type GamePhase } from './GameOrchestrator';
export { CharacterCreator } from './character/CharacterCreator';
export type { CharacterCreationState } from './character/CharacterCreator';
export { GameStateStorage } from './storage/GameStateStorage';
export type { SavedGame, CharacterSaveData } from './storage/GameStateStorage';