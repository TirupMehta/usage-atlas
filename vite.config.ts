import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    // Modern browsers ship native module preload; skip the polyfill chunk.
    modulePreload: { polyfill: false },
    target: 'es2022',
  },
})
