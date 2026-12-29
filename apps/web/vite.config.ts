import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
export default defineConfig({
  plugins: [tailwindcss()],
  worker: { rollupOptions: { output: { entryFileNames: '[name].js' } } },
  server: { host: '127.0.0.1', port: 5712, strictPort: true, proxy: { '/api': 'http://127.0.0.1:5710' } }
})
