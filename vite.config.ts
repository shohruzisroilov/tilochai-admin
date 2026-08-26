import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';


/**
 * Fails the build when a production bundle has no backend URL.
 *
 * Without this the app fell back to a hardcoded host at runtime, so a build with a
 * missing VITE_API_URL shipped and silently talked to the wrong backend. Catching it
 * here means the mistake never reaches a deploy.
 */
function requireApiUrl(): Plugin {
  return {
    name: 'require-api-url',
    apply: 'build',
    config(_config, { mode }) {
      if (mode !== 'production') return;
      const url = process.env.VITE_API_URL ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL;
      if (!url || !url.trim()) {
        throw new Error(
          'VITE_API_URL is required for a production build. ' +
            'Set it in .env or in the deployment environment.'
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [requireApiUrl(), react()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-icons': ['lucide-react'],
          'vendor-editor': ['react-quill-new'],
          'vendor-utils': ['axios', 'zustand', '@tanstack/react-query'],
        },
      },
    },
  },
});
