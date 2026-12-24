import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the built site works both at a domain root and under
// https://<user>.github.io/<repo>/ without further configuration.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1',
    watch: {
      // Research notes, generated data sources and test scripts are not part of the app bundle;
      // watching them makes the dev server reload while data is being edited.
      ignored: ['**/research/**', '**/scripts/**', '**/data-src/**', '**/tests/**', '**/dist/**'],
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
} as never)
