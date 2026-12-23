import { defineConfig } from 'vite';
// Relative paths, so the built folder runs from any address.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 900, modulePreload: { polyfill: false } } });
