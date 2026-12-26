import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },
  // Vary: Origin によるプリキャッシュと再読み込みの不一致を防ぐ。
  preview: { port: 3000, strictPort: true, cors: false },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'dexie', test: /[\\/]node_modules[\\/]dexie[\\/]/ }],
        },
      },
    },
  },
});
