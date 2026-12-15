import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxies /api requests during local development (`npm run dev`) to Express on port 5000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
});
