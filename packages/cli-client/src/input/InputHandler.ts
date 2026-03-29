type CommandCallback = (command: string) => void;

export class InputHandler {
  private callbacks: CommandCallback[] = [];

  onCommand(callback: CommandCallback): void {
    this.callbacks.push(callback);
  }

  handleLine(input: string): void {
    const trimmed = input.trim();

    if (trimmed === '') {
      return;
    }

    this.callbacks.forEach(cb => cb(trimmed));
  }

  createReadlineHandler(): (input: string) => void {
    return (input: string) => {
      this.handleLine(input);
    };
  }
}