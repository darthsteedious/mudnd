import * as readline from 'readline';
import { Game } from '@mudnd/core-engine';
import { OutputFormatter } from '../output/OutputFormatter';
import { InputHandler } from '../input/InputHandler';

export class CLISession {
  private readonly game: Game;
  private readonly formatter: OutputFormatter;
  private readonly inputHandler: InputHandler;
  private rl: readline.Interface | null = null;
  private running = false;

  constructor(game: Game) {
    this.game = game;
    this.formatter = new OutputFormatter();
    this.inputHandler = new InputHandler();

    this.inputHandler.onCommand(this.handleCommand.bind(this));
  }

  start(): void {
    this.running = true;

    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '> '
    });

    this.rl.on('line', this.inputHandler.createReadlineHandler());
    this.rl.on('close', this.handleClose.bind(this));

    this.displayWelcome();
    this.displayPrompt();
  }

  stop(): void {
    this.running = false;
    if (this.rl) {
      this.rl.close();
    }
  }

  private displayWelcome(): void {
    const lines = [
      '',
      '===============================================',
      '     Welcome to MUDND - AI-Powered D&D MUD     ',
      '===============================================',
      '',
      'Type "help" for a list of commands.',
      'Type "look" to see your surroundings.',
      ''
    ];

    lines.forEach(line => console.log(this.formatter.formatInfo(line)));

    // Show initial room
    const result = this.game.processCommand('look');
    this.displayResult(result.message, result.success);
  }

  private displayPrompt(): void {
    if (this.rl && this.running) {
      this.rl.prompt();
    }
  }

  private handleCommand(command: string): void {
    const result = this.game.processCommand(command);
    this.displayResult(result.message, result.success);

    if (this.game.state === 'menu' || command === 'quit') {
      this.stop();
      return;
    }

    this.displayPrompt();
  }

  private displayResult(message: string, success: boolean): void {
    const formatted = this.formatter.format(message);
    const lines = formatted.split('\n');

    lines.forEach(line => {
      console.log(success ? line : this.formatter.formatError(line));
    });

    console.log('');
  }

  private handleClose(): void {
    console.log(this.formatter.formatInfo('\nGoodbye, adventurer!'));
    this.running = false;
  }
}