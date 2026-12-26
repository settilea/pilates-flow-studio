import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: rootDir,
  plugins: [react()],
  test: {
    root: rootDir,
    environment: 'jsdom',
    globals: true,
    setupFiles: [path.resolve(rootDir, 'src/test/setup.ts')],
    exclude: ['node_modules/**', 'dist/**', 'e2e/**'],
  },
});
