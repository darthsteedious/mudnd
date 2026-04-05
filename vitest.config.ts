import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/*/src/**/*.test.ts', 'tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['packages/*/src/**/*.ts'],
      exclude: ['packages/*/src/**/*.test.ts']
    }
  },
  resolve: {
    alias: {
      '@mudnd/shared': resolve(__dirname, './packages/shared/src/index.ts'),
      '@mudnd/core-engine': resolve(__dirname, './packages/core-engine/src/index.ts'),
      '@mudnd/dnd-engine': resolve(__dirname, './packages/dnd-engine/src/index.ts'),
      '@mudnd/cli-client': resolve(__dirname, './packages/cli-client/src/index.ts'),
      '@mudnd/web-client': resolve(__dirname, './packages/web-client/src/index.ts'),
      '@mudnd/multiplayer': resolve(__dirname, './packages/multiplayer/src/index.ts'),
      '@mudnd/ai-service': resolve(__dirname, './packages/ai-service/src/index.ts'),
      '@mudnd/campaigns': resolve(__dirname, './packages/campaigns/src/index.ts')
    }
  }
});