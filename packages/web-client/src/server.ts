import { Server } from './server/Server';

async function main() {
  const server = new Server({ port: 6104 });
  await server.start();
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});