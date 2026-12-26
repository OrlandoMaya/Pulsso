import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://pulsso.online',
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    // El 3D llega aparte, después del texto: su tamaño no frena la primera pantalla
    build: { chunkSizeWarningLimit: 1000 },
  },
})
