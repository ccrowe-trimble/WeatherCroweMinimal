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
    '/api/sse/weather': {
      target: 'https://localhost:5001/',
      changeOrigin: true,
      secure: false,
    }
  }
}
})
