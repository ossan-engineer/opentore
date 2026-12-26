import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['{lib,src}/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['lib/model.ts', 'src/models/**/*.ts'],
      exclude: ['**/*.test.ts'],
      reporter: ['text', 'html'],
    },
  },
});
