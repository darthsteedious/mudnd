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