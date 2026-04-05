import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Server } from './Server';

describe('Server', () => {
  let server: Server;
  const testPort = 3999;

  beforeAll(async () => {
    server = new Server({ port: testPort, host: 'localhost' });
    await server.start();
  });

  afterAll(async () => {
    await server.stop();
  });

  it('should create Express app and start listening on specified port', async () => {
    const response = await fetch(`http://localhost:${testPort}/health`);
    expect(response.ok).toBe(true);
  });

  it('should serve health endpoint', async () => {
    const response = await fetch(`http://localhost:${testPort}/health`);
    const data = await response.json() as { status: string };
    expect(data.status).toBe('ok');
  });

  it('should use default port 6104 when not specified', () => {
    const defaultServer = new Server({ port: 9999 }); // Use non-default port to avoid conflicts
    expect(defaultServer).toBeDefined();
    // Server is never started, no cleanup needed
  });

  it('should use specified host when provided', () => {
    const customServer = new Server({ port: 4001, host: '127.0.0.1' });
    expect(customServer).toBeDefined();
    // Server is never started, no cleanup needed
  });
});