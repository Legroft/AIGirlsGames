import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        starParadise: fileURLToPath(new URL('./index.html', import.meta.url)),
        inflatableCastle: fileURLToPath(new URL('./castle/index.html', import.meta.url)),
      },
    },
  },
});
