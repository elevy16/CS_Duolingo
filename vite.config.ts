import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const BUILD_ID = new Date().toISOString();

export default defineConfig(({ mode }) => ({
  test: { css: true },
  // Build stamp shown in the menu so it is obvious which version is
  // actually running after an update. The same id is emitted as
  // version.json so a running app can fetch it from the network and
  // compare, instead of trusting a possibly stale service-worker
  // update check to declare it up to date.
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  base: loadEnv(mode, '.', '').VITE_BASE ?? '/',
  plugins: [
    {
      name: 'emit-version-manifest',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ buildId: BUILD_ID }),
        });
      },
    },
    react(),
    VitePWA({
      // Prompt, not autoUpdate: the app registers the worker itself
      // (UpdateBanner) with updateViaCache:'none' and active
      // foreground checks, then offers a tap-to-refresh banner.
      // autoUpdate silently swapped workers only when iOS happened
      // to check, which meant many close/reopen cycles on the old
      // version. clientsClaim lets the new worker take over the
      // moment she taps refresh; skipWaiting stays off so a new
      // version never yanks the page mid-lesson.
      registerType: 'prompt',
      injectRegister: false,
      workbox: {
        clientsClaim: true,
        skipWaiting: false,
        cleanupOutdatedCaches: true,
      },
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'CS Duolingo',
        short_name: 'CS Duolingo',
        description:
          'Learn computer science in small chunks: lessons, flashcards, practice, teach-backs, and spaced review.',
        theme_color: '#1b3a5c',
        background_color: '#dbe4f0',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
}));
