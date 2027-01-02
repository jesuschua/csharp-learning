import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/csharp-learning/',
  plugins: [react()],
  server: {
    proxy: {
      '/greet': 'http://localhost:5010',
      '/text-art': 'http://localhost:5010',
      '/isprime': 'http://localhost:5010',
      '/prime-factors': 'http://localhost:5010',
      '/prime-explorer': 'http://localhost:5010',
      '/fourier-analysis': 'http://localhost:5010'
    },
  },
})
