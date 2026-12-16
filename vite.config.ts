import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// On GitHub Pages the game is served from https://gkasprus-bit.github.io/fantasy-chess/
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/fantasy-chess/' : '/',
  plugins: [react()],
}))
