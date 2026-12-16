import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

// Collect all HTML files in the project root as Vite entry points
const htmlEntries = fs.readdirSync('.')
  .filter(f => f.endsWith('.html'))
  .map(f => path.resolve(f));

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: htmlEntries,
    },
  },
});
