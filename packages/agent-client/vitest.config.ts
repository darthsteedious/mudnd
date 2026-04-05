import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts']
    }
  },
  resolve: {
    alias: {
      '@mudnd/shared': resolve(__dirname, '../shared/src/index.ts'),
      '@mudnd/core-engine': resolve(__dirname, '../core-engine/src/index.ts'),
      '@mudnd/dnd-engine': resolve(__dirname, '../dnd-engine/src/index.ts'),
      '@mudnd/ai-service': resolve(__dirname, '../ai-service/src/index.ts'),
    }
  }
});