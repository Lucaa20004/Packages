/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The backend runs on this computer at port 8080. Every /api call made by the
// browser (also from a phone on the same Wi-Fi) is forwarded there.
const backend = 'http://127.0.0.1:8080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // listen on the local network so phones can open the app
    port: 5173,
    strictPort: true,
    proxy: { '/api': backend },
  },
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: { '/api': backend },
  },
  test: {
    environment: 'node',
  },
})
