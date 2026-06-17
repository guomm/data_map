import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://127.0.0.1:8000',
      '/tables': 'http://127.0.0.1:8000',
      '/metadata-sync': 'http://127.0.0.1:8000',
      '/table-requests': 'http://127.0.0.1:8000',
      '/lineage': 'http://127.0.0.1:8000',
      '/background-jobs': 'http://127.0.0.1:8000',
      '/job-schedules': 'http://127.0.0.1:8000',
      '/data-sources': 'http://127.0.0.1:8000'
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts']
  }
});
