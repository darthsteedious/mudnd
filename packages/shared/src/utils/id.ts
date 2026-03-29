export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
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