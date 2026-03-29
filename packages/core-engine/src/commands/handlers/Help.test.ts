import { describe, it, expect } from 'vitest';
import { HelpHandler } from './Help';

describe('HelpHandler', () => {
  it('should show available commands', () => {
    const handler = new HelpHandler();
    const result = handler.execute();

    expect(result.success).toBe(true);
    expect(result.message).toContain('look');
    expect(result.message).toContain('go');
    expect(result.message).toContain('inventory');
    expect(result.message).toContain('say');
    expect(result.message).toContain('help');
    expect(result.message).toContain('quit');
  });

  it('should show command aliases', () => {
    const handler = new HelpHandler();
    const result = handler.execute();

    expect(result.message).toContain('n');
    expect(result.message).toContain('north');
  });
});