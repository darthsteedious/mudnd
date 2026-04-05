import type { Command, CommandType } from '@mudnd/shared';

export class Parser {
  private readonly aliases: Record<string, CommandType> = {
    n: 'move',
    s: 'move',
    e: 'move',
    w: 'move',
    u: 'move',
    d: 'move',
    l: 'look',
    i: 'inventory',
    inv: 'inventory',
    get: 'take',
    '?': 'help',
    q: 'quit'
  };

  private readonly commandMap: Record<string, CommandType> = {
    look: 'look',
    examine: 'examine',
    go: 'move',
    move: 'move',
    walk: 'move',
    north: 'move',
    south: 'move',
    east: 'move',
    west: 'move',
    up: 'move',
    down: 'move',
    inventory: 'inventory',
    take: 'take',
    get: 'take',
    drop: 'drop',
    wait: 'wait',
    rest: 'wait',
    say: 'say',
    talk: 'talk',
    speak: 'talk',
    attack: 'attack',
    hit: 'attack',
    kill: 'attack',
    use: 'use',
    help: 'help',
    quit: 'quit',
    exit: 'quit'
  };

  parse(input: string): Command {
    const trimmed = input.trim();
    const parts = trimmed.split(/\s+/);
    const firstWord = (parts[0] ?? '').toLowerCase();
    const rest = parts.slice(1);

    // Check aliases first
    let commandType = this.aliases[firstWord] ?? this.commandMap[firstWord] ?? 'unknown';

    // Handle direction aliases
    if (commandType === 'move' && rest.length === 0) {
      const directionMap: Record<string, string> = {
        n: 'north',
        s: 'south',
        e: 'east',
        w: 'west',
        u: 'up',
        d: 'down',
        north: 'north',
        south: 'south',
        east: 'east',
        west: 'west',
        up: 'up',
        down: 'down'
      };

      const direction = directionMap[firstWord] ?? firstWord;
      return {
        type: 'move',
        args: [direction],
        raw: input
      };
    }

    // Handle 'say' command - everything after 'say' is the message
    if (commandType === 'say') {
      const message = parts.slice(1).join(' ');
      return {
        type: 'say',
        args: [message],
        raw: input
      };
    }

    // Lowercase args for non-say commands
    const lowercasedRest = rest.map(arg => arg.toLowerCase());

    // Handle 'look' with target
    if (commandType === 'look' && lowercasedRest.length > 0) {
      return {
        type: 'look',
        args: lowercasedRest,
        raw: input
      };
    }

    return {
      type: commandType,
      args: lowercasedRest,
      raw: input
    };
  }
}