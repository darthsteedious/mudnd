/**
 * Talk Handler - Initiates or continues dialogue with NPCs
 */

import type { CommandResult } from '@mudnd/shared';
import type { World } from '../../world/World';
import type { Player } from '../../player/Player';

export class TalkHandler {
  constructor(
    private readonly world: World,
    private readonly player: Player
  ) {}

  /**
   * Execute the talk command
   * @param npcName - Name or partial name of the NPC to talk to
   * @param topic - Optional topic to discuss
   */
  execute(npcName: string, topic?: string): CommandResult {
    const currentRoomId = this.player.currentRoomId;

    if (!currentRoomId) {
      return {
        success: false,
        message: 'You are nowhere.',
        stateChanges: []
      };
    }

    const room = this.world.getRoom(currentRoomId);

    if (!room) {
      return {
        success: false,
        message: `Room ${currentRoomId} does not exist.`,
        stateChanges: []
      };
    }

    // Find NPC in room
    const npc = this.findNPC(room, npcName);

    if (!npc) {
      return {
        success: false,
        message: `You don't see any ${npcName} here to talk to.`,
        stateChanges: []
      };
    }

    // Check if NPC has dialogue
    if (!npc.dialogue || npc.dialogue.length === 0) {
      return {
        success: true,
        message: `${npc.name} has nothing to say.`,
        stateChanges: []
      };
    }

    // If NPC is hostile, they might not want to talk
    if (npc.hostile) {
      return {
        success: false,
        message: `${npc.name} is hostile and refuses to talk.`,
        stateChanges: []
      };
    }

    // Return NPC dialogue
    if (topic) {
      // Topic-specific dialogue (future: could have topic-specific responses)
      const response = this.getTopicResponse(npc, topic);
      return {
        success: true,
        message: `${npc.name}: "${response}"`,
        stateChanges: [
          { type: 'npc:talked', payload: { npcId: npc.id, npcName: npc.name, topic } }
        ]
      };
    }

    // Default: return first dialogue line
    const firstDialogue = npc.dialogue[0];
    const availableTopics = npc.dialogue.length > 1
      ? `\n\nTopics: ${npc.dialogue.slice(1).join(', ')}`
      : '';

    return {
      success: true,
      message: `${npc.name}: "${firstDialogue}"${availableTopics}`,
      stateChanges: [
        { type: 'npc:talked', payload: { npcId: npc.id, npcName: npc.name } }
      ]
    };
  }

  /**
   * Find an NPC in the room by name (fuzzy match)
   */
  private findNPC(room: any, npcName: string): any | null {
    const searchName = npcName.toLowerCase().trim();

    // Exact match
    let found = room.npcs.find((n: any) => n.name.toLowerCase() === searchName);
    if (found) return found;

    // Partial match (NPC name contains search term)
    found = room.npcs.find((n: any) => n.name.toLowerCase().includes(searchName));
    if (found) return found;

    // Word match (any word in NPC name)
    const searchWords = searchName.split(/\s+/);
    for (const word of searchWords) {
      found = room.npcs.find((n: any) =>
        n.name.toLowerCase().split(/\s+/).includes(word)
      );
      if (found) return found;
    }

    return null;
  }

  /**
   * Get a response for a specific topic
   */
  private getTopicResponse(npc: any, topic: string): string {
    // For now, cycle through dialogue lines based on topic
    // Future: could have topic-specific responses from NPC data
    const topicIndex = npc.dialogue.findIndex((d: string) =>
      d.toLowerCase().includes(topic.toLowerCase())
    );

    if (topicIndex !== -1) {
      return npc.dialogue[topicIndex];
    }

    // Default: return random dialogue or first unused line
    const randomIndex = Math.floor(Math.random() * npc.dialogue.length);
    return npc.dialogue[randomIndex];
  }
}