import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import viteTsconfigPaths from 'vite-tsconfig-paths'

// https://vitejs.dev/config/
export default defineConfig({
  base: '',
  server: {
    open: "templates/index.html",
    port: 3000
  },
  build: {
    outDir: "static/"
  },
  plugins: [react(), viteTsconfigPaths()],
})
