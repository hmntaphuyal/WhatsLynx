import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  root: '.',
  base: './',
  build: {
    outDir: 'dist-renderer',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'index.html'),
        settings: path.resolve(__dirname, 'src/renderer/settings/index.html'),
        about: path.resolve(__dirname, 'src/renderer/about/index.html')
      }
    }
  },
  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1'
  }
});
