import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { adminPlugin } from './vite-plugin-admin.ts'

// GitHub Pages serves the site at https://<user>.github.io/<repo>/
// Change BASE_PATH if your repository is not named "3shrandle".
const BASE_PATH = process.env.BASE_PATH ?? '/3shrandle/'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? BASE_PATH : '/',
  plugins: [react(), adminPlugin()],
}))
