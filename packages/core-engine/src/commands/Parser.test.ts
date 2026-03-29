import { describe, it, expect } from 'vitest';
import { Parser } from './Parser';

describe('Parser', () => {
  it('should parse simple command', () => {
    const parser = new Parser();
    const command = parser.parse('look');

    expect(command.type).toBe('look');
    expect(command.args).toEqual([]);
    expect(command.raw).toBe('look');
  });

  it('should parse command with arguments', () => {
    const parser = new Parser();
    const command = parser.parse('go north');

    expect(command.type).toBe('move');
    expect(command.args).toEqual(['north']);
    expect(command.raw).toBe('go north');
  });

  it('should handle extra whitespace', () => {
    const parser = new Parser();
    const command = parser.parse('  look   around  ');

    expect(command.type).toBe('look');
    expect(command.args).toEqual(['around']);
  });

  it('should be case-insensitive', () => {
    const parser = new Parser();
    const command = parser.parse('LOOK NORTH');

    expect(command.type).toBe('look');
    expect(command.args).toEqual(['north']);
  });

  it('should parse say command with message', () => {
    const parser = new Parser();
    const command = parser.parse('say Hello everyone!');

    expect(command.type).toBe('say');
    expect(command.args).toEqual(['Hello everyone!']);
  });

  it('should return unknown for unrecognized commands', () => {
    const parser = new Parser();
    const command = parser.parse('dance');

    expect(command.type).toBe('unknown');
    expect(command.raw).toBe('dance');
  });

  it('should handle aliases', () => {
    const parser = new Parser();

    expect(parser.parse('n').type).toBe('move');
    expect(parser.parse('n').args).toEqual(['north']);
    expect(parser.parse('l').type).toBe('look');
    expect(parser.parse('i').type).toBe('inventory');
  });
});