import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import pkg from './package.json';

// Override only for the second real bundle built by the update regression test.
const release = {
  version: process.env.FORJA_RELEASE_VERSION || pkg.version,
  build: String(Date.now()),
};

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  define: {
    __APP_VERSION__: JSON.stringify(release.version),
    __BUILD_ID__: JSON.stringify(release.build),
  },
  plugins: [
    react(),
    tailwind(),
    {
      name: 'forja-release',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'app-version.json',
          source: JSON.stringify(release),
        });
      },
    },
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
  },
});
