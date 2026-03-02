/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Crowe.Weather.Frontend/vite.config.ts
  server: {
    port: Number(process.env.PORT) || 5102,
    proxy: {
      // The server (WeatherCrowe.Server) listens on ports defined in
      // WeatherCrowe.Server/Properties/launchSettings.json. Use the
      // HTTPS applicationUrl (7228) so the Vite proxy forwards API calls
      // (including SSE) to the correct backend port.
      '/api': {
        target: 'https://localhost:7001/',
        changeOrigin: true,
        secure: false,
      },
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: 'src/test/setup.ts',
  },
})
