import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // The components under test are DOM components, so they need a DOM.
    environment: 'jsdom',
    environmentOptions: {
      // jsdom refuses localStorage on an opaque origin, which the default
      // about:blank document is. The app caches the signed-in user there, so
      // without a real URL every page under test throws on first render.
      jsdom: { url: 'http://localhost:5173' },
    },
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // Vitest globals stay off: every test imports what it uses, so a reader
    // can see where `expect` comes from.
    globals: false,
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // Entry points and type-only modules have no behaviour to cover.
      exclude: ['src/main.tsx', 'src/lib/types.ts', 'src/components/icons.tsx'],
    },
  },
  server: {
    port: 5173,
    // Proxying /api in dev means the frontend uses same-origin URLs and we
    // never have to think about CORS or environment switching in client code.
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
