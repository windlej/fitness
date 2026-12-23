import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the app from /<repo-name>/. The deploy workflow sets
// BASE_PATH from the repository name; locally it falls back to /fitness/.
const base = process.env.BASE_PATH ?? '/fitness/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['icons/*'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,txt}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'fitness',
        short_name: 'fitness',
        description: 'A calm, coached strength plan you can do at home.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#D3E9F7',
        theme_color: '#D3E9F7',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ],
  test: { include: ['tests/**/*.test.ts'], environment: 'node' }
});
