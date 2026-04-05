import type { CommandResult, GameState } from '@mudnd/shared';
import { World } from '../world/World';
import { Player } from '../player/Player';
import { Parser } from '../commands/Parser';
import { LookHandler } from '../commands/handlers/Look';
import { MoveHandler } from '../commands/handlers/Move';
import { InventoryHandler } from '../commands/handlers/Inventory';
import { SayHandler } from '../commands/handlers/Say';
import { HelpHandler } from '../commands/handlers/Help';
import { TakeHandler } from '../commands/handlers/Take';
import { DropHandler } from '../commands/handlers/Drop';
import { ExamineHandler } from '../commands/handlers/Examine';
import { WaitHandler } from '../commands/handlers/Wait';
import { TalkHandler } from '../commands/handlers/Talk';
import { AttackHandler } from '../commands/handlers/Attack';
import { UseHandler } from '../commands/handlers/Use';

export class Game {
  readonly world: World;
  readonly player: Player;
  state: GameState;
  readonly commandHistory: string[] = [];

  private readonly parser: Parser;

  constructor(world: World, player: Player) {
    this.world = world;
    this.player = player;
    this.state = 'playing';
    this.parser = new Parser();
  }

  processCommand(input: string): CommandResult {
    this.commandHistory.push(input);

    const command = this.parser.parse(input);

    switch (command.type) {
      case 'look':
        return new LookHandler(this.world, this.player).execute();

      case 'move': {
        const direction = command.args[0] ?? '';
        return new MoveHandler(this.world, this.player).execute(direction);
      }

      case 'inventory':
        return new InventoryHandler(this.player).execute();

      case 'say': {
        const message = command.args.join(' ');
        return new SayHandler(this.player).execute(message);
      }

      case 'help':
        return new HelpHandler().execute();

      case 'take': {
        const itemName = command.args.join(' ');
        return new TakeHandler(this.world, this.player).execute(itemName);
      }

      case 'drop': {
        const itemName = command.args.join(' ');
        return new DropHandler(this.world, this.player).execute(itemName);
      }

      case 'examine': {
        const targetName = command.args.join(' ');
        return new ExamineHandler(this.world, this.player).execute(targetName);
      }

      case 'wait':
        return new WaitHandler().execute();

      case 'talk': {
        const npcName = command.args[0] ?? '';
        const topic = command.args.slice(1).join(' ') || undefined;
        return new TalkHandler(this.world, this.player).execute(npcName, topic);
      }

      case 'attack': {
        const targetName = command.args.join(' ');
        return new AttackHandler(this.world, this.player).execute(targetName);
      }

      case 'use': {
        const itemName = command.args[0] ?? '';
        const targetName = command.args.slice(1).join(' ') || undefined;
        return new UseHandler(this.world, this.player).execute(itemName, targetName);
      }

      case 'quit':
        this.state = 'menu';
        return {
          success: true,
          message: 'Goodbye!',
          stateChanges: []
        };

      default:
        return {
          success: false,
          message: `Unknown command: ${command.raw}. Type 'help' for available commands.`,
          stateChanges: []
        };
    }
  }

  start(): void {
    this.state = 'playing';
  }

  pause(): void {
    this.state = 'menu';
  }

  resume(): void {
    this.state = 'playing';
  }
}