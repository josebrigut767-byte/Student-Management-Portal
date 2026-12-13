import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  envDir: '..', // read the single .env from the project root
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:5000' },
  },
});
