import type { CommandResult } from '@mudnd/shared';

export class HelpHandler {
  private readonly commands = [
    { name: 'look (l)', description: 'Look around the room. Usage: look, look <item>' },
    { name: 'go (n/s/e/w/u/d)', description: 'Move in a direction. Usage: go north, north, n' },
    { name: 'inventory (i)', description: 'View your inventory. Usage: inventory, i' },
    { name: 'take (get)', description: 'Pick up an item. Usage: take <item>' },
    { name: 'drop', description: 'Drop an item. Usage: drop <item>' },
    { name: 'say', description: 'Say something. Usage: say <message>' },
    { name: 'help (?)', description: 'Show this help. Usage: help, ?' },
    { name: 'quit (q)', description: 'Exit the game. Usage: quit, q' }
  ];

  execute(): CommandResult {
    const lines: string[] = ['**Available Commands:**', ''];

    for (const cmd of this.commands) {
      lines.push(`- **${cmd.name}**: ${cmd.description}`);
    }

    lines.push('');
    lines.push('Tip: You can use shortcuts like "n" for "go north".');

    return {
      success: true,
      message: lines.join('\n'),
      stateChanges: []
    };
  }
}