import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: { build: { minify: true, externalizeDeps: false } },
  preload: { build: { minify: true, externalizeDeps: false } },
  renderer: {
    plugins: [react()],
    server: { host: '127.0.0.1' },
    build: { minify: true, chunkSizeWarningLimit: 550 },
  },
})
