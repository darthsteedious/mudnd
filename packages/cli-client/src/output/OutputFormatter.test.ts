import { describe, it, expect } from 'vitest';
import { OutputFormatter } from './OutputFormatter';

describe('OutputFormatter', () => {
  it('should format plain text', () => {
    const formatter = new OutputFormatter();
    const result = formatter.format('Hello world');

    expect(result).toBe('Hello world');
  });

  it('should format bold text with markdown', () => {
    const formatter = new OutputFormatter();
    const result = formatter.format('**Bold text**');

    expect(result).toContain('\x1b[1m');
    expect(result).toContain('Bold text');
  });

  it('should format multiple lines', () => {
    const formatter = new OutputFormatter();
    const result = formatter.format('Line 1\nLine 2\nLine 3');

    expect(result).toBe('Line 1\nLine 2\nLine 3');
  });
});