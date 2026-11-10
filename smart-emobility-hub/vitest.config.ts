import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/services/**', 'src/store/**', 'src/utils/**'],
      exclude: ['src/data/**', 'src/tests/**'],
    },
  },
});
