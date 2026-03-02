import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Crowe.Weather.Frontend/vite.config.ts
server: {
  port: 5102,
  proxy: {
    // ...existing entries...
    '/api/db': {
      target: 'http://localhost:5100',
      changeOrigin: true,
      secure: false,
    }
  }
}
})
