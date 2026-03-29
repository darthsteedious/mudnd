import { Chalk } from 'chalk';

// Create chalk instance with forced color support for consistent output
const chalk = new Chalk({ level: 1 });

export class OutputFormatter {
  format(text: string): string {
    let result = text;

    // Bold: **text** (must process before italic to avoid conflict)
    result = result.replace(/\*\*(.+?)\*\*/g, (_, content) => chalk.bold(content));

    // Italic: *text* (but not ** which is bold)
    result = result.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, (_, content) => chalk.italic(content));

    return result;
  }

  formatError(text: string): string {
    return chalk.red(text);
  }

  formatSuccess(text: string): string {
    return chalk.green(text);
  }

  formatInfo(text: string): string {
    return chalk.blue(text);
  }

  formatWarning(text: string): string {
    return chalk.yellow(text);
  }
}