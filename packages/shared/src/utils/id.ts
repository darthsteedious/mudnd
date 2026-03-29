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