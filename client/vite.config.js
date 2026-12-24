import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig(({ mode, command }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, process.cwd(), 'VITE_')
  // A second laptop must send requests to this dev server, not its own localhost.
  const localApi = command === 'serve' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/v1\/?$/.test(VITE_API_BASE_URL)
  const target = localApi && new URL(VITE_API_BASE_URL).origin

  return {
  define: localApi ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api/v1') } : {},
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: localApi ? {
      '/api/v1': { target },
      '/socket.io': { target, ws: true },
    } : undefined,
  },
  }
})
