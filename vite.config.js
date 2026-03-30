import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // In dev, /api/* is forwarded to the Express server on :3001
      "/api": { target: "http://localhost:3001", changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('@react-three/fiber') || id.includes('@react-three/drei') || id.includes('three')) {
            return 'three-stack'
          }
          if (id.includes('@google/generative-ai')) {
            return 'genai-stack'
          }
          if (id.includes('react') || id.includes('scheduler')) {
            return 'react-stack'
          }
          return 'vendor'
        },
      },
    },
  },
})
