import { Player } from './Player';

export class Session {
  readonly id: string;
  readonly player: Player;
  readonly startedAt: Date;
  readonly commandHistory: string[] = [];

  constructor(player: Player) {
    this.id = this.generateSessionId();
    this.player = player;
    this.startedAt = new Date();
  }

  addCommand(command: string): void {
    this.commandHistory.push(command);
  }

  getLastCommands(count: number): string[] {
    return this.commandHistory.slice(-count);
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }
}