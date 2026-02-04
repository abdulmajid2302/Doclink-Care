import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-pdf': ['jspdf', 'jspdf-autotable', 'html2canvas'],
          'vendor-mapbox': ['mapbox-gl'],
          'vendor-mapbox-search': ['@mapbox/search-js-react'],
          'vendor-recharts': ['recharts'],
          'vendor-ui': ['lucide-react', 'react-hot-toast'],
          'vendor-utils': ['axios']
        }
      }
    },
    chunkSizeWarningLimit: 2000,
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://doclink-v37l.onrender.com',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
