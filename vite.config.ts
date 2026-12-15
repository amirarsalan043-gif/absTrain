import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Relative base ensures GitHub Pages works cleanly at any repo subpath
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
