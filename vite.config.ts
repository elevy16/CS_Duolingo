import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  test: { css: true },
  base: loadEnv(mode, '.', '').VITE_BASE ?? '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'CS Duolingo',
        short_name: 'CS Duolingo',
        description:
          'Learn computer science in small chunks: lessons, flashcards, practice, teach-backs, and spaced review.',
        theme_color: '#1b3a5c',
        background_color: '#e8eef5',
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
