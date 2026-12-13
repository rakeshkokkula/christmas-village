import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages serves the site from /<repo-name>/; the deploy workflow sets BASE_PATH
  base: process.env.BASE_PATH || '/',
})
