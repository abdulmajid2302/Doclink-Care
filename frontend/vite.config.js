import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    cssMinify: true,
    rollupOptions: {
      maxParallelFileOps: 2,
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-pdf': ['jspdf', 'jspdf-autotable'],
          'vendor-recharts': ['recharts'],
          'vendor-ui': ['lucide-react', 'react-hot-toast'],
          'vendor-utils': ['axios']
        }
      }
    },
    chunkSizeWarningLimit: 2000,
  },
  server: {
    // Firebase Phone Auth no longer accepts requests from a "localhost" origin
    // (auth/invalid-app-credential). Serve on 127.0.0.1 and open the app at
    // http://127.0.0.1:5173 — also add 127.0.0.1 to Firebase authorized domains.
    host: 'localhost',
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
