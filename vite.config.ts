import { defineConfig } from 'vite';

// VITE_BASE is set in the GitHub Pages workflow, for example "/repo-name/".
// Locally it defaults to "/".
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
