import { describe, it, expect, vi } from 'vitest';
import { InputHandler } from './InputHandler';

describe('InputHandler', () => {
  it('should emit command when line received', async () => {
    const handler = new InputHandler();
    const callback = vi.fn();

    handler.onCommand(callback);
    handler.handleLine('look');

    expect(callback).toHaveBeenCalledWith('look');
  });

  it('should trim whitespace from input', async () => {
    const handler = new InputHandler();
    const callback = vi.fn();

    handler.onCommand(callback);
    handler.handleLine('  look  ');

    expect(callback).toHaveBeenCalledWith('look');
  });

  it('should ignore empty input', async () => {
    const handler = new InputHandler();
    const callback = vi.fn();

    handler.onCommand(callback);
    handler.handleLine('');
    handler.handleLine('   ');

    expect(callback).not.toHaveBeenCalled();
  });
});