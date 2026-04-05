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
  | 'examine'
  | 'wait'
  | 'say'
  | 'talk'
  | 'attack'
  | 'use'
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