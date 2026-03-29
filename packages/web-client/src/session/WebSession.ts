import { Game, CommandResult } from '@mudnd/core-engine';

export class WebSession {
  readonly id: string;
  readonly game: Game;
  connected: boolean = true;

  constructor(id: string, game: Game) {
    this.id = id;
    this.game = game;
  }

  handleCommand(input: string): CommandResult {
    return this.game.processCommand(input);
  }

  disconnect(): void {
    this.connected = false;
  }

  getWelcomeMessage(): string {
    return [
      '',
      '╔═══════════════════════════════════════════════════╗',
      '║     Welcome to MUDND - AI-Powered D&D MUD         ║',
      '╚═══════════════════════════════════════════════════╝',
      '',
      'Type "help" for a list of commands.',
      'Type "look" to see your surroundings.',
      ''
    ].join('\n');
  }
}